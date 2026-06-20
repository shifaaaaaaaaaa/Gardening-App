// Open-Meteo client (https://open-meteo.com) — free, no API key.
// Geocoding turns "Toronto" into lat/lon; the forecast endpoint returns
// current conditions plus daily + hourly forecasts. We cache results in
// memory for an hour so a busy garden page doesn't pummel the API.

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive';

const TTL_MS = 60 * 60 * 1000; // 1 hour
const weatherCache = new Map();
const geocodeCache = new Map();

function cacheKey(lat, lon) {
  // Round to 4 decimal places (~11 m) so very close lat/lons share a cache row.
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

async function fetchWeather(lat, lon) {
  const key = cacheKey(lat, lon);
  const cached = weatherCache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) {
    return { ...cached.data, _cached: true };
  }
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    timezone: 'auto',
    temperature_unit: 'celsius',
    precipitation_unit: 'mm',
    wind_speed_unit: 'kmh',
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,sunrise,sunset,uv_index_max,wind_speed_10m_max',
    hourly: 'temperature_2m,precipitation_probability,soil_temperature_6cm',
    forecast_days: '7',
    past_days: '0',
  });
  const res = await fetch(`${FORECAST_URL}?${params}`);
  if (!res.ok) {
    throw new Error(`Open-Meteo forecast returned ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  weatherCache.set(key, { at: Date.now(), data });
  return { ...data, _cached: false };
}

async function geocode(query) {
  const key = query.toLowerCase().trim();
  const cached = geocodeCache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.results;
  const params = new URLSearchParams({
    name: query,
    count: '5',
    language: 'en',
    format: 'json',
  });
  const res = await fetch(`${GEOCODE_URL}?${params}`);
  if (!res.ok) {
    throw new Error(`Open-Meteo geocoding returned ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  const results = (data.results || []).map((r) => ({
    name: r.name,
    country: r.country,
    admin1: r.admin1,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
  }));
  geocodeCache.set(key, { at: Date.now(), results });
  return results;
}

// Average annual extreme minimum temperature for a location — the figure USDA
// hardiness zones are actually defined by. We pull several years of daily lows
// from Open-Meteo's free historical archive, take each year's coldest day, and
// average those. Cached for the session like the forecast.
const minTempCache = new Map();
async function averageAnnualMinC(lat, lon, years = 6) {
  const key = `${cacheKey(lat, lon)}:${years}`;
  const cached = minTempCache.get(key);
  if (cached && Date.now() - cached.at < TTL_MS) return cached.data;

  const endYear = new Date().getFullYear() - 1; // last complete year
  const startYear = endYear - (years - 1);
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    start_date: `${startYear}-01-01`,
    end_date: `${endYear}-12-31`,
    daily: 'temperature_2m_min',
    timezone: 'auto',
  });
  const res = await fetch(`${ARCHIVE_URL}?${params}`);
  if (!res.ok) throw new Error(`Open-Meteo archive returned ${res.status} ${res.statusText}`);
  const data = await res.json();
  const times = data.daily?.time || [];
  const mins = data.daily?.temperature_2m_min || [];
  const yearlyMin = {};
  for (let i = 0; i < times.length; i++) {
    const yr = times[i].slice(0, 4);
    const v = mins[i];
    if (v == null) continue;
    if (yearlyMin[yr] == null || v < yearlyMin[yr]) yearlyMin[yr] = v;
  }
  const vals = Object.values(yearlyMin);
  if (!vals.length) throw new Error('No historical temperature data for this location.');
  const avgMinC = vals.reduce((a, b) => a + b, 0) / vals.length;
  const result = { avgMinC, yearsUsed: vals.length };
  minTempCache.set(key, { at: Date.now(), data: result });
  return result;
}

// Pull just the frost-relevant daily slice — used by the alerts endpoint
// and by the watering recommendation logic. Returns the next 7 days as
// an array of { date, minC, maxC, precipMm, etMm, code, popPct }.
function dailyForecast(weather) {
  const d = weather.daily || {};
  const t = d.time || [];
  const out = [];
  for (let i = 0; i < t.length; i++) {
    out.push({
      date: t[i],
      minC: d.temperature_2m_min?.[i] ?? null,
      maxC: d.temperature_2m_max?.[i] ?? null,
      precipMm: d.precipitation_sum?.[i] ?? null,
      etMm: d.et0_fao_evapotranspiration?.[i] ?? null,
      code: d.weather_code?.[i] ?? null,
      popPct: d.precipitation_probability_max?.[i] ?? null,
      uvMax: d.uv_index_max?.[i] ?? null,
      windKmhMax: d.wind_speed_10m_max?.[i] ?? null,
      sunrise: d.sunrise?.[i] ?? null,
      sunset: d.sunset?.[i] ?? null,
    });
  }
  return out;
}

