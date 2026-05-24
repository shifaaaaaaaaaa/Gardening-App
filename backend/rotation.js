// ============================================================
// The Crop-Rotation Check (session 3.11)
// ------------------------------------------------------------
// Warns when a plant's botanical FAMILY would return to a spot it
// grew in too recently. Plants in the same family share pests and
// diseases and draw the same nutrients, so a family should rest a
// few years before coming back to the same soil.
//
// This is the LOGIC. Session 5.9 surfaces it in the bed designer,
// once beds exist.
// ============================================================

// How many years a family should rest before returning to a spot.
// The classic gardening guidance is a 3-to-4-year rotation.
const ROTATION_YEARS = 3;

// Check one plant against the planting history of one spot.
//   plant       — has a `family` and a `name`
//   history     — what grew in this spot: [{ year, family }]
//   currentYear — the year being planned
// Returns a warning object, or null if the rotation is fine.
function rotationCheck(plant, history, currentYear) {
  // A plant with no recorded family can't be checked.
  if (!plant.family) return null;

  // Find times this family grew here within the rotation window.
  const tooRecent = history.filter(
    (entry) =>
      entry.family === plant.family &&
      currentYear - entry.year < ROTATION_YEARS &&
      entry.year < currentYear
  );
  if (tooRecent.length === 0) return null;

  const lastGrown = Math.max(...tooRecent.map((entry) => entry.year));
  const restUntil = lastGrown + ROTATION_YEARS;

  return {
    family: plant.family,
    lastGrown,
    restUntil,
    message:
      `${plant.name} is in the ${plant.family} family, which last grew in ` +
      `this spot in ${lastGrown}. Ideally rotate it elsewhere until ` +
      `${restUntil} — repeating a family in the same soil invites the ` +
      `pests and diseases that family is prone to.`,
  };
}

module.exports = { ROTATION_YEARS, rotationCheck };

// ----- Demo -----
// Runs ONLY when you run this file directly with `node rotation.js`.
if (require.main === module) {
  // This bed grew tomatoes (Solanaceae) the last two years.
  const bedHistory = [
    { year: 2024, family: 'Solanaceae' },
    { year: 2025, family: 'Solanaceae' },
  ];
  const planningYear = 2026;

  const candidates = [
    { name: 'Sweet pepper', family: 'Solanaceae' }, // same family — conflict
    { name: 'Tomato', family: 'Solanaceae' },        // same family — conflict
    { name: 'Bush beans', family: 'Fabaceae' },      // different — fine
    { name: 'Lettuce', family: 'Asteraceae' },       // different — fine
  ];

  console.log(`Bed history: Solanaceae in 2024 and 2025. Planning ${planningYear}.`);
  console.log('');
  candidates.forEach((plant) => {
    const warning = rotationCheck(plant, bedHistory, planningYear);
    if (warning) {
      console.log(`⚠️  ${plant.name}: ${warning.message}`);
    } else {
      console.log(`✅  ${plant.name} (${plant.family}): good to plant here.`);
    }
    console.log('');
  });
}
