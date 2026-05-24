// ============================================================
// The Scheduling Engine
// ------------------------------------------------------------
// Turns a plant + a season's frost dates into actual dates.
// See SCHEDULING_ENGINE.md for the full design.
//
// Session 3.2 builds the foundation: date arithmetic and the
// three core date functions (sow indoors, transplant, direct sow).
// Later sessions add harvest windows, the fall-frost check, etc.
// ============================================================

// ----- Date arithmetic helpers -----
// Every date the engine produces is "the last frost, plus or minus
// some days". These two helpers are the entire toolkit for that.

// Return a NEW date that is `days` away from the given date.
// A negative number moves earlier; a positive number moves later.
function addDays(date, days) {
  const result = new Date(date); // copy, so we never change the original
  result.setDate(result.getDate() + days);
  return result;
}

// Return a NEW date that is `weeks` away. Just days, in groups of 7.
function addWeeks(date, weeks) {
  return addDays(date, weeks * 7);
}

// ----- Reading a frost date -----
// A season stores its frost dates as "MM-DD" text (e.g. "04-15")
// plus a separate year. This turns those two into a real Date.
function parseFrostDate(monthDay, year) {
  if (!monthDay) return null;
  const [month, day] = monthDay.split('-').map(Number);
  // JavaScript months are 0-based: January is 0, so we subtract 1.
  return new Date(year, month - 1, day);
}

// Format a date as readable text, e.g. "March 4, 2026".
function formatDate(date) {
  if (!date) return null;
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

// ----- The three core date functions -----
// Each one takes a plant and the season's last spring frost date,
// and returns a single date — or null if that step doesn't apply
// to this plant.

// When to sow this plant's seeds INDOORS (before the last frost).
function sowIndoorsDate(plant, lastFrost) {
  if (plant.startIndoorsWeeksBeforeLastFrost == null) return null;
  return addWeeks(lastFrost, -plant.startIndoorsWeeksBeforeLastFrost);
}

// When to TRANSPLANT the seedling outside.
function transplantDate(plant, lastFrost) {
  if (plant.transplantWeeksFromLastFrost == null) return null;
  return addWeeks(lastFrost, plant.transplantWeeksFromLastFrost);
}

// When to SOW this plant's seeds DIRECTLY into the ground.
function directSowDate(plant, lastFrost) {
  if (plant.directSowWeeksFromLastFrost == null) return null;
  return addWeeks(lastFrost, plant.directSowWeeksFromLastFrost);
}

// ----- Harvest window -----
// Days-to-maturity is counted from when the plant starts actively
// growing in the garden: the transplant date for an indoor-started
// plant, or the direct-sow date for a direct-sown one. The caller
// passes in whichever applies as `growthStart`.
// Returns { from, to } — the earliest and latest expected harvest.
function harvestWindow(plant, growthStart) {
  if (growthStart == null || plant.daysToMaturityMin == null) return null;
  // If only one maturity figure exists, use it for both ends.
  const minDays = plant.daysToMaturityMin;
  const maxDays =
    plant.daysToMaturityMax != null ? plant.daysToMaturityMax : minDays;
  return {
    from: addDays(growthStart, minDays),
    to: addDays(growthStart, maxDays),
  };
}

// ----- Fall-frost deadline check -----
// Compares a harvest window against the season's first fall frost.
// Returns one of three statuses:
//   'in-season'    — the whole harvest finishes before frost      ✅
//   'tail-at-risk' — harvest starts in time, but the tail does not ⚠️
//   'too-late'     — it cannot mature before frost at all          ❌
function fallFrostCheck(harvest, firstFallFrost) {
  if (!harvest || !firstFallFrost) return null;
  if (harvest.to <= firstFallFrost) return 'in-season';
  if (harvest.from <= firstFallFrost) return 'tail-at-risk';
  return 'too-late';
}

// Make these functions available to other files (server.js, tests).
module.exports = {
  addDays,
  addWeeks,
  parseFrostDate,
  formatDate,
  sowIndoorsDate,
  transplantDate,
  directSowDate,
  harvestWindow,
  fallFrostCheck,
};

// ----- Demo -----
// This block runs ONLY when you run this file directly with
// `node schedule.js`. When another file `require`s it, this is
// skipped. It lets us eyeball the numbers against SCHEDULING_ENGINE.md.
if (require.main === module) {
  const lastFrost = parseFrostDate('04-15', 2026); // Toronto, zone 6b
  const fallFrost = parseFrostDate('10-22', 2026);
  console.log(
    'Season: last spring frost', formatDate(lastFrost) +
    ', first fall frost', formatDate(fallFrost)
  );
  console.log('');

  const tomato = {
    name: 'Tomato',
    startIndoorsWeeksBeforeLastFrost: 6,
    transplantWeeksFromLastFrost: 1,
    directSowWeeksFromLastFrost: null,
    daysToMaturityMin: 70,
    daysToMaturityMax: 90,
  };
  const tomatoTransplant = transplantDate(tomato, lastFrost);
  const tomatoHarvest = harvestWindow(tomato, tomatoTransplant);
  console.log('Tomato (started indoors):');
  console.log('  Sow indoors:', formatDate(sowIndoorsDate(tomato, lastFrost)));
  console.log('  Transplant: ', formatDate(tomatoTransplant));
  console.log('  Harvest:    ', formatDate(tomatoHarvest.from), '-', formatDate(tomatoHarvest.to));
  console.log('  Fall-frost: ', fallFrostCheck(tomatoHarvest, fallFrost));
  console.log('');

  const radish = {
    name: 'Radish',
    startIndoorsWeeksBeforeLastFrost: null,
    transplantWeeksFromLastFrost: null,
    directSowWeeksFromLastFrost: -3,
    daysToMaturityMin: 25,
    daysToMaturityMax: 30,
  };
  const radishSow = directSowDate(radish, lastFrost);
  const radishHarvest = harvestWindow(radish, radishSow);
  console.log('Radish (direct-sown):');
  console.log('  Direct sow: ', formatDate(radishSow));
  console.log('  Harvest:    ', formatDate(radishHarvest.from), '-', formatDate(radishHarvest.to));
  console.log('  Fall-frost: ', fallFrostCheck(radishHarvest, fallFrost));
  console.log('');

  // Two deliberately late sowings, to show the check catching them.
  const lateCrop = { daysToMaturityMin: 60, daysToMaturityMax: 70 };

  const augustSow = parseFrostDate('08-20', 2026);
  const augustHarvest = harvestWindow(lateCrop, augustSow);
  console.log('A 60-70 day crop sown August 20:');
  console.log('  Harvest:    ', formatDate(augustHarvest.from), '-', formatDate(augustHarvest.to));
  console.log('  Fall-frost: ', fallFrostCheck(augustHarvest, fallFrost));
  console.log('');

  const septemberSow = parseFrostDate('09-01', 2026);
  const septemberHarvest = harvestWindow(lateCrop, septemberSow);
  console.log('A 60-70 day crop sown September 1:');
  console.log('  Harvest:    ', formatDate(septemberHarvest.from), '-', formatDate(septemberHarvest.to));
  console.log('  Fall-frost: ', fallFrostCheck(septemberHarvest, fallFrost));
}
