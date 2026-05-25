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
