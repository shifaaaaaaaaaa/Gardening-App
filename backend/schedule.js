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

// Make these functions available to other files (server.js, tests).
module.exports = {
  addDays,
  addWeeks,
  parseFrostDate,
  formatDate,
  sowIndoorsDate,
  transplantDate,
  directSowDate,
};

// ----- Demo -----
// This block runs ONLY when you run this file directly with
// `node schedule.js`. When another file `require`s it, this is
// skipped. It lets us eyeball the numbers against SCHEDULING_ENGINE.md.
if (require.main === module) {
  const lastFrost = parseFrostDate('04-15', 2026); // Toronto, zone 6b
  console.log('Season: last spring frost is', formatDate(lastFrost));
  console.log('');

  const tomato = {
    name: 'Tomato',
    startIndoorsWeeksBeforeLastFrost: 6,
    transplantWeeksFromLastFrost: 1,
    directSowWeeksFromLastFrost: null,
  };
  console.log('Tomato (started indoors):');
  console.log('  Sow indoors:', formatDate(sowIndoorsDate(tomato, lastFrost)));
  console.log('  Transplant: ', formatDate(transplantDate(tomato, lastFrost)));
  console.log('');

  const radish = {
    name: 'Radish',
    startIndoorsWeeksBeforeLastFrost: null,
    transplantWeeksFromLastFrost: null,
    directSowWeeksFromLastFrost: -3,
  };
  console.log('Radish (direct-sown):');
  console.log('  Direct sow: ', formatDate(directSowDate(radish, lastFrost)));
}