// Frost classification:
// - hard-frost: min ≤ -2°C (kills most tender annuals overnight)
// - frost:      min ≤ 0°C (kills tender, damages half-hardy)
// - frost-risk: min ≤ 2°C (close call; cover sensitive crops)
function frostAlerts(weather) {
  const out = [];
  for (const day of dailyForecast(weather)) {
    if (day.minC == null) continue;
    if (day.minC <= -2) out.push({ ...day, severity: 'hard-frost' });
    else if (day.minC <= 0) out.push({ ...day, severity: 'frost' });
    else if (day.minC <= 2) out.push({ ...day, severity: 'frost-risk' });
  }
  return out;
}

// Watering recommendation: gardeners typically aim for ~25 mm (1 inch) of
// water per week. We add up the next 7 days of expected precipitation
// minus evapotranspiration (a rough water-balance), then compare against
// the target. Returns a {netMm, targetMm, deficitMm, recommendation}.
function wateringRecommendation(weather, targetMm = 25) {
  let precip = 0;
  let et = 0;
  for (const day of dailyForecast(weather)) {
    if (day.precipMm != null) precip += day.precipMm;
    if (day.etMm != null) et += day.etMm;
  }
  const netMm = precip - et; // negative means soil loses water
  const deficitMm = Math.max(0, targetMm - precip);
  let recommendation;
  if (precip >= targetMm) {
    recommendation = 'No supplemental watering needed — forecast rain covers the week.';
  } else if (deficitMm < 8) {
    recommendation = `Mostly covered by rain. Top up with about ${deficitMm.toFixed(0)} mm (${(deficitMm / 25.4).toFixed(2)} in) if soil feels dry by midweek.`;
  } else {
    recommendation = `Water the equivalent of ${deficitMm.toFixed(0)} mm (${(deficitMm / 25.4).toFixed(2)} in) this week — about ${(deficitMm / 25.4).toFixed(1)} inches.`;
  }
  return {
    precipMm: Number(precip.toFixed(1)),
    etMm: Number(et.toFixed(1)),
    netMm: Number(netMm.toFixed(1)),
    targetMm,
    deficitMm: Number(deficitMm.toFixed(1)),
    recommendation,
  };
}

// Convert an Open-Meteo weather code (WMO 4677) into a small icon + label.
// We only include the codes the gardener actually needs to recognize.
const WEATHER_CODES = {
  0: { icon: '☀️', label: 'Clear' },
  1: { icon: '🌤️', label: 'Mostly clear' },
  2: { icon: '⛅', label: 'Partly cloudy' },
  3: { icon: '☁️', label: 'Overcast' },
  45: { icon: '🌫️', label: 'Fog' },
  48: { icon: '🌫️', label: 'Rime fog' },
  51: { icon: '🌦️', label: 'Light drizzle' },
  53: { icon: '🌦️', label: 'Drizzle' },
  55: { icon: '🌧️', label: 'Heavy drizzle' },
  61: { icon: '🌧️', label: 'Light rain' },
  63: { icon: '🌧️', label: 'Rain' },
  65: { icon: '🌧️', label: 'Heavy rain' },
  66: { icon: '🌧️', label: 'Freezing rain' },
  67: { icon: '🌧️', label: 'Heavy freezing rain' },
  71: { icon: '🌨️', label: 'Light snow' },
  73: { icon: '🌨️', label: 'Snow' },
  75: { icon: '🌨️', label: 'Heavy snow' },
  77: { icon: '🌨️', label: 'Snow grains' },
  80: { icon: '🌦️', label: 'Light showers' },
  81: { icon: '🌧️', label: 'Showers' },
  82: { icon: '⛈️', label: 'Heavy showers' },
  85: { icon: '🌨️', label: 'Snow showers' },
  86: { icon: '🌨️', label: 'Heavy snow showers' },
  95: { icon: '⛈️', label: 'Thunderstorm' },
  96: { icon: '⛈️', label: 'Thunderstorm with hail' },
  99: { icon: '⛈️', label: 'Severe thunderstorm' },
};

function describeCode(code) {
  return WEATHER_CODES[code] || { icon: '·', label: `Code ${code}` };
}

module.exports = {
  fetchWeather,
  geocode,
  averageAnnualMinC,
  dailyForecast,
  frostAlerts,
  wateringRecommendation,
  describeCode,
};
