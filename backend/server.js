require('dotenv/config');
const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const { PrismaClient } = require('@prisma/client');
const zones = require('./data/zones.json');
const templates = require('./data/templates.json');
const varietyResistance = require('./data/variety-resistance.json');
const seedSuppliers = require('./data/seed-suppliers.json');
const climateSystems = require('./data/climate-systems.json');
const seedSaving = require('./data/seed-saving.json');
const { buildSuccession } = require('./schedule');
const { buildICS } = require('./ics');
const {
  fetchWeather,
  geocode,
  averageAnnualMinC,
  dailyForecast,
  frostAlerts,
  wateringRecommendation,
  describeCode,
} = require('./weather');
const perenual = require('./perenual');
const assistant = require('./assistant');
const rateLimit = require('./ratelimit');
const { requireAuth } = require('./auth');
const { createCorsOriginChecker } = require('./cors');
const {
  bedAccessWhere,
  gardenAccessFilter,
  gardenAccessWhere,
  gardenOwnerWhere,
  plantingAccessWhere,
  presentGarden,
  seasonAccessWhere,
} = require('./gardenAccess');

const app = express();
const prisma = new PrismaClient();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';
const allowedOrigins = (
  process.env.APP_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(cors({
  origin: createCorsOriginChecker(allowedOrigins),
}));
// lets the server read JSON sent in POST/PATCH request bodies. The limit is
// raised to 10mb because requests can carry a base64-encoded photo (journal
// entries and the assistant's photo diagnosis) — the 100kb default is too small.
app.use(express.json({ limit: '10mb' }));

// Parse a PestDisease row's JSON-text `sources` back into an array of
// {name, url} citations the frontend can render directly.
function formatPestDisease(pd) {
  return {
    ...pd,
    sources: pd.sources ? JSON.parse(pd.sources) : [],
  };
}

// Merge a variety's disease-resistance codes (feature 38) from the side
// reference file, keyed by variety id. Varieties with no published resistance
// (most heirlooms) get an empty array, which the UI reads as "no bred-in
// resistance" rather than "unknown".
function formatVariety(v) {
  const r = varietyResistance.varieties[v.id];
  return { ...v, diseaseResistance: r ? r.codes : [], resistanceNote: r ? r.note : null };
}

// The list fields are stored as JSON text; parse them back into real arrays
function formatPlant(plant) {
  return {
    ...plant,
    taskTypes: plant.taskTypes ? JSON.parse(plant.taskTypes) : [],
    companionGoodWith: plant.companionGoodWith ? JSON.parse(plant.companionGoodWith) : [],
    companionAvoid: plant.companionAvoid ? JSON.parse(plant.companionAvoid) : [],
    // careTipsSources is an array of {name, url} citations, stored as JSON text.
    careTipsSources: plant.careTipsSources ? JSON.parse(plant.careTipsSources) : [],
  };
}

app.get('/', (req, res) => {
  res.send('Hello from the Garden Planner backend!');
});

app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from the Garden Planner backend!' });
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'gardening-app-api' });
});

// Deployment readiness probe: unlike /health, this confirms the API can reach
// PostgreSQL before a host starts sending it user traffic.
app.get('/api/ready', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: 'gardening-app-api', database: 'ready' });
  } catch {
    res.status(503).json({ ok: false, service: 'gardening-app-api', database: 'unavailable' });
  }
});

// Token-verification probe used by the frontend and deployment smoke tests.
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ id: req.auth.userId, email: req.auth.email });
});

const PUBLIC_API_ROUTES = [
  /^\/hello$/,
  /^\/health$/,
  /^\/ready$/,
  /^\/plants(?:\/[^/]+)?$/,
  /^\/variety-resistance-legend$/,
  /^\/suppliers$/,
  /^\/climate-systems$/,
  /^\/zones$/,
  /^\/templates$/,
  /^\/pest-diseases(?:\/[^/]+)?$/,
  /^\/share\/[^/]+$/,
];

// Catalog and public-share reads stay public. Everything else now requires a
// verified Supabase session; record-level ownership checks are applied below.
app.use('/api', (req, res, next) => {
  if (req.method === 'GET' && PUBLIC_API_ROUTES.some((pattern) => pattern.test(req.path))) {
    return next();
  }
  return requireAuth(req, res, next);
});

// ----- Plants -----

app.get('/api/plants', async (req, res) => {
  const plants = await prisma.plant.findMany();
  res.json(plants.map(formatPlant));
});

app.get('/api/plants/:id', async (req, res) => {
  const plant = await prisma.plant.findUnique({
    where: { id: req.params.id },
    include: {
      varieties: true,
      // Surface the pest & disease entries that list this plant as a host
      // so the detail page can show a "Watch out for" panel.
      pestDiseases: true,
    },
  });
  if (!plant) {
    return res.status(404).json({ error: 'Plant not found' });
  }
  const formatted = formatPlant(plant);
  // Parse each pest/disease's JSON-text sources back to an array too.
  formatted.pestDiseases = (plant.pestDiseases || []).map(formatPestDisease);
  // Attach disease-resistance codes to each variety (feature 38).
  formatted.varieties = (plant.varieties || []).map(formatVariety);
  // Attach the seed-saving guide for this crop, if we have one (feature 26).
  formatted.seedSaving = seedSaving.guides[plant.id] || null;
  res.json(formatted);
});

// The legend that decodes variety resistance codes (V, F, N, …) for the UI.
app.get('/api/variety-resistance-legend', (req, res) => {
  res.json(varietyResistance.legend);
});

// Curated independent / GMO-free seed houses (feature 34). Optional ?region=
// filter (Canada / USA); the directory deliberately excludes mass-market chains.
app.get('/api/suppliers', (req, res) => {
  const region = (req.query.region || '').toString().trim().toLowerCase();
  let list = seedSuppliers.suppliers;
  if (region && region !== 'all') list = list.filter((s) => s.region.toLowerCase() === region);
  res.json(list);
});

