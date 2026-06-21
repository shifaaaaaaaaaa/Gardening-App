// Feature 38 — variety recommender.
//
// Ranks a plant's varieties for the gardener's actual conditions. The signal we
// have on every variety is daysToMaturity (objective) plus disease-resistance
// codes (merged server-side from variety-resistance.json). The garden gives us
// the frost-free window. From those we score:
//   - fit: does the variety mature with a safe buffer before fall frost?
//   - speed: faster-maturing scores higher (more margin, earlier harvest)
//   - resilience: bred-in disease resistance is a bonus
// Heirlooms (no resistance codes) aren't penalised on flavour — the note just
// makes the trade-off explicit, since this app's audience leans heirloom.

const HARVEST_BUFFER_DAYS = 14; // want maturity at least this far before frost

export function scoreVariety(variety, frostFreeDays) {
  const dtm = variety.daysToMaturity;
  const codes = variety.diseaseResistance || [];
  let fit = 'unknown';
  let margin = null;
  if (dtm && frostFreeDays) {
    margin = frostFreeDays - dtm;
    if (margin >= HARVEST_BUFFER_DAYS) fit = 'good';
    else if (margin >= 0) fit = 'tight';
    else fit = 'too-long';
  }
  // Numeric rank: fit dominates, then speed, then resistance count.
  const fitWeight = { good: 100, tight: 60, 'too-long': 0, unknown: 50 }[fit];
  const speed = dtm ? Math.max(0, 120 - dtm) : 0; // faster = higher, capped
  const score = fitWeight + speed * 0.4 + codes.length * 5;
  return { fit, margin, score, codes };
}

export function recommendVarieties(plant, frostFreeDays) {
  if (!plant || !plant.varieties) return [];
  return plant.varieties
    .map((v) => ({ ...v, ...scoreVariety(v, frostFreeDays) }))
    .sort((a, b) => b.score - a.score);
}

export const FIT_LABEL = {
  good: 'Fits your season',
  tight: 'Cuts it close',
  'too-long': 'Too long for your season',
  unknown: 'Maturity not listed',
};
