// ============================================================
// Bed designer calculations (sessions 5.6 – 5.8)
// ------------------------------------------------------------
// Pure functions — no React. Each takes plant/bed data and
// returns a number or a small array. Easy to reason about.
// ============================================================

const FOOT_CM = 30.48;

// ----- 5.6: Spacing guidance -----
// The largest number of a plant that fits in a bed, from the
// plant's spacing and the bed's real dimensions.
export function plantsThatFit(plant, bed) {
  const spacing = plant && (plant.spacingCmMin || plant.spacingCmMax);
  if (!spacing || !bed) return null;
  const cols = Math.floor(bed.lengthCm / spacing);
  const rows = Math.floor(bed.widthCm / spacing);
  return Math.max(0, cols * rows);
}

// ----- 5.7: Square-foot gardening -----
// How many of a plant go in one 12-inch square. The square-foot
// method uses tidy counts — 1, 4, 9, or 16 — based on spacing.
export function sfgPerSquare(plant) {
  const spacingCm = (plant && (plant.spacingCmMin || plant.spacingCmMax)) || 30;
  const spacingIn = spacingCm / 2.54;
  const perSide = Math.max(1, Math.min(4, Math.floor(12 / spacingIn)));
  return perSide * perSide;
}

// How many whole 1-foot squares a bed is divided into.
export function sfgSquares(bed) {
  const cols = Math.max(1, Math.floor(bed.lengthCm / FOOT_CM));
  const rows = Math.max(1, Math.floor(bed.widthCm / FOOT_CM));
  return { cols, rows, total: cols * rows };
}

// The pixel size of one square-foot square on screen.
export function squarePx(pxPerCm) {
  return FOOT_CM * pxPerCm;
}

// ----- 5.9: Crop-rotation report -----
// A botanical family should rest a few years before returning to a bed.
const ROTATION_YEARS = 3;

// Build a rotation report for one bed.
//   placedPlants — catalog plant objects currently placed in the bed
//   history      — bed.history entries: [{ year, plant: { family, name } }]
//   currentYear  — the year being planned
// Returns the families grown recently, and a warning per placed plant
// whose family clashes with that recent history.
export function rotationReport(placedPlants, history, currentYear) {
  // Most recent year each family was grown here, within the window.
  const recent = {};
  (history || []).forEach((h) => {
    const family = h.plant && h.plant.family;
    if (!family) return;
    if (h.year < currentYear && currentYear - h.year < ROTATION_YEARS) {
      if (!recent[family] || h.year > recent[family]) recent[family] = h.year;
    }
  });

  const warnings = [];
  const seen = new Set();
  placedPlants.forEach((plant) => {
    if (plant.family && recent[plant.family] && !seen.has(plant.family)) {
      seen.add(plant.family);
      warnings.push({
        family: plant.family,
        plant: plant.name,
        lastGrown: recent[plant.family],
      });
    }
  });

  return { warnings, recentFamilies: recent };
}

// ----- Phase 11: per-bed sun mapping (feature 37) -----
// Translate observed daily sun-hours into the sun level the catalog uses.
// 6+ hours is full sun; 3–6 is partial; under 3 is shade.
export const SUN_LEVEL_LABEL = { full: 'full sun', part: 'partial shade', shade: 'shade' };
export function sunLevelFromHours(hours) {
  if (hours == null || hours === '') return null;
  const n = Number(hours);
  if (!isFinite(n)) return null;
  if (n >= 6) return 'full';
  if (n >= 3) return 'part';
  return 'shade';
}

