import { useState, useEffect } from 'react';
import { useUnits } from './UnitsContext';
import { formatTemp } from './units';

const API = 'http://localhost:3001';

const SEVERITY_COLORS = {
  'hard-frost': '#a83434',
  frost: '#c1683f',
  'frost-risk': '#cf9b34',
};

function formatDayLabel(iso) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

// Convert Open-Meteo's mm precipitation into either mm or inches.
function fmtPrecip(mm, system) {
  if (mm == null) return '—';
  if (system === 'metric') return `${mm.toFixed(1)} mm`;
  return `${(mm / 25.4).toFixed(2)} in`;
}

function CitySearch({ onPick }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);

  function search() {
    if (q.trim().length < 2) return;
    setSearching(true);
    setError(null);
    fetch(`${API}/api/geocode?q=${encodeURIComponent(q.trim())}`)
      .then((r) => (r.ok ? r.json() : r.json().then((b) => Promise.reject(b))))
      .then((data) => setResults(data))
      .catch((err) => setError(err?.error || 'Search failed'))
      .finally(() => setSearching(false));
  }

  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search a city (e.g. Toronto)"
        size={24}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            search();
          }
        }}
      />{' '}
      <button onClick={search} disabled={searching || q.trim().length < 2}>
        {searching ? 'Searching…' : 'Search'}
      </button>
      {error && <span style={{ color: 'var(--danger)', marginLeft: 8 }}>{error}</span>}
      {results.length > 0 && (
        <ul style={{ marginTop: 8, padding: 0, listStyle: 'none' }}>
          {results.map((r, i) => (
            <li
              key={`${r.latitude}-${r.longitude}-${i}`}
              style={{ padding: '6px 8px', borderBottom: '1px solid var(--glass-brd)', cursor: 'pointer' }}
              onClick={() => {
                onPick(r);
                setResults([]);
                setQ('');
              }}
            >
              <strong>{r.name}</strong>
              {r.admin1 ? `, ${r.admin1}` : ''}
              {r.country ? `, ${r.country}` : ''} ·{' '}
              <span style={{ color: 'var(--text-faint)', fontSize: 12 }}>
                {r.latitude.toFixed(2)}, {r.longitude.toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FrostBanner({ alerts }) {
  if (!alerts || alerts.length === 0) return null;
  const worst = alerts.reduce((acc, a) => {
    if (a.severity === 'hard-frost') return 'hard-frost';
    if (a.severity === 'frost' && acc !== 'hard-frost') return 'frost';
    return acc || a.severity;
  }, null);
  const bg =
    worst === 'hard-frost'
      ? 'color-mix(in oklab, var(--danger) 16%, var(--glass-bg-2))'
      : worst === 'frost'
      ? 'color-mix(in oklab, var(--terracotta) 16%, var(--glass-bg-2))'
      : 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))';
  const border = SEVERITY_COLORS[worst] || 'var(--gold)';
  return (
    <div
      style={{
        padding: '10px 14px',
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 8,
        marginBottom: 14,
      }}
    >
      <strong style={{ color: border }}>
        ❄️ Frost in the forecast — {alerts.length} day{alerts.length === 1 ? '' : 's'}:
      </strong>
      <ul style={{ margin: '4px 0 0 18px', fontSize: 13 }}>
        {alerts.map((a) => (
          <li key={a.date}>
            {formatDayLabel(a.date)} — low {a.minC.toFixed(0)}°C ·{' '}
            <span style={{ color: SEVERITY_COLORS[a.severity], fontWeight: 600 }}>
              {a.severity.replace('-', ' ')}
            </span>
          </li>
        ))}
      </ul>
      <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-muted)' }}>
        Cover tender plants overnight, or hold off transplanting until past the danger.
      </div>
    </div>
  );
}

function CurrentCard({ current, units, system }) {
  if (!current) return null;
  const temp = formatTemp(current.temperature_2m, system);
  const feels = formatTemp(current.apparent_temperature, system);
  return (
    <div
      style={{
        padding: '14px 18px',
        background: 'color-mix(in oklab, var(--green) 14%, var(--glass-bg-2))',
        border: '1px solid var(--glass-brd)',
        borderRadius: 8,
        marginBottom: 14,
        display: 'flex',
        gap: 16,
        alignItems: 'center',
        flexWrap: 'wrap',
      }}
    >
      <div style={{ fontSize: 48 }}>{current.codeDesc?.icon || '·'}</div>
      <div style={{ flex: 1, minWidth: 160 }}>
        <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>{current.codeDesc?.label || ''}</div>
        <div style={{ fontSize: 32, fontWeight: 700, color: 'var(--green-bright)', lineHeight: 1 }}>{temp}</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>feels like {feels}</div>
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
        <div>Humidity: {current.relative_humidity_2m}%</div>
        <div>Wind: {Math.round(current.wind_speed_10m)} {units.windSpeed}</div>
        {current.precipitation > 0 && (
          <div>Precip now: {current.precipitation} mm</div>
        )}
      </div>
    </div>
  );
}

function DailyStrip({ daily, system }) {
  if (!daily || daily.length === 0) return null;
  return (
    <div style={{ overflowX: 'auto', marginBottom: 14 }}>
      <div style={{ display: 'flex', gap: 8, paddingBottom: 4 }}>
        {daily.map((d) => (
          <div
            key={d.date}
            style={{
              flex: '0 0 auto',
              width: 96,
              padding: '10px 8px',
              background: 'var(--glass-bg-2)',
              border: '1px solid var(--glass-brd)',
              borderRadius: 8,
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatDayLabel(d.date)}</div>
            <div style={{ fontSize: 22, margin: '2px 0' }}>{d.codeDesc?.icon || '·'}</div>
            <div style={{ fontSize: 12 }}>
              <strong>{formatTemp(d.maxC, system)}</strong>{' '}
              <span style={{ color: 'var(--text-faint)' }}>{formatTemp(d.minC, system)}</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--aqua)', marginTop: 2 }}>
              {d.precipMm != null ? fmtPrecip(d.precipMm, system) : '—'}
              {d.popPct != null && d.popPct > 0 && (
                <span style={{ color: 'var(--text-faint)' }}> · {d.popPct}%</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WateringCard({ watering, system }) {
  if (!watering) return null;
  return (
    <div
      style={{
        padding: '12px 16px',
        background: 'color-mix(in oklab, var(--aqua) 12%, var(--glass-bg-2))',
        border: '1px solid var(--glass-brd)',
        borderRadius: 8,
        marginBottom: 14,
      }}
    >
      <strong style={{ color: 'var(--aqua)' }}>💧 Watering this week</strong>
      <div style={{ marginTop: 6, fontSize: 14 }}>{watering.recommendation}</div>
      <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-muted)' }}>
        Forecast rain: {fmtPrecip(watering.precipMm, system)} · Evapotranspiration:{' '}
        {fmtPrecip(watering.etMm, system)} · Target ~{fmtPrecip(watering.targetMm, system)}.
      </div>
    </div>
  );
}

function WeatherView() {
  const { system } = useUnits();
  const [gardens, setGardens] = useState([]);
  const [selectedGardenId, setSelectedGardenId] = useState('');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [error, setError] = useState(null);

  function loadGardens() {
    return fetch(`${API}/api/gardens`)
      .then((r) => r.json())
      .then((gs) => {
        setGardens(gs);
        if (!selectedGardenId && gs[0]) setSelectedGardenId(gs[0].id);
      });
  }

  useEffect(() => {
    loadGardens().finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Whenever the selected garden has a location, fetch its weather.
  useEffect(() => {
    if (!selectedGardenId) return;
    const garden = gardens.find((g) => g.id === selectedGardenId);
    if (!garden) return;
    if (garden.latitude == null || garden.longitude == null) {
      setWeather(null);
      return;
    }
    setWeatherLoading(true);
    setError(null);
    fetch(`${API}/api/gardens/${garden.id}/weather`)
      .then((r) => (r.ok ? r.json() : r.json().then((b) => Promise.reject(b))))
      .then(setWeather)
      .catch((err) => setError(err?.error || err?.detail || 'Could not load weather'))
      .finally(() => setWeatherLoading(false));
  }, [selectedGardenId, gardens]);

  function setLocation(place) {
    fetch(`${API}/api/gardens/${selectedGardenId}/location`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: place.latitude,
        longitude: place.longitude,
        locationName: `${place.name}${place.admin1 ? ', ' + place.admin1 : ''}${
          place.country ? ', ' + place.country : ''
        }`,
      }),
    }).then(() => loadGardens());
  }

  if (loading) return <p>Loading weather…</p>;
  if (gardens.length === 0) {
    return <p>Create a garden in My Gardens first, then come back to set its location.</p>;
  }

  const garden = gardens.find((g) => g.id === selectedGardenId);
  const hasLocation = garden && garden.latitude != null && garden.longitude != null;

  return (
    <div>
      <h2>Weather</h2>
      <div style={{ marginBottom: 12 }}>
        <label>
          Garden:{' '}
          <select
            value={selectedGardenId}
            onChange={(e) => setSelectedGardenId(e.target.value)}
          >
            {gardens.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
                {g.locationName ? ` — ${g.locationName}` : ' — no location set'}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* If no location yet, show the city-search picker. */}
      {!hasLocation && (
        <div style={{ padding: 14, background: 'color-mix(in oklab, var(--gold) 16%, var(--glass-bg-2))', border: '1px solid var(--glass-brd)', borderRadius: 8 }}>
          <strong>Set this garden's location to see weather.</strong>
          <p style={{ marginTop: 6, fontSize: 13 }}>
            Search for the nearest city — we use the coordinates to fetch a free forecast from
            Open-Meteo, no API key needed.
          </p>
          <CitySearch onPick={setLocation} />
        </div>
      )}

      {hasLocation && (
        <>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 10 }}>
            Showing weather for <strong>{garden.locationName || 'this garden'}</strong> (
            {garden.latitude.toFixed(2)}, {garden.longitude.toFixed(2)}){' · '}
            <button
              onClick={() => {
                fetch(`${API}/api/gardens/${garden.id}/location`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ latitude: 0, longitude: 0, locationName: null }),
                }).then(() => loadGardens());
              }}
              style={{ fontSize: 11 }}
              title="Change the saved location for this garden"
            >
              change
            </button>
          </div>
          {weatherLoading && <p>Loading forecast…</p>}
          {error && <p style={{ color: 'var(--danger)' }}>Weather error: {error}</p>}
          {weather && (
            <>
              <FrostBanner alerts={weather.alerts} />
              <CurrentCard current={weather.current} units={weather.units} system={system} />
              <DailyStrip daily={weather.daily} system={system} />
              <WateringCard watering={weather.watering} system={system} />
            </>
          )}
        </>
      )}
    </div>
  );
}

export default WeatherView;
