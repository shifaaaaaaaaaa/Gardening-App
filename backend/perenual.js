// Perenual API integration (Phase 9, session 9.6) — STUB.
//
// Why this is a stub: the Perenual API needs a free key (register at
// https://perenual.com/users/register; the free tier allows 100 requests/day).
// Until a key is set, this module is dormant: isConfigured() returns false
// and every fetch function returns null without making a network call.
// The rest of the app already behaves correctly with no enrichment — we
// already have extension-service-sourced care tips and a curated
// pest/disease catalog. Perenual would mainly add plant images and a
// second-opinion on care, both nice but not load-bearing.
//
// Activation (when the gardener is ready):
//   1. Get a free key at https://perenual.com/users/register.
//   2. Create backend/.env if it doesn't exist.
//   3. Add a line: PERENUAL_API_KEY=your_key_here
//   4. Restart the backend (node server.js).
//   5. Hit POST /api/plants/:id/enrich-from-perenual to enrich one plant.
//
// The .env file is in .gitignore, so the key never reaches GitHub.

const API_BASE = 'https://perenual.com/api/v2';

function getKey() {
  return process.env.PERENUAL_API_KEY || null;
}

function isConfigured() {
  return !!getKey();
}

// Search Perenual's catalog by name. Returns the first match's metadata,
// or null if there's no match or no key.
async function searchByName(plantName) {
  const key = getKey();
  if (!key) return null;
  const url = `${API_BASE}/species-list?key=${encodeURIComponent(key)}&q=${encodeURIComponent(plantName)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Perenual search returned ${res.status}`);
  }
  const data = await res.json();
  return (data.data && data.data[0]) || null;
}

// Pull full details for a Perenual species id.
async function fetchSpecies(id) {
  const key = getKey();
  if (!key) return null;
  const url = `${API_BASE}/species/details/${id}?key=${encodeURIComponent(key)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Perenual details returned ${res.status}`);
  }
  return res.json();
}

// Combined helper: search by name, then fetch full details for the top match.
async function findPlant(plantName) {
  const match = await searchByName(plantName);
  if (!match) return null;
  return fetchSpecies(match.id);
}

module.exports = { isConfigured, searchByName, fetchSpecies, findPlant };