// ============================================================
// Phase 11: Smart bed auto-planner (feature 30)
// ------------------------------------------------------------
// Suggest an optimal set of plants + quantities for a bed, honoring:
//   • the bed's SUN (full beds take everything; part/shade beds only
//     partial-tolerant plants),
//   • CROP ROTATION (skip botanical families grown here too recently),
//   • COMPANION planting (grow a synergistic "guild"; never pair plants
//     that dislike each other),
//   • SPACING (fit sensible quantities into the bed's real area).
// Pure function — easy to test. `variant` lets the UI offer alternative
// plans (a "shuffle") by seeding the guild from a different strong plant.
// ============================================================
export function autoPlanBed(bed, catalog, opts = {}) {
  const goal = opts.goal || 'all';
  const currentYear = opts.currentYear || new Date().getFullYear();
  const variant = opts.variant || 0;
  const maxKinds = opts.maxKinds || 6;
  if (!bed || !catalog || !catalog.length) {
    return { items: [], companions: [], avoidedFamilies: [], notes: [] };
  }

  // Families grown here within the rotation window — to be avoided.
  const recent = {};
  (bed.history || []).forEach((h) => {
    const f = h.plant && h.plant.family;
    if (f && h.year < currentYear && currentYear - h.year < ROTATION_YEARS) {
      recent[f] = Math.max(recent[f] || 0, h.year);
    }
  });
  const avoidedFamilies = Object.keys(recent);

  const partShade = bed.sun === 'part' || bed.sun === 'shade';
  const cands = catalog.filter((p) => {
    if (partShade && p.sun !== 'partial') return false;
    if (goal === 'vegetable' && p.category !== 'vegetable') return false;
    if (goal === 'herb' && p.category !== 'herb') return false;
    if (goal === 'flower' && p.category !== 'flower') return false;
    if (goal === 'pollinator' && p.pollinatorValue !== 'high') return false;
    if (p.family && recent[p.family]) return false;
    if (!(p.spacingCmMin || p.spacingCmMax)) return false;
    return true;
  });
  if (!cands.length) {
    return {
      items: [], companions: [], avoidedFamilies,
      notes: ['No suitable plants for this bed under the current filters — the sun level or recent crop rotation may be limiting the options.'],
    };
  }

  // A base desirability score (favors productive veg, pollinators, natives,
  // and sociable plants — fitting the app's organic, pollinator-first ethos).
  const base = (p) => {
    let s = 0;
    if (p.category === 'vegetable') s += 2;
    if (p.pollinatorValue === 'high') s += 2;
    else if (p.pollinatorValue === 'moderate') s += 1;
    if (p.native) s += 1.5;
    s += Math.min(2, (p.companionGoodWith || []).length * 0.08);
    return s;
  };
  const pool = [...cands].sort((a, b) => base(b) - base(a));

  // Seed the guild (variant rotates among the strongest few for alternatives).
  const seedIdx = variant % Math.min(pool.length, 5);
  const chosen = [pool[seedIdx]];
  const chosenIds = new Set([pool[seedIdx].id]);

  const conflicts = (p) =>
    chosen.some((c) =>
      (p.companionAvoid || []).includes(c.id) || (c.companionAvoid || []).includes(p.id)
    );
  const goodWithChosen = (p) =>
    chosen.reduce(
      (n, c) =>
        n +
        ((p.companionGoodWith || []).includes(c.id) || (c.companionGoodWith || []).includes(p.id) ? 1 : 0),
      0
    );

  // Grow the guild: each step add the conflict-free plant that adds the most
  // companion synergy (then base desirability).
  while (chosen.length < maxKinds) {
    let best = null;
    let bestScore = -Infinity;
    for (const p of pool) {
      if (chosenIds.has(p.id) || conflicts(p)) continue;
      const score = goodWithChosen(p) * 3 + base(p);
      if (score > bestScore) { bestScore = score; best = p; }
    }
    if (!best) break;
    chosen.push(best);
    chosenIds.add(best.id);
  }

  // Share the bed's area across the chosen plants; quantity from spacing.
  const area = (bed.lengthCm || 0) * (bed.widthCm || 0);
  const share = chosen.length ? area / chosen.length : 0;
  const items = chosen.map((p) => {
    const spacing = p.spacingCmMin || p.spacingCmMax || 30;
    const qty = Math.max(1, Math.floor(share / (spacing * spacing)));
    const pairs = chosen
      .filter((c) => c.id !== p.id &&
        ((p.companionGoodWith || []).includes(c.id) || (c.companionGoodWith || []).includes(p.id)))
      .map((c) => c.name);
    const reasons = [];
    if (pairs.length) reasons.push(`pairs with ${pairs.slice(0, 3).join(', ')}`);
    if (p.pollinatorValue === 'high') reasons.push('great for pollinators');
    if (p.native) reasons.push('native');
    return { plantId: p.id, name: p.name, category: p.category, type: p.type, quantity: qty, reasons };
  });

  const companions = companionHints(chosen).filter((h) => h.type === 'good');
  const notes = [
    partShade ? 'Chosen for partial-shade tolerance.' : 'Full-sun bed — the full range of plants was considered.',
  ];
  if (avoidedFamilies.length) notes.push(`Skipped families grown here recently: ${avoidedFamilies.join(', ')}.`);
  notes.push(`${companions.length} beneficial companion pairing${companions.length === 1 ? '' : 's'} in this plan.`);

  return { items, companions, avoidedFamilies, notes };
}

// ----- 5.8: Companion-planting hints -----
// Given the catalog plant objects placed in one bed, return the
// good and bad companion pairs among them. Each pair appears once.
export function companionHints(placedPlants) {
  const seen = new Set();
  const hints = [];

  function add(type, a, b) {
    const key = [type, ...[a.id, b.id].sort()].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    hints.push({ type, a: a.name, b: b.name });
  }

  placedPlants.forEach((plant) => {
    (plant.companionAvoid || []).forEach((badId) => {
      const other = placedPlants.find((x) => x.id === badId);
      if (other) add('avoid', plant, other);
    });
    (plant.companionGoodWith || []).forEach((goodId) => {
      const other = placedPlants.find((x) => x.id === goodId);
      if (other) add('good', plant, other);
    });
  });

  return hints;
}