// Shift an "MM-DD" date string by N months (wrapping the year). Used to flip
// Northern-Hemisphere default frost dates into the Southern-Hemisphere season.
function shiftMonthsMMDD(mmdd, months) {
  if (!mmdd) return mmdd;
  const [mm, dd] = mmdd.split('-').map(Number);
  const m = ((mm - 1 + months) % 12) + 1;
  return `${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}

// Map a minimum temperature (°C) to an RHS hardiness rating — a legitimate
// conversion since RHS ratings are defined by temperature.
function rhsRatingForMinC(minC) {
  for (const band of climateSystems.rhsFromMinC) {
    if (minC < band.maxC) return band;
  }
  return climateSystems.rhsFromMinC[climateSystems.rhsFromMinC.length - 1];
}

// Climate/zone systems reference (feature 43). With ?minC= it also returns the
// RHS rating for that minimum temperature, powering the converter.
app.get('/api/climate-systems', (req, res) => {
  const out = { systems: climateSystems.systems };
  const minC = req.query.minC;
  if (minC !== undefined && minC !== '' && !Number.isNaN(Number(minC))) {
    out.rhs = rhsRatingForMinC(Number(minC));
    out.usda = zoneForMinC(Number(minC)).zone;
  }
  res.json(out);
});

// ----- Hardiness zones -----
// Static reference data, so it is served straight from the JSON file.

app.get('/api/zones', (req, res) => {
  res.json(zones);
});

// ----- Themed garden templates -----
// Static curated starting plans, served straight from the JSON file.

app.get('/api/templates', (req, res) => {
  res.json(templates);
});

// ----- Weather (Phase 9) -----
// Open-Meteo is free and key-less; we proxy through the backend so the
// frontend doesn't have to know the API shape and so we can cache.

app.get('/api/geocode', async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  if (q.length < 2) {
    return res.status(400).json({ error: 'q must be at least 2 characters' });
  }
  try {
    const results = await geocode(q);
    res.json(results);
  } catch (e) {
    res.status(503).json({ error: 'Geocoding service unavailable', detail: e.message });
  }
});

// Map an average annual minimum temperature (°C) to the USDA zone whose range
// contains it (clamped to the coldest/warmest zone we know).
function zoneForMinC(avgMinC) {
  for (const z of zones) {
    if (avgMinC >= z.minTempC[0] && avgMinC < z.minTempC[1]) return z;
  }
  return avgMinC < zones[0].minTempC[0] ? zones[0] : zones[zones.length - 1];
}

// Detect a gardener's hardiness zone from a typed address/place — so they
// don't have to guess. Geocodes the address, derives the average annual
// minimum temperature from years of historical data, and maps it to a zone
// (with that zone's default frost dates and the resolved location).
app.get('/api/zone-from-address', async (req, res) => {
  const q = (req.query.q || '').toString().trim();
  if (q.length < 2) {
    return res.status(400).json({ error: 'Enter an address or place name (at least 2 characters).' });
  }
  try {
    const matches = await geocode(q);
    if (!matches.length) {
      return res.status(404).json({ error: 'No place found for that address. Try a nearby town or a postal code.' });
    }
    const m = matches[0];
    const { avgMinC, yearsUsed } = await averageAnnualMinC(m.latitude, m.longitude);
    const z = zoneForMinC(avgMinC);
    // Feature 43 — hemisphere handling. The zone table's default frost dates are
    // Northern-Hemisphere. South of the equator the seasons are offset ~6
    // months, so the spring/fall frosts swap into Oct–Apr and the growing
    // season crosses the new year. Shift both MM-DD defaults by six months.
    const southern = m.latitude < 0;
    const lastSpringFrost = southern ? shiftMonthsMMDD(z.lastSpringFrost, 6) : z.lastSpringFrost;
    const firstFallFrost = southern ? shiftMonthsMMDD(z.firstFallFrost, 6) : z.firstFallFrost;
    res.json({
      zone: z.zone,
      avgMinC: Math.round(avgMinC * 10) / 10,
      yearsUsed,
      hemisphere: southern ? 'southern' : 'northern',
      lastSpringFrost,
      firstFallFrost,
      locationName: [m.name, m.admin1, m.country].filter(Boolean).join(', '),
      latitude: m.latitude,
      longitude: m.longitude,
    });
  } catch (e) {
    res.status(503).json({ error: 'Could not determine the zone for that location.', detail: e.message });
  }
});

app.patch('/api/gardens/:id/location', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });
  const { latitude, longitude, locationName } = req.body;
  if (latitude == null || longitude == null) {
    return res.status(400).json({ error: 'latitude and longitude are required' });
  }
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return res.status(400).json({ error: 'latitude and longitude must be numbers' });
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return res.status(400).json({ error: 'lat/lon outside valid range' });
  }
  const updated = await prisma.garden.update({
    where: { id: garden.id },
    data: { latitude: lat, longitude: lon, locationName: locationName || null },
  });
  res.json(updated);
});

// Wrap an Open-Meteo response so the frontend gets the data it needs
// already shaped (daily forecast array, frost alerts, watering rec,
// weather-code descriptions on current + daily).
function shapeWeather(raw) {
  const daily = dailyForecast(raw).map((d) => ({
    ...d,
    codeDesc: describeCode(d.code),
  }));
  const current = raw.current
    ? { ...raw.current, codeDesc: describeCode(raw.current.weather_code) }
    : null;
  return {
    cachedFromBackend: !!raw._cached,
    units: {
      temperature: raw.current_units?.temperature_2m || '°C',
      precipitation: raw.daily_units?.precipitation_sum || 'mm',
      windSpeed: raw.current_units?.wind_speed_10m || 'km/h',
    },
    timezone: raw.timezone,
    current,
    daily,
    alerts: frostAlerts(raw),
    watering: wateringRecommendation(raw),
  };
}

app.get('/api/gardens/:id/weather', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });
  if (garden.latitude == null || garden.longitude == null) {
    return res.status(400).json({ error: 'Garden has no location set yet.' });
  }
  try {
    const raw = await fetchWeather(garden.latitude, garden.longitude);
    res.json(shapeWeather(raw));
  } catch (e) {
    res.status(503).json({ error: 'Weather service unavailable', detail: e.message });
  }
});

// Frost-alert-only endpoint, useful for the TasksView banner.
app.get('/api/gardens/:id/frost-alerts', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });
  if (garden.latitude == null || garden.longitude == null) {
    return res.json({ alerts: [], hasLocation: false });
  }
  try {
    const raw = await fetchWeather(garden.latitude, garden.longitude);
    res.json({ alerts: frostAlerts(raw), hasLocation: true });
  } catch (e) {
    res.status(503).json({ error: 'Weather service unavailable', detail: e.message });
  }
});

// ----- Proactive notifications (feature 32) -----
// Derive actionable alerts for a garden from the engines we already have:
// frost (weather), what to sow/do this week (tasks), and watering (weather).
// The frost alert names the tender plants placed in beds, so the gardener
// knows exactly what to cover. Pure derivation — no new tables.

const TENDERNESS = { tender: 3, 'half-hardy': 2, hardy: 1 };

function buildNotifications(garden, weatherRaw) {
  const notes = [];
  const now = new Date();
  const soon = new Date(now.getTime() + 7 * 86400000);

  // 1. Frost — and which beds/plants to protect.
  if (weatherRaw) {
    const alerts = frostAlerts(weatherRaw) || [];
    if (alerts.length) {
      const tender = [];
      for (const bed of garden.beds || []) {
        for (const pl of bed.placements || []) {
          if ((TENDERNESS[pl.plant?.frostTolerance] || 0) >= 2) {
            tender.push(`${pl.plant.name} (${bed.name})`);
          }
        }
      }
      const worst = alerts[0];
      notes.push({
        id: `frost-${garden.id}-${worst.date}`,
        kind: 'frost',
        severity: worst.severity === 'hard-frost' ? 'high' : 'high',
        date: worst.date,
        title: `Frost ${worst.date} — low ${Math.round(worst.minC)}°C`,
        body: tender.length
          ? `Cover or bring in: ${[...new Set(tender)].join(', ')}.`
          : 'Protect tender crops and seedlings; no tender plants are placed in beds yet.',
      });
    }
  }

  // 2. This week's tasks (overdue + due within 7 days), from the latest season.
  const seasons = (garden.seasons || []).slice().sort(
    (a, b) => (b.year || 0) - (a.year || 0)
  );
  const latest = seasons[0];
  if (latest) {
    const due = [];
    for (const p of latest.plantings || []) {
      for (const t of p.tasks || []) {
        if (t.done) continue;
        const d = new Date(t.dueDate);
        if (d <= soon) due.push({ label: t.label, type: t.type, dueDate: t.dueDate, overdue: d < now });
      }
    }
    due.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    if (due.length) {
      const overdue = due.filter((t) => t.overdue).length;
      notes.push({
        id: `tasks-${latest.id}`,
        kind: 'task',
        severity: overdue ? 'medium' : 'low',
        date: due[0].dueDate,
        title: `${due.length} task${due.length === 1 ? '' : 's'} due${overdue ? ` · ${overdue} overdue` : ' this week'}`,
        body: due.slice(0, 5).map((t) => t.label).join(' · '),
      });
    }
  }

  // 3. Watering guidance.
  if (weatherRaw) {
    const w = wateringRecommendation(weatherRaw);
    if (w && w.deficitMm > 0) {
      notes.push({
        id: `water-${garden.id}`,
        kind: 'water',
        severity: 'low',
        date: now.toISOString().slice(0, 10),
        title: 'Watering this week',
        body: w.recommendation,
      });
    }
  }

  return notes;
}

app.get('/api/gardens/:id/notifications', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
    include: {
      seasons: { include: { plantings: { include: { tasks: true } } } },
      beds: { include: { placements: { include: { plant: true } } } },
    },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });

  let weatherRaw = null;
  if (garden.latitude != null && garden.longitude != null) {
    try { weatherRaw = await fetchWeather(garden.latitude, garden.longitude); }
    catch { weatherRaw = null; } // weather is optional; tasks still surface
  }
  res.json({
    gardenId: garden.id,
    gardenName: garden.name,
    hasLocation: garden.latitude != null,
    notifications: buildNotifications(garden, weatherRaw),
  });
});

// ----- Data export / import (backup & restore) -----
// A full JSON snapshot of the gardener's own data — gardens and everything under
// them, plus seed-starting and pollination records. The shared catalog (plants,
// varieties, pests) is NOT included: it's identical across installs, so the
// backup only references it by id. Import is a destructive restore (replaces all
// current data) so the frontend confirms first.

const EXPORT_VERSION = 1;

app.get('/api/export', async (req, res) => {
  const gardens = await prisma.garden.findMany({
    where: { userId: req.auth.userId },
    orderBy: { createdAt: 'asc' },
    include: {
      seasons: { include: { plantings: { include: { tasks: true } } } },
      beds: { include: { placements: true, history: true } },
      seedInventory: true,
      journal: true,
      soilTests: true,
    },
  });
  const seedSowings = await prisma.seedSowing.findMany({ where: { userId: req.auth.userId } });
  const pollinationLogs = await prisma.pollinationLog.findMany({ where: { userId: req.auth.userId } });
  const wishlist = await prisma.wishlistPlant.findMany({
    where: { userId: req.auth.userId },
    select: { plantId: true },
  });
  res.json({
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    gardens,
    seedSowings,
    pollinationLogs,
    wishlistedPlantIds: wishlist.map((row) => row.plantId),
  });
});

app.post('/api/import', async (req, res) => {
  const data = req.body;
  if (!data || data.version !== EXPORT_VERSION || !Array.isArray(data.gardens)) {
    return res.status(400).json({ error: 'Not a valid Garden Planner backup (version mismatch).' });
  }
  try {
    const counts = await prisma.$transaction(async (tx) => {
    // Wipe only this user's data in dependency order. Never let one account's
    // restore affect another account. The transaction ensures a malformed
    // backup cannot leave the account half-erased or half-restored.
    const existing = await tx.garden.findMany({
      where: { userId: req.auth.userId },
      include: { seasons: { include: { plantings: true } }, beds: true },
    });
    const gardenIds = existing.map((g) => g.id);
    const seasonIds = existing.flatMap((g) => g.seasons.map((s) => s.id));
    const plantingIds = existing.flatMap((g) => g.seasons.flatMap((s) => s.plantings.map((p) => p.id)));
    const bedIds = existing.flatMap((g) => g.beds.map((b) => b.id));
    if (plantingIds.length) {
      await tx.task.deleteMany({ where: { plantingId: { in: plantingIds } } });
      await tx.planting.deleteMany({ where: { id: { in: plantingIds } } });
    }
    if (bedIds.length) {
      await tx.placement.deleteMany({ where: { bedId: { in: bedIds } } });
      await tx.bedHistory.deleteMany({ where: { bedId: { in: bedIds } } });
      await tx.soilTest.updateMany({ where: { bedId: { in: bedIds } }, data: { bedId: null } });
      await tx.gardenBed.deleteMany({ where: { id: { in: bedIds } } });
    }
    if (gardenIds.length) {
      await tx.soilTest.deleteMany({ where: { gardenId: { in: gardenIds } } });
      await tx.seedInventory.deleteMany({ where: { gardenId: { in: gardenIds } } });
      await tx.journalEntry.deleteMany({ where: { gardenId: { in: gardenIds } } });
    }
    if (seasonIds.length) await tx.season.deleteMany({ where: { id: { in: seasonIds } } });
    await tx.garden.deleteMany({ where: { userId: req.auth.userId } });
    await tx.seedSowing.deleteMany({ where: { userId: req.auth.userId } });
    await tx.pollinationLog.deleteMany({ where: { userId: req.auth.userId } });
    await tx.wishlistPlant.deleteMany({ where: { userId: req.auth.userId } });

    // Recreate, generating fresh ids and remapping foreign keys.
    const restored = { gardens: 0, beds: 0, plantings: 0, journal: 0 };
    for (const g of data.gardens) {
      const garden = await tx.garden.create({
        data: {
          name: g.name, context: g.context, zone: g.zone ?? null,
          latitude: g.latitude ?? null, longitude: g.longitude ?? null,
          locationName: g.locationName ?? null, userId: req.auth.userId,
          createdAt: g.createdAt ? new Date(g.createdAt) : undefined,
        },
      });
      restored.gardens++;

      for (const s of g.seasons || []) {
        const season = await tx.season.create({
          data: {
            gardenId: garden.id, year: s.year,
            lastSpringFrost: s.lastSpringFrost ?? null,
            firstFallFrost: s.firstFallFrost ?? null,
            budgetMin: s.budgetMin ?? null, budgetMax: s.budgetMax ?? null,
            createdAt: s.createdAt ? new Date(s.createdAt) : undefined,
          },
        });
        for (const p of s.plantings || []) {
          const planting = await tx.planting.create({
            data: {
              seasonId: season.id, plantId: p.plantId, varietyId: p.varietyId ?? null,
              method: p.method, overrides: p.overrides ?? null,
              createdAt: p.createdAt ? new Date(p.createdAt) : undefined,
            },
          });
          restored.plantings++;
          for (const t of p.tasks || []) {
            await tx.task.create({
              data: {
                plantingId: planting.id, type: t.type, label: t.label,
                dueDate: new Date(t.dueDate), done: !!t.done,
                createdAt: t.createdAt ? new Date(t.createdAt) : undefined,
              },
            });
          }
        }
      }

      const bedIdMap = {};
      for (const b of g.beds || []) {
        const bed = await tx.gardenBed.create({
          data: {
            gardenId: garden.id, name: b.name, bedType: b.bedType, sun: b.sun,
            lengthCm: b.lengthCm, widthCm: b.widthCm, sunHours: b.sunHours ?? null,
            squareFoot: !!b.squareFoot, createdAt: b.createdAt ? new Date(b.createdAt) : undefined,
          },
        });
        bedIdMap[b.id] = bed.id;
        restored.beds++;
        for (const pl of b.placements || []) {
          await tx.placement.create({ data: { bedId: bed.id, plantId: pl.plantId, quantity: pl.quantity } });
        }
        for (const h of b.history || []) {
          await tx.bedHistory.create({ data: { bedId: bed.id, plantId: h.plantId, year: h.year } });
        }
      }

      for (const inv of g.seedInventory || []) {
        await tx.seedInventory.create({ data: { gardenId: garden.id, plantId: inv.plantId, packets: inv.packets, notes: inv.notes || '' } });
      }
      for (const j of g.journal || []) {
        await tx.journalEntry.create({
          data: {
            gardenId: garden.id, plantId: j.plantId ?? null, type: j.type,
            date: new Date(j.date), notes: j.notes || '', amount: j.amount || '', photoUrl: j.photoUrl ?? null,
            createdAt: j.createdAt ? new Date(j.createdAt) : undefined,
          },
        });
        restored.journal++;
      }
      for (const st of g.soilTests || []) {
        await tx.soilTest.create({
          data: {
            gardenId: garden.id, bedId: st.bedId ? (bedIdMap[st.bedId] ?? null) : null,
            date: new Date(st.date), ph: st.ph ?? null, nitrogen: st.nitrogen ?? null,
            phosphorus: st.phosphorus ?? null, potassium: st.potassium ?? null,
            organicMatter: st.organicMatter ?? null, notes: st.notes || '',
            createdAt: st.createdAt ? new Date(st.createdAt) : undefined,
          },
        });
      }
    }

    for (const sow of data.seedSowings || []) {
      await tx.seedSowing.create({
        data: {
          plant: sow.plant, variety: sow.variety || '', tray: sow.tray || '',
          cellsSown: sow.cellsSown, cellsGerminated: sow.cellsGerminated ?? null,
          dateSown: sow.dateSown || '', userId: req.auth.userId,
        },
      });
    }
    for (const pol of data.pollinationLogs || []) {
      await tx.pollinationLog.create({
        data: { plant: pol.plant, date: pol.date || '', userId: req.auth.userId },
      });
    }
    for (const plantId of data.wishlistedPlantIds || []) {
      const plant = await tx.plant.findUnique({ where: { id: plantId }, select: { id: true } });
      if (!plant) throw new Error('Backup contains an unknown wishlist plant.');
      await tx.wishlistPlant.upsert({
        where: { userId_plantId: { userId: req.auth.userId, plantId } },
        update: {},
        create: { userId: req.auth.userId, plantId },
      });
    }

      return restored;
    }, { maxWait: 10_000, timeout: 120_000 });

    res.json({ ok: true, restored: counts });
  } catch (e) {
    console.error('Import failed:', e);
    res.status(422).json({
      error: 'Import failed. Your existing data was not changed.',
      detail: 'Check that the backup is complete and was exported by this app.',
    });
  }
});

// ----- Shared / public garden page (feature 42) -----
// A read-only projection of a garden anyone with the link can view. Returns
// only what's safe to show publicly — the plan, beds, and what's growing — not
// budgets, soil tests, or the journal's private notes. The separate invite flow
// below grants authenticated editor access without exposing this public token.

app.post('/api/gardens/:id/share', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenOwnerWhere(req.auth.userId, req.params.id),
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });

  const shareToken = garden.shareToken || crypto.randomBytes(24).toString('base64url');
  if (!garden.shareToken) {
    await prisma.garden.update({ where: { id: garden.id }, data: { shareToken } });
  }
  res.json({ shareToken });
});

// Revoke the current public link. Creating a new link later produces a fresh
// random token, so anyone holding the old URL immediately loses access.
app.delete('/api/gardens/:id/share', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenOwnerWhere(req.auth.userId, req.params.id),
    select: { id: true },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });

  await prisma.garden.update({
    where: { id: garden.id },
    data: { shareToken: null },
  });
  res.json({ ok: true });
});

// ----- Authenticated garden collaboration (feature 42) -----
// Owners create a one-time link that expires after seven days. The signed-in
// account that accepts it becomes an editor; no service-role Supabase key or
// Auth-admin lookup is needed, so email addresses never have to be searched.

app.get('/api/gardens/:id/collaboration', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
    include: { members: { orderBy: { joinedAt: 'asc' } } },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });

  const isOwner = garden.userId === req.auth.userId;
  const invites = isOwner
    ? await prisma.gardenInvite.findMany({
      where: { gardenId: garden.id, expiresAt: { gt: new Date() } },
      select: { id: true, role: true, expiresAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    })
    : [];

  res.json({
    access: { isOwner, role: isOwner ? 'owner' : 'editor' },
    members: garden.members.map((member) => ({
      id: member.id,
      email: member.email,
      role: member.role,
      joinedAt: member.joinedAt,
      isCurrentUser: member.userId === req.auth.userId,
    })),
    invites,
  });
});

app.post('/api/gardens/:id/invites', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenOwnerWhere(req.auth.userId, req.params.id),
    select: { id: true },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });

  await prisma.gardenInvite.deleteMany({
    where: { gardenId: garden.id, expiresAt: { lte: new Date() } },
  });
  const invite = await prisma.gardenInvite.create({
    data: {
      token: crypto.randomBytes(32).toString('base64url'),
      gardenId: garden.id,
      createdByUserId: req.auth.userId,
      role: 'editor',
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    select: { id: true, token: true, role: true, expiresAt: true, createdAt: true },
  });
  res.status(201).json(invite);
});

app.delete('/api/gardens/:id/invites/:inviteId', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenOwnerWhere(req.auth.userId, req.params.id),
    select: { id: true },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });
  const deleted = await prisma.gardenInvite.deleteMany({
    where: { id: req.params.inviteId, gardenId: garden.id },
  });
  if (!deleted.count) return res.status(404).json({ error: 'Invitation not found' });
  res.json({ ok: true });
});

app.delete('/api/gardens/:id/members/me', async (req, res) => {
  const deleted = await prisma.gardenMember.deleteMany({
    where: { gardenId: req.params.id, userId: req.auth.userId },
  });
  if (!deleted.count) return res.status(404).json({ error: 'Collaboration not found' });
  res.json({ ok: true });
});

app.delete('/api/gardens/:id/members/:memberId', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenOwnerWhere(req.auth.userId, req.params.id),
    select: { id: true },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });
  const deleted = await prisma.gardenMember.deleteMany({
    where: { id: req.params.memberId, gardenId: garden.id },
  });
  if (!deleted.count) return res.status(404).json({ error: 'Collaborator not found' });
  res.json({ ok: true });
});

app.get('/api/invites/:token', async (req, res) => {
  const invite = await prisma.gardenInvite.findUnique({
    where: { token: req.params.token },
    include: { garden: { select: { id: true, name: true, context: true, userId: true } } },
  });
  if (!invite) return res.status(404).json({ error: 'Invitation not found or already used.' });
  if (invite.expiresAt <= new Date()) {
    await prisma.gardenInvite.delete({ where: { id: invite.id } });
    return res.status(410).json({ error: 'This invitation has expired.' });
  }
  const existingMember = await prisma.gardenMember.findUnique({
    where: { gardenId_userId: { gardenId: invite.gardenId, userId: req.auth.userId } },
    select: { id: true },
  });
  res.json({
    garden: { id: invite.garden.id, name: invite.garden.name, context: invite.garden.context },
    role: invite.role,
    expiresAt: invite.expiresAt,
    alreadyHasAccess: invite.garden.userId === req.auth.userId || !!existingMember,
  });
});

app.post('/api/invites/:token/accept', async (req, res) => {
  const invite = await prisma.gardenInvite.findUnique({
    where: { token: req.params.token },
    include: { garden: { select: { id: true, name: true, userId: true } } },
  });
  if (!invite) return res.status(404).json({ error: 'Invitation not found or already used.' });
  if (invite.expiresAt <= new Date()) {
    await prisma.gardenInvite.delete({ where: { id: invite.id } });
    return res.status(410).json({ error: 'This invitation has expired.' });
  }

  const alreadyOwner = invite.garden.userId === req.auth.userId;
  await prisma.$transaction(async (tx) => {
    if (!alreadyOwner) {
      await tx.gardenMember.upsert({
        where: { gardenId_userId: { gardenId: invite.gardenId, userId: req.auth.userId } },
        update: { email: req.auth.email || undefined, role: invite.role },
        create: {
          gardenId: invite.gardenId,
          userId: req.auth.userId,
          email: req.auth.email || null,
          role: invite.role,
        },
      });
    }
    await tx.gardenInvite.delete({ where: { id: invite.id } });
  });

  res.json({
    garden: { id: invite.garden.id, name: invite.garden.name },
    role: alreadyOwner ? 'owner' : invite.role,
    alreadyOwner,
  });
});

app.get('/api/share/:token', async (req, res) => {
  const garden = await prisma.garden.findUnique({
    where: { shareToken: req.params.token },
    include: {
      seasons: {
        orderBy: { year: 'desc' },
        include: { plantings: { include: { plant: { select: { name: true, category: true } } } } },
      },
      beds: {
        include: { placements: { include: { plant: { select: { name: true } } } } },
      },
    },
  });
  if (!garden) return res.status(404).json({ error: 'Garden not found' });

  const latest = garden.seasons[0] || null;
  res.json({
    name: garden.name,
    context: garden.context,
    zone: garden.zone,
    locationName: garden.locationName || null,
    season: latest && {
      year: latest.year,
      lastSpringFrost: latest.lastSpringFrost,
      firstFallFrost: latest.firstFallFrost,
      plantings: latest.plantings.map((p) => ({ name: p.plant.name, category: p.plant.category })),
    },
    beds: garden.beds.map((b) => ({
      name: b.name,
      type: b.bedType,
      sun: b.sun,
      widthCm: b.widthCm,
      lengthCm: b.lengthCm,
      plants: b.placements.map((pl) => ({ name: pl.plant.name, quantity: pl.quantity })),
    })),
  });
});

// ----- Perenual integration (session 9.6, dormant until a key is set) -----

app.get('/api/perenual/status', (req, res) => {
  res.json({
    configured: perenual.isConfigured(),
    note: perenual.isConfigured()
      ? 'PERENUAL_API_KEY is set; enrichment endpoints are live.'
      : 'Set PERENUAL_API_KEY in backend/.env to activate this integration.',
  });
});

// Look up a plant in Perenual by its catalog name. Used to preview what
// data we'd get before deciding whether to merge it. Returns null when
// no match or no key.
app.get('/api/perenual/lookup', async (req, res) => {
  if (!perenual.isConfigured()) {
    return res.status(503).json({
      error: 'Perenual API key not configured',
      detail: 'Set PERENUAL_API_KEY in backend/.env and restart.',
    });
  }
  const name = (req.query.name || '').toString().trim();
  if (!name) return res.status(400).json({ error: 'name is required' });
  try {
    const match = await perenual.findPlant(name);
    res.json(match || null);
  } catch (e) {
    res.status(503).json({ error: 'Perenual unavailable', detail: e.message });
  }
});

// ----- Pest & disease reference (session 1.15 / 1.16) -----
// Read-only catalog. The frontend renders a Reference tab on top of these.

app.get('/api/pest-diseases', async (req, res) => {
  const entries = await prisma.pestDisease.findMany({
    include: { hosts: { select: { id: true, name: true } } },
    orderBy: { name: 'asc' },
  });
  res.json(entries.map(formatPestDisease));
});

app.get('/api/pest-diseases/:id', async (req, res) => {
  const entry = await prisma.pestDisease.findUnique({
    where: { id: req.params.id },
    include: { hosts: { select: { id: true, name: true } } },
  });
  if (!entry) {
    return res.status(404).json({ error: 'Pest/disease entry not found' });
  }
  res.json(formatPestDisease(entry));
});

// ----- Account wishlist -----

app.get('/api/wishlist', async (req, res) => {
  const rows = await prisma.wishlistPlant.findMany({
    where: { userId: req.auth.userId },
    select: { plantId: true },
    orderBy: { createdAt: 'asc' },
  });
  res.json(rows.map((row) => row.plantId));
});

app.post('/api/wishlist/:plantId', async (req, res) => {
  const plant = await prisma.plant.findUnique({
    where: { id: req.params.plantId },
    select: { id: true },
  });
  if (!plant) return res.status(404).json({ error: 'Plant not found' });

  const saved = await prisma.wishlistPlant.upsert({
    where: {
      userId_plantId: { userId: req.auth.userId, plantId: plant.id },
    },
    update: {},
    create: { userId: req.auth.userId, plantId: plant.id },
  });
  res.status(201).json({ plantId: saved.plantId });
});

app.delete('/api/wishlist/:plantId', async (req, res) => {
  await prisma.wishlistPlant.deleteMany({
    where: { userId: req.auth.userId, plantId: req.params.plantId },
  });
  res.json({ ok: true });
});

// ----- Gardens -----

app.get('/api/gardens', async (req, res) => {
  const gardens = await prisma.garden.findMany({
    where: gardenAccessFilter(req.auth.userId),
    include: {
      members: { orderBy: { joinedAt: 'asc' } },
      seasons: {
        orderBy: { year: 'desc' },
        include: {
          plantings: {
            include: {
              plant: { include: { varieties: true } },
              variety: true,
              tasks: { orderBy: { dueDate: 'asc' } },
            },
          },
        },
      },
      seedInventory: { include: { plant: true } },
      beds: {
        orderBy: { createdAt: 'asc' },
        include: {
          placements: { include: { plant: true } },
          history: { include: { plant: true }, orderBy: { year: 'desc' } },
        },
      },
      journal: { include: { plant: true }, orderBy: { date: 'desc' } },
      soilTests: { include: { bed: true }, orderBy: { date: 'desc' } },
    },
    orderBy: { createdAt: 'asc' },
  });
  res.json(gardens.map((garden) => presentGarden(garden, req.auth.userId)));
});

app.get('/api/gardens/:id', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
    include: {
      members: { orderBy: { joinedAt: 'asc' } },
      seasons: {
        orderBy: { year: 'desc' },
        include: {
          plantings: {
            include: {
              plant: { include: { varieties: true } },
              variety: true,
              tasks: { orderBy: { dueDate: 'asc' } },
            },
          },
        },
      },
      seedInventory: { include: { plant: true } },
      beds: {
        orderBy: { createdAt: 'asc' },
        include: {
          placements: { include: { plant: true } },
          history: { include: { plant: true }, orderBy: { year: 'desc' } },
        },
      },
      journal: { include: { plant: true }, orderBy: { date: 'desc' } },
      soilTests: { include: { bed: true }, orderBy: { date: 'desc' } },
    },
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  res.json(presentGarden(garden, req.auth.userId));
});

app.post('/api/gardens', async (req, res) => {
  const { name, context, zone } = req.body;
  if (!name || !context) {
    return res.status(400).json({ error: 'A garden needs a name and a context.' });
  }
  const garden = await prisma.garden.create({
    data: { name, context, zone: zone || null, userId: req.auth.userId },
    include: { members: true },
  });
  res.status(201).json(presentGarden(garden, req.auth.userId));
});

app.patch('/api/gardens/:id', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { name, context, zone } = req.body;
  const updated = await prisma.garden.update({
    where: { id: garden.id },
    data: {
      name: name ?? garden.name,
      context: context ?? garden.context,
      zone: zone ?? garden.zone,
    },
  });
  res.json(updated);
});

// Delete a garden and everything under it. SQLite doesn't cascade
// automatically, so we walk down the tree by hand.
app.delete('/api/gardens/:id', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenOwnerWhere(req.auth.userId, req.params.id),
    include: {
      seasons: { include: { plantings: true } },
      beds: true,
    },
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }

  // Tasks and plantings across every season.
  const plantingIds = garden.seasons.flatMap((s) => s.plantings.map((p) => p.id));
  if (plantingIds.length) {
    await prisma.task.deleteMany({ where: { plantingId: { in: plantingIds } } });
    await prisma.planting.deleteMany({ where: { id: { in: plantingIds } } });
  }

  // Bed children: placements and history rows.
  const bedIds = garden.beds.map((b) => b.id);
  if (bedIds.length) {
    await prisma.placement.deleteMany({ where: { bedId: { in: bedIds } } });
    await prisma.bedHistory.deleteMany({ where: { bedId: { in: bedIds } } });
    await prisma.gardenBed.deleteMany({ where: { id: { in: bedIds } } });
  }

  // Seasons, seed inventory, journal entries, soil tests.
  await prisma.season.deleteMany({ where: { gardenId: garden.id } });
  await prisma.seedInventory.deleteMany({ where: { gardenId: garden.id } });
  await prisma.journalEntry.deleteMany({ where: { gardenId: garden.id } });
  await prisma.soilTest.deleteMany({ where: { gardenId: garden.id } });

  // Finally the garden itself.
  await prisma.garden.delete({ where: { id: garden.id } });
  res.json({ ok: true });
});

// ----- Garden beds -----

app.post('/api/gardens/:id/beds', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { name, bedType, sun, lengthCm, widthCm } = req.body;
  if (!name || !lengthCm || !widthCm) {
    return res.status(400).json({ error: 'A bed needs a name, a length, and a width.' });
  }
  const bed = await prisma.gardenBed.create({
    data: {
      name,
      bedType: bedType || 'raised',
      sun: sun || 'full',
      lengthCm: Number(lengthCm),
      widthCm: Number(widthCm),
      gardenId: garden.id,
    },
  });
  res.status(201).json(bed);
});

app.patch('/api/beds/:id', async (req, res) => {
  const bed = await prisma.gardenBed.findFirst({
    where: bedAccessWhere(req.auth.userId, req.params.id),
  });
  if (!bed) {
    return res.status(404).json({ error: 'Bed not found' });
  }
  const { name, bedType, sun, lengthCm, widthCm, sunHours, squareFoot } = req.body;
  const data = {};
  if (name !== undefined) data.name = name;
  if (bedType !== undefined) data.bedType = bedType;
  if (sun !== undefined) data.sun = sun;
  if (lengthCm !== undefined) data.lengthCm = Number(lengthCm);
  if (widthCm !== undefined) data.widthCm = Number(widthCm);
  // Feature 37 sun-hours + the square-foot toggle, now persisted on the bed.
  if (sunHours !== undefined) data.sunHours = sunHours === null || sunHours === '' ? null : Number(sunHours);
  if (squareFoot !== undefined) data.squareFoot = !!squareFoot;
  const updated = await prisma.gardenBed.update({ where: { id: bed.id }, data });
  res.json(updated);
});

// ----- Seed-starting sowings & hand-pollination log (feature 39, DB-backed) --

app.get('/api/seed-sowings', async (req, res) => {
  const rows = await prisma.seedSowing.findMany({
    where: { userId: req.auth.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(rows);
});

app.post('/api/seed-sowings', async (req, res) => {
  const { plant, variety, tray, cellsSown, dateSown } = req.body;
  if (!plant || !cellsSown) return res.status(400).json({ error: 'A sowing needs a crop and the number of cells.' });
  const row = await prisma.seedSowing.create({
    data: {
      plant, variety: variety || '', tray: tray || '', cellsSown: Number(cellsSown),
      dateSown: dateSown || '', userId: req.auth.userId,
    },
  });
  res.status(201).json(row);
});

app.patch('/api/seed-sowings/:id', async (req, res) => {
  const row = await prisma.seedSowing.findFirst({
    where: { id: req.params.id, userId: req.auth.userId },
  });
  if (!row) return res.status(404).json({ error: 'Sowing not found' });
  const data = {};
  if (req.body.cellsGerminated !== undefined) {
    data.cellsGerminated = Math.min(Number(req.body.cellsGerminated), row.cellsSown);
  }
  const updated = await prisma.seedSowing.update({ where: { id: row.id }, data });
  res.json(updated);
});

app.delete('/api/seed-sowings/:id', async (req, res) => {
  await prisma.seedSowing.deleteMany({ where: { id: req.params.id, userId: req.auth.userId } });
  res.json({ ok: true });
});

app.get('/api/pollination-logs', async (req, res) => {
  const rows = await prisma.pollinationLog.findMany({
    where: { userId: req.auth.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json(rows);
});

app.post('/api/pollination-logs', async (req, res) => {
  const { plant, date } = req.body;
  if (!plant) return res.status(400).json({ error: 'A pollination record needs a crop.' });
  const row = await prisma.pollinationLog.create({
    data: { plant, date: date || '', userId: req.auth.userId },
  });
  res.status(201).json(row);
});

app.delete('/api/pollination-logs/:id', async (req, res) => {
  await prisma.pollinationLog.deleteMany({ where: { id: req.params.id, userId: req.auth.userId } });
  res.json({ ok: true });
});

app.delete('/api/beds/:id', async (req, res) => {
  const bed = await prisma.gardenBed.findFirst({
    where: bedAccessWhere(req.auth.userId, req.params.id),
    include: { placements: true },
  });
  if (!bed) {
    return res.status(404).json({ error: 'Bed not found' });
  }
  // Remember which plants were on this bed so we can sync the season plan.
  const plantIds = [...new Set(bed.placements.map((p) => p.plantId))];
  // Clean up children before the bed itself (SQLite doesn't cascade).
  await prisma.bedHistory.deleteMany({ where: { bedId: bed.id } });
  await prisma.placement.deleteMany({ where: { bedId: bed.id } });
  // Soil tests on this bed should detach (not vanish — they belong to
  // the garden too). Setting bedId to null preserves the historical record.
  await prisma.soilTest.updateMany({
    where: { bedId: bed.id },
    data: { bedId: null },
  });
  await prisma.gardenBed.delete({ where: { id: bed.id } });

  // Sync removal: if a plant is now off ALL beds in the garden, drop its
  // plantings + tasks from the season plan too.
  for (const plantId of plantIds) {
    const stillPlaced = await prisma.placement.findFirst({
      where: { plantId, bed: { gardenId: bed.gardenId } },
    });
    if (!stillPlaced) {
      const plantings = await prisma.planting.findMany({
        where: { plantId, season: { gardenId: bed.gardenId } },
      });
      for (const p of plantings) {
        await prisma.task.deleteMany({ where: { plantingId: p.id } });
        await prisma.planting.delete({ where: { id: p.id } });
      }
    }
  }
  res.json({ ok: true });
});

// ----- Placements (plants placed on a bed) -----

app.post('/api/beds/:id/placements', async (req, res) => {
  const bed = await prisma.gardenBed.findFirst({
    where: bedAccessWhere(req.auth.userId, req.params.id),
  });
  if (!bed) {
    return res.status(404).json({ error: 'Bed not found' });
  }
  const { plantId } = req.body;
  if (!plantId) {
    return res.status(400).json({ error: 'A placement needs a plant.' });
  }
  // Optional quantity — a drag-drop sends none (adds 1); the auto-planner
  // sends a count so a whole plan applies in one call per plant.
  const qty = Math.max(1, Math.floor(Number(req.body.quantity) || 1));
  const plant = await prisma.plant.findUnique({ where: { id: plantId } });
  if (!plant) {
    return res.status(404).json({ error: 'Plant not found' });
  }
  // If this plant is already on the bed, add to it; otherwise create.
  const existing = await prisma.placement.findFirst({
    where: { bedId: bed.id, plantId },
  });
  let placement;
  if (existing) {
    placement = await prisma.placement.update({
      where: { id: existing.id },
      data: { quantity: existing.quantity + qty },
    });
  } else {
    placement = await prisma.placement.create({
      data: { bedId: bed.id, plantId, quantity: qty },
    });
  }

  // Keep the Designer and the Calendar in step: ensure this plant is
  // also in the garden's season plan, so it gets scheduled and
  // generates tasks. We pick the most recent season that has frost
  // dates (the engine needs those).
  let plantingCreated = false;
  const seasons = await prisma.season.findMany({
    where: { gardenId: bed.gardenId },
    orderBy: { year: 'desc' },
  });
  const season = seasons.find((s) => s.lastSpringFrost) || seasons[0];
  if (season) {
    const existingPlanting = await prisma.planting.findFirst({
      where: { seasonId: season.id, plantId },
    });
    if (!existingPlanting) {
      await prisma.planting.create({ data: { seasonId: season.id, plantId } });
      plantingCreated = true;
    }
  }

  res.status(201).json({ ...placement, plantingCreated });
});

app.delete('/api/placements/:id', async (req, res) => {
  const placement = await prisma.placement.findFirst({
    where: {
      id: req.params.id,
      bed: { garden: gardenAccessFilter(req.auth.userId) },
    },
    include: { bed: true },
  });
  if (!placement) {
    return res.status(404).json({ error: 'Placement not found' });
  }
  const { plantId } = placement;
  const gardenId = placement.bed.gardenId;
  await prisma.placement.delete({ where: { id: placement.id } });

  // Sync removal: if this plant is no longer on ANY bed in the garden,
  // drop it from the season plan too (and clear its tasks).
  const stillPlaced = await prisma.placement.findFirst({
    where: { plantId, bed: { gardenId } },
  });
  if (!stillPlaced) {
    const plantings = await prisma.planting.findMany({
      where: { plantId, season: { gardenId } },
    });
    for (const p of plantings) {
      await prisma.task.deleteMany({ where: { plantingId: p.id } });
      await prisma.planting.delete({ where: { id: p.id } });
    }
  }
  res.json({ ok: true });
});

// ----- Bed planting history (for crop rotation) -----

// Manually record a past crop in a bed (used to seed the first year).
app.post('/api/beds/:id/history', async (req, res) => {
  const bed = await prisma.gardenBed.findFirst({
    where: bedAccessWhere(req.auth.userId, req.params.id),
  });
  if (!bed) {
    return res.status(404).json({ error: 'Bed not found' });
  }
  const { year, plantId } = req.body;
  if (!year || !plantId) {
    return res.status(400).json({ error: 'A history entry needs a year and a plant.' });
  }
  const plant = await prisma.plant.findUnique({ where: { id: plantId } });
  if (!plant) {
    return res.status(404).json({ error: 'Plant not found' });
  }
  const entry = await prisma.bedHistory.create({
    data: { bedId: bed.id, year: Number(year), plantId },
    include: { plant: true },
  });
  res.status(201).json(entry);
});

app.delete('/api/bed-history/:id', async (req, res) => {
  const entry = await prisma.bedHistory.findFirst({
    where: {
      id: req.params.id,
      bed: { garden: gardenAccessFilter(req.auth.userId) },
    },
  });
  if (!entry) {
    return res.status(404).json({ error: 'History entry not found' });
  }
  await prisma.bedHistory.delete({ where: { id: entry.id } });
  res.json({ ok: true });
});

// Archive a bed's current plants into its history under a given year —
// this is how the app "remembers" each year going forward.
app.post('/api/beds/:id/archive', async (req, res) => {
  const bed = await prisma.gardenBed.findFirst({
    where: bedAccessWhere(req.auth.userId, req.params.id),
    include: { placements: true },
  });
  if (!bed) {
    return res.status(404).json({ error: 'Bed not found' });
  }
  const year = Number(req.body.year);
  if (!year) {
    return res.status(400).json({ error: 'Archiving needs a year.' });
  }
  let added = 0;
  for (const placement of bed.placements) {
    await prisma.bedHistory.create({
      data: { bedId: bed.id, year, plantId: placement.plantId },
    });
    added += 1;
  }
  res.json({ added, year });
});

// ----- Journal entries (harvest, spray, bloom...) -----

app.post('/api/gardens/:id/journal', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { type, date, notes, amount, plantId, photoUrl } = req.body;
  if (!type || !date) {
    return res.status(400).json({ error: 'A journal entry needs a type and a date.' });
  }
  if (plantId) {
    const plant = await prisma.plant.findUnique({ where: { id: plantId }, select: { id: true } });
    if (!plant) return res.status(404).json({ error: 'Plant not found' });
  }
  const entry = await prisma.journalEntry.create({
    data: {
      gardenId: garden.id,
      type,
      // Parse the date at local noon so it never slips to the day before.
      date: new Date(`${date}T12:00:00`),
      notes: notes || '',
      amount: amount || null,
      photoUrl: photoUrl || null,
      plantId: plantId || null,
    },
    include: { plant: true },
  });
  res.status(201).json(entry);
});

app.delete('/api/journal/:id', async (req, res) => {
  const entry = await prisma.journalEntry.findFirst({
    where: { id: req.params.id, garden: gardenAccessFilter(req.auth.userId) },
  });
  if (!entry) {
    return res.status(404).json({ error: 'Journal entry not found' });
  }
  await prisma.journalEntry.delete({ where: { id: entry.id } });
  res.json({ ok: true });
});

// ----- Soil tests (session 7.7) -----
// Lab or home-test readings recorded against a garden (and optionally a
// specific bed). All numeric fields are stored as strings so gardeners
// can record either "low / medium / high" labels or actual numbers / ppm.

app.post('/api/gardens/:id/soil-tests', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { date, bedId, ph, nitrogen, phosphorus, potassium, organicMatter, notes } = req.body;
  if (!date) {
    return res.status(400).json({ error: 'A soil test needs a date.' });
  }
  // Make sure the bed (if any) belongs to this garden.
  if (bedId) {
    const bed = await prisma.gardenBed.findUnique({ where: { id: bedId } });
    if (!bed || bed.gardenId !== garden.id) {
      return res.status(400).json({ error: 'That bed is not in this garden.' });
    }
  }
  const test = await prisma.soilTest.create({
    data: {
      gardenId: garden.id,
      bedId: bedId || null,
      // Parse the date at local noon so it never slips a day.
      date: new Date(`${date}T12:00:00`),
      ph: ph || null,
      nitrogen: nitrogen || null,
      phosphorus: phosphorus || null,
      potassium: potassium || null,
      organicMatter: organicMatter || null,
      notes: notes || '',
    },
    include: { bed: true },
  });
  res.status(201).json(test);
});

app.delete('/api/soil-tests/:id', async (req, res) => {
  const test = await prisma.soilTest.findFirst({
    where: { id: req.params.id, garden: gardenAccessFilter(req.auth.userId) },
  });
  if (!test) {
    return res.status(404).json({ error: 'Soil test not found' });
  }
  await prisma.soilTest.delete({ where: { id: test.id } });
  res.json({ ok: true });
});

// ----- Seasons -----

app.post('/api/gardens/:id/seasons', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { year, lastSpringFrost, firstFallFrost, budgetMin, budgetMax } = req.body;
  if (!year) {
    return res.status(400).json({ error: 'A season needs a year.' });
  }
  const season = await prisma.season.create({
    data: {
      year: Number(year),
      lastSpringFrost: lastSpringFrost || null,
      firstFallFrost: firstFallFrost || null,
      budgetMin: budgetMin ? Number(budgetMin) : null,
      budgetMax: budgetMax ? Number(budgetMax) : null,
      gardenId: garden.id,
    },
  });
  res.status(201).json(season);
});

app.patch('/api/seasons/:id', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  const { lastSpringFrost, firstFallFrost, budgetMin, budgetMax } = req.body;
  // Only change the fields that were actually sent in the request.
  const data = {};
  if (lastSpringFrost !== undefined) data.lastSpringFrost = lastSpringFrost || null;
  if (firstFallFrost !== undefined) data.firstFallFrost = firstFallFrost || null;
  if (budgetMin !== undefined) data.budgetMin = budgetMin ? Number(budgetMin) : null;
  if (budgetMax !== undefined) data.budgetMax = budgetMax ? Number(budgetMax) : null;
  const updated = await prisma.season.update({ where: { id: season.id }, data });
  res.json(updated);
});

app.delete('/api/seasons/:id', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
    include: { plantings: true },
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  // Clean up the season's plantings (and their tasks) before the season itself.
  const plantingIds = season.plantings.map((p) => p.id);
  if (plantingIds.length) {
    await prisma.task.deleteMany({ where: { plantingId: { in: plantingIds } } });
    await prisma.planting.deleteMany({ where: { id: { in: plantingIds } } });
  }
  await prisma.season.delete({ where: { id: season.id } });
  res.json({ ok: true });
});

// ----- Seed inventory -----

app.post('/api/gardens/:id/seeds', async (req, res) => {
  const garden = await prisma.garden.findFirst({
    where: gardenAccessWhere(req.auth.userId, req.params.id),
  });
  if (!garden) {
    return res.status(404).json({ error: 'Garden not found' });
  }
  const { plantId, packets, notes } = req.body;
  if (!plantId) {
    return res.status(400).json({ error: 'A seed entry needs a plant.' });
  }
  const plant = await prisma.plant.findUnique({ where: { id: plantId }, select: { id: true } });
  if (!plant) return res.status(404).json({ error: 'Plant not found' });
  const entry = await prisma.seedInventory.create({
    data: {
      gardenId: garden.id,
      plantId,
      packets: packets ? Number(packets) : 1,
      notes: notes || '',
    },
  });
  res.status(201).json(entry);
});

app.delete('/api/seeds/:id', async (req, res) => {
  const entry = await prisma.seedInventory.findFirst({
    where: { id: req.params.id, garden: gardenAccessFilter(req.auth.userId) },
  });
  if (!entry) {
    return res.status(404).json({ error: 'Seed entry not found' });
  }
  await prisma.seedInventory.delete({ where: { id: entry.id } });
  res.json({ ok: true });
});

// ----- Plantings -----
// A planting is one plant chosen for one season. `method` is optional
// ('indoors' | 'direct' | 'seedling'); null means "let the engine decide".

app.post('/api/seasons/:id/plantings', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  const { plantId, method } = req.body;
  if (!plantId) {
    return res.status(400).json({ error: 'A planting needs a plant.' });
  }
  const plant = await prisma.plant.findUnique({ where: { id: plantId } });
  if (!plant) {
    return res.status(404).json({ error: 'Plant not found' });
  }
  const planting = await prisma.planting.create({
    data: { seasonId: season.id, plantId, method: method || null },
    include: { plant: true },
  });
  res.status(201).json(planting);
});

app.patch('/api/plantings/:id', async (req, res) => {
  const planting = await prisma.planting.findFirst({
    where: plantingAccessWhere(req.auth.userId, req.params.id),
  });
  if (!planting) {
    return res.status(404).json({ error: 'Planting not found' });
  }
  const { method, overrides, varietyId } = req.body;
  const data = {};
  if (method !== undefined) data.method = method || null;
  if (varietyId !== undefined) {
    if (!varietyId) {
      data.varietyId = null;
    } else {
      const variety = await prisma.variety.findFirst({
        where: { id: varietyId, plantId: planting.plantId },
        select: { id: true },
      });
      if (!variety) {
        return res.status(400).json({ error: 'That variety does not belong to this plant.' });
      }
      data.varietyId = variety.id;
    }
  }
  if (overrides !== undefined) {
    // Store the overrides object as JSON text; an empty object means none.
    data.overrides =
      overrides && Object.keys(overrides).length ? JSON.stringify(overrides) : null;
  }
  const updated = await prisma.planting.update({ where: { id: planting.id }, data });
  res.json(updated);
});

app.delete('/api/plantings/:id', async (req, res) => {
  const planting = await prisma.planting.findFirst({
    where: plantingAccessWhere(req.auth.userId, req.params.id),
    include: { season: true },
  });
  if (!planting) {
    return res.status(404).json({ error: 'Planting not found' });
  }
  const { plantId } = planting;
  const gardenId = planting.season.gardenId;
  // Remove the planting's tasks first so nothing is left orphaned.
  await prisma.task.deleteMany({ where: { plantingId: planting.id } });
  await prisma.planting.delete({ where: { id: planting.id } });

  // Sync removal: drop this plant's bed placements in the same garden.
  await prisma.placement.deleteMany({
    where: { plantId, bed: { gardenId } },
  });
  res.json({ ok: true });
});

// A planting's schedule, built with that planting's own method and
// any date overrides the gardener has set.
app.get('/api/plantings/:id/schedule', async (req, res) => {
  const planting = await prisma.planting.findFirst({
    where: plantingAccessWhere(req.auth.userId, req.params.id),
  });
  if (!planting) {
    return res.status(404).json({ error: 'Planting not found' });
  }
  const plant = await prisma.plant.findUnique({ where: { id: planting.plantId } });
  const season = await prisma.season.findUnique({ where: { id: planting.seasonId } });
  if (!plant || !season) {
    return res.status(404).json({ error: 'Plant or season not found' });
  }
  if (!season.lastSpringFrost) {
    return res.status(400).json({ error: 'This season has no frost dates set yet.' });
  }
  const overrides = planting.overrides ? JSON.parse(planting.overrides) : {};

  // If the gardener picked a specific variety, use its days-to-maturity.
  let variety = null;
  if (planting.varietyId) {
    const v = await prisma.variety.findUnique({ where: { id: planting.varietyId } });
    if (v) variety = { name: v.name, daysToMaturity: v.daysToMaturity };
  }

  const batches = buildSuccession(plant, season, {
    method: planting.method || undefined,
    overrides,
    variety,
  });
  res.json(batches);
});

// Apply a themed template: add each of its plants to the season as a
// planting, skipping any that are already there.
app.post('/api/seasons/:id/apply-template', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
    include: { plantings: true },
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  const template = templates.find((t) => t.id === req.body.templateId);
  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }
  const already = new Set(season.plantings.map((p) => p.plantId));
  let added = 0;
  for (const plantId of template.plantIds) {
    if (already.has(plantId)) continue;
    const plant = await prisma.plant.findUnique({ where: { id: plantId } });
    if (!plant) continue;
    await prisma.planting.create({ data: { seasonId: season.id, plantId } });
    added += 1;
  }
  res.json({ added, template: template.name });
});

// Friendly labels for the care task types stored on each plant.
const CARE_LABELS = {
  stake: 'Stake',
  prune: 'Prune',
  pinch: 'Pinch back',
  deadhead: 'Deadhead',
  thin: 'Thin seedlings',
  hill: 'Hill up soil',
  divide: 'Divide',
  cure: 'Cure after harvest',
  'take-cuttings': 'Take cuttings',
};

// ----- Task generation -----
// Turn every planting's schedule into dated Task records the gardener
// can tick off — schedule events plus care tasks (prune, stake...).
// Re-running it rebuilds the tasks from scratch.
app.post('/api/seasons/:id/generate-tasks', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
    include: { plantings: true },
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  if (!season.lastSpringFrost) {
    return res.status(400).json({ error: 'This season has no frost dates set yet.' });
  }

  let created = 0;
  for (const planting of season.plantings) {
    // Clear this planting's old tasks, then rebuild from its schedule.
    await prisma.task.deleteMany({ where: { plantingId: planting.id } });

    const plant = await prisma.plant.findUnique({ where: { id: planting.plantId } });
    if (!plant) continue;

    let variety = null;
    if (planting.varietyId) {
      const v = await prisma.variety.findUnique({ where: { id: planting.varietyId } });
      if (v) variety = { name: v.name, daysToMaturity: v.daysToMaturity };
    }
    const overrides = planting.overrides ? JSON.parse(planting.overrides) : {};
    const batches = buildSuccession(plant, season, {
      method: planting.method || undefined,
      overrides,
      variety,
    });

    for (const batch of batches) {
      for (const event of batch.events) {
        await prisma.task.create({
          data: {
            plantingId: planting.id,
            type: event.key,
            label: `${event.label} — ${plant.name}`,
            dueDate: new Date(event.date),
          },
        });
        created += 1;
      }
    }

    // Session 6.2: care tasks (prune, stake, thin, cuttings...) from the
    // plant's taskTypes — added once, for the main planting.
    const main = batches[0];
    const careTypes = (plant.taskTypes ? JSON.parse(plant.taskTypes) : []).filter(
      (t) => t !== 'harden-off' // already a scheduled event
    );
    if (main && careTypes.length) {
      const ev = {};
      main.events.forEach((e) => {
        ev[e.key] = e;
      });
      const inGround = ev['transplant'] || ev['direct-sow'];
      const harvest = ev['harvest'];
      if (inGround) {
        const inG = new Date(inGround.date).getTime();
        const DAY = 86400000;
        for (const ct of careTypes) {
          let due;
          if (ct === 'cure' && harvest) {
            due = new Date(harvest.date); // curing happens at harvest
          } else if (ct === 'thin') {
            due = new Date(inG + 14 * DAY); // thinning happens early
          } else if (harvest) {
            // most care happens about a third of the way through growth
            due = new Date(inG + (new Date(harvest.date).getTime() - inG) * 0.33);
          } else {
            due = new Date(inG + 21 * DAY);
          }
          await prisma.task.create({
            data: {
              plantingId: planting.id,
              type: `care-${ct}`,
              label: `${CARE_LABELS[ct] || ct} — ${plant.name}`,
              dueDate: due,
            },
          });
          created += 1;
        }
      }
    }

    // Session 6.6: fertilizing reminders every 3 weeks through growth.
    if (main) {
      const fEv = {};
      main.events.forEach((e) => {
        fEv[e.key] = e;
      });
      const fStart = fEv['transplant'] || fEv['direct-sow'];
      const fHarvest = fEv['harvest'];
      if (fStart && fHarvest) {
        const DAY = 86400000;
        const endMs = new Date(fHarvest.date).getTime();
        let feedMs = new Date(fStart.date).getTime() + 21 * DAY;
        let n = 1;
        while (feedMs < endMs && n <= 8) {
          await prisma.task.create({
            data: {
              plantingId: planting.id,
              type: 'fertilize',
              label: `Feed / fertilize — ${plant.name}`,
              dueDate: new Date(feedMs),
            },
          });
          created += 1;
          feedMs += 21 * DAY;
          n += 1;
        }
      }
    }
  }
  res.json({ created });
});

// ----- Task endpoints (session 6.3) -----

// Every task for a season, across all its plantings, soonest first.
app.get('/api/seasons/:id/tasks', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
    include: { plantings: true },
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  const plantingIds = season.plantings.map((p) => p.id);
  const tasks = await prisma.task.findMany({
    where: { plantingId: { in: plantingIds } },
    orderBy: { dueDate: 'asc' },
  });
  res.json(tasks);
});

// Download a season's tasks as an .ics calendar file (session 6.5).
app.get('/api/seasons/:id/tasks.ics', async (req, res) => {
  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, req.params.id),
    include: { plantings: true },
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  const plantingIds = season.plantings.map((p) => p.id);
  const tasks = await prisma.task.findMany({
    where: { plantingId: { in: plantingIds } },
    orderBy: { dueDate: 'asc' },
  });
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="garden-tasks.ics"');
  res.send(
    buildICS(tasks, {
      weekdayTime: req.query.weekday,
      weekendTime: req.query.weekend,
    })
  );
});

// Toggle (or explicitly set) a task's done flag.
app.patch('/api/tasks/:id', async (req, res) => {
  const task = await prisma.task.findFirst({
    where: {
      id: req.params.id,
      planting: { season: { garden: gardenAccessFilter(req.auth.userId) } },
    },
  });
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  const done = req.body.done !== undefined ? !!req.body.done : !task.done;
  const updated = await prisma.task.update({
    where: { id: task.id },
    data: { done },
  });
  res.json(updated);
});

// ----- The scheduling engine -----
// Wire the engine to the backend: given a plant and a season (both
// from the database), run buildSchedule and return the result.
//   GET /api/schedule?plantId=tomato&seasonId=...&method=seedling
// `method` is optional ('indoors' | 'seedling' | 'direct').
app.get('/api/schedule', async (req, res) => {
  const { plantId, seasonId, method } = req.query;
  if (!plantId || !seasonId) {
    return res.status(400).json({ error: 'plantId and seasonId are both required.' });
  }

  const plant = await prisma.plant.findUnique({ where: { id: plantId } });
  if (!plant) {
    return res.status(404).json({ error: 'Plant not found' });
  }

  const season = await prisma.season.findFirst({
    where: seasonAccessWhere(req.auth.userId, seasonId),
  });
  if (!season) {
    return res.status(404).json({ error: 'Season not found' });
  }
  if (!season.lastSpringFrost) {
    return res.status(400).json({ error: 'This season has no frost dates set yet.' });
  }

  // buildSuccession returns an array: one schedule for a normal plant,
  // several (one per re-sown batch) for a direct-sown succession crop.
  const batches = buildSuccession(plant, season, { method });
  res.json(batches);
});

// ----- Garden Assistant (the scoped AI agent) -----
// A vision/chat LLM, reached through backend/assistant.js, that answers
// gardening questions and diagnoses plant problems from a photo. It is
// rate-limited (backend/ratelimit.js) and, when it can't answer a reasonable
// question, the gap is logged to AssistantFeedback for the developer.

// Authenticated user id is the durable rate-limit key. The old browser key and
// IP fallbacks only support local transition data.
function userKeyFor(req) {
  return req.auth?.userId || (req.headers['x-user-key'] || '').toString().trim() || req.ip || 'anon';
}

function requireAdmin(req, res, next) {
  const admins = new Set(
    (process.env.ADMIN_USER_IDS || '').split(',').map((id) => id.trim()).filter(Boolean)
  );
  if (!admins.has(req.auth.userId)) return res.status(403).json({ error: 'Admin access required' });
  return next();
}

// Build a compact, plain-text summary of the gardener's data so the agent can
// give personalized, app-aware answers. Kept bounded on purpose — we send the
// shape of the garden, not every row.
async function buildAssistantContext(gardenId, userId) {
  const parts = [];

  // The catalog plant names, so the agent can answer "is X in the app?".
  const plants = await prisma.plant.findMany({ select: { name: true }, orderBy: { name: 'asc' } });
  if (plants.length) {
    parts.push(`Catalog (${plants.length} plants): ${plants.map((p) => p.name).join(', ')}.`);
  }

  if (gardenId) {
    const g = await prisma.garden.findFirst({
      where: gardenAccessWhere(userId, gardenId),
      include: {
        seasons: {
          orderBy: { year: 'desc' },
          take: 1,
          include: { plantings: { include: { plant: true, variety: true } } },
        },
        beds: { include: { placements: { include: { plant: true } } } },
        soilTests: { orderBy: { date: 'desc' }, take: 1, include: { bed: true } },
      },
    });
    if (g) {
      parts.push(
        `Active garden: "${g.name}" (${g.context}${g.zone ? `, zone ${g.zone}` : ''}${
          g.locationName ? `, ${g.locationName}` : ''
        }).`
      );
      const s = g.seasons[0];
      if (s) {
        const plantings = s.plantings
          .map((p) => p.plant.name + (p.variety ? ` (${p.variety.name})` : ''))
          .join(', ');
        parts.push(
          `Latest season ${s.year}: last frost ${s.lastSpringFrost || '—'}, first frost ${
            s.firstFallFrost || '—'
          }${
            s.budgetMin != null || s.budgetMax != null
              ? `, budget ${s.budgetMin ?? '?'}–${s.budgetMax ?? '?'}`
              : ''
          }. Plantings: ${plantings || 'none yet'}.`
        );
      }
      if (g.beds.length) {
        parts.push(
          `Beds: ${g.beds
            .map(
              (b) =>
                `${b.name} (${b.lengthCm}×${b.widthCm}cm${
                  b.placements.length ? ', ' + b.placements.map((pl) => pl.plant.name).join('/') : ''
                })`
            )
            .join('; ')}.`
        );
      }
      if (g.soilTests[0]) {
        const t = g.soilTests[0];
        parts.push(
          `Most recent soil test${t.bed ? ` (${t.bed.name})` : ''}: pH ${t.ph || '—'}, N ${
            t.nitrogen || '—'
          }, P ${t.phosphorus || '—'}, K ${t.potassium || '—'}.`
        );
      }
    }
  }
  return parts.join('\n');
}

// Status: is the assistant wired up? Also returns this caller's remaining quota.
app.get('/api/assistant/status', (req, res) => {
  const limits = rateLimit.peek(userKeyFor(req));
  res.json({ ...assistant.status(), rateLimit: limits });
});

// Ask the assistant a question and/or send a photo to diagnose.
app.post('/api/assistant/ask', async (req, res) => {
  if (!assistant.isConfigured()) {
    return res.status(503).json({
      error: 'Assistant not configured',
      detail: 'Set OPENROUTER_API_KEY in backend/.env (or ASSISTANT_PROVIDER=ollama) and restart.',
    });
  }

  const question = (req.body.question || '').toString().trim();
  const imageDataUrl = req.body.imageDataUrl || null;
  const gardenId = req.body.gardenId || null;
  if (!question && !imageDataUrl) {
    return res.status(400).json({ error: 'Ask a question or attach a photo.' });
  }

  // Rate limit BEFORE spending an API call.
  const gate = rateLimit.consume(userKeyFor(req));
  if (!gate.allowed) {
    return res.status(429).json({ error: 'Rate limit reached', detail: gate.message, rateLimit: gate });
  }

  try {
    const context = await buildAssistantContext(gardenId, req.auth.userId);
    const result = await assistant.ask({ question, imageDataUrl, context });

    // Map any suggested pest/disease names to real Reference-tab entries so the
    // frontend can deep-link them.
    let references = [];
    if (result.suggestedReferenceNames.length) {
      const all = await prisma.pestDisease.findMany({ select: { id: true, name: true, kind: true } });
      references = result.suggestedReferenceNames
        .map((name) => {
          const n = name.toLowerCase();
          return all.find((e) => e.name.toLowerCase().includes(n) || n.includes(e.name.toLowerCase()));
        })
        .filter(Boolean);
    }

    // The developer feedback loop: log questions the agent couldn't answer well.
    let loggedFeedback = false;
    if (result.needsDeveloper) {
      await prisma.assistantFeedback.create({
        data: {
          question: question || '(photo only)',
          hadImage: !!imageDataUrl,
          reason: result.reason || '',
          confidence: result.confidence,
          gardenId: gardenId || null,
        },
      });
      loggedFeedback = true;
    }

    res.json({ ...result, references, loggedFeedback, rateLimit: rateLimit.peek(userKeyFor(req)) });
  } catch (e) {
    const status = e.status === 503 ? 503 : 502;
    res.status(status).json({ error: 'Assistant request failed', detail: e.message });
  }
});

// Seed-packet OCR (feature 33). Reads a packet photo via the assistant's vision
// provider and returns a structured DRAFT — never auto-saved. The frontend lets
// the gardener confirm and then POSTs to the normal seed-inventory endpoint.
app.post('/api/seed-packet/scan', async (req, res) => {
  if (!assistant.isConfigured()) {
    return res.status(503).json({
      error: 'Seed-packet scanning needs the Garden Assistant',
      detail: 'Set OPENROUTER_API_KEY in backend/.env (or ASSISTANT_PROVIDER=ollama) and restart.',
    });
  }
  const imageDataUrl = req.body.imageDataUrl || null;
  if (!imageDataUrl) return res.status(400).json({ error: 'Attach a photo of the seed packet.' });

  const gate = rateLimit.consume(userKeyFor(req));
  if (!gate.allowed) {
    return res.status(429).json({ error: 'Rate limit reached', detail: gate.message, rateLimit: gate });
  }

  try {
    const scan = await assistant.scanSeedPacket(imageDataUrl);
    // Try to match the read crop name to a catalog plant so it can go straight
    // into the seed inventory on confirm.
    let matchedPlant = null;
    if (scan.readable && scan.plantName) {
      const n = scan.plantName.toLowerCase();
      const plants = await prisma.plant.findMany({ select: { id: true, name: true } });
      matchedPlant = plants.find((p) => p.name.toLowerCase() === n)
        || plants.find((p) => p.name.toLowerCase().includes(n) || n.includes(p.name.toLowerCase()))
        || null;
    }
    res.json({ ...scan, matchedPlant, rateLimit: rateLimit.peek(userKeyFor(req)) });
  } catch (e) {
    const status = e.status === 503 ? 503 : 502;
    res.status(status).json({ error: 'Seed-packet scan failed', detail: e.message });
  }
});

// Developer view: list logged questions the assistant couldn't answer.
app.get('/api/assistant/feedback', requireAdmin, async (req, res) => {
  const status = (req.query.status || '').toString().trim();
  const entries = await prisma.assistantFeedback.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: 'desc' },
  });
  res.json(entries);
});

// Mark a feedback item reviewed (or delete it).
app.patch('/api/assistant/feedback/:id', requireAdmin, async (req, res) => {
  try {
    const updated = await prisma.assistantFeedback.update({
      where: { id: req.params.id },
      data: { status: (req.body.status || 'reviewed').toString() },
    });
    res.json(updated);
  } catch {
    res.status(404).json({ error: 'Feedback item not found' });
  }
});

app.delete('/api/assistant/feedback/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.assistantFeedback.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'Feedback item not found' });
  }
});

// Return predictable JSON for middleware and unexpected route failures. In
// particular, a blocked browser origin is a client error—not a server crash.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.code === 'CORS_ORIGIN_DENIED') {
    return res.status(403).json({ error: 'Origin is not allowed by CORS' });
  }

  console.error(error);
  return res.status(error?.status || 500).json({ error: 'Internal server error' });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`Backend running on ${HOST}:${PORT}`);
});

async function shutdown(signal) {
  console.log(`${signal} received; shutting down.`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
