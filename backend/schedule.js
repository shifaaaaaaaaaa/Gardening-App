// ============================================================
// The Scheduling Engine
// ------------------------------------------------------------
// Turns a plant + a season's frost dates into actual dates.
// See SCHEDULING_ENGINE.md for the full design.
//
//   Session 3.2 — date arithmetic + core date functions
//   Session 3.3 — harvest window + fall-frost check
//   Session 3.4 — buildSchedule: the seed-vs-seedling branching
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
// Each takes a plant and the season's last spring frost date, and
// returns a single date — or null if that step doesn't apply.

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
// passes whichever applies as `growthStart`.
// Returns { from, to } — the earliest and latest expected harvest.
function harvestWindow(plant, growthStart) {
  if (growthStart == null || plant.daysToMaturityMin == null) return null;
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
//   'in-season'    — the whole harvest finishes before frost      ✅
//   'tail-at-risk' — harvest starts in time, but the tail does not ⚠️
//   'too-late'     — it cannot mature before frost at all          ❌
function fallFrostCheck(harvest, firstFallFrost) {
  if (!harvest || !firstFallFrost) return null;
  if (harvest.to <= firstFallFrost) return 'in-season';
  if (harvest.from <= firstFallFrost) return 'tail-at-risk';
  return 'too-late';
}

// ----- Hardening off -----
// How many days of hardening a plant needs, based on how tender it
// is. Tender plants need the full ~10 days; hardier plants acclimate
// faster, so ~7 is enough.
function hardeningDays(plant) {
  return plant.frostTolerance === 'tender' ? 10 : 7;
}

// ----- The default method -----
// Which calendar a plant uses if the gardener hasn't chosen one.
//   'indoors'  — start from seed indoors
//   'direct'   — sow straight into the ground
//   'seedling' — buy a transplant
function defaultMethod(plant) {
  if (plant.startMethod === 'direct') return 'direct';
  if (plant.startMethod === 'indoors') return 'indoors';
  // 'either' — prefer direct sowing when the plant supports it.
  return plant.directSowWeeksFromLastFrost != null ? 'direct' : 'indoors';
}

// ----- buildSchedule: the branching -----
// The heart of session 3.4. Takes a plant, a season, and the
// gardener's choices, and returns one complete, ordered schedule.
// `choices.method` is 'indoors', 'seedling', or 'direct'; if omitted,
// the plant's natural method is used.
function buildSchedule(plant, season, choices = {}) {
  const lastFrost = parseFrostDate(season.lastSpringFrost, season.year);
  const fallFrost = parseFrostDate(season.firstFallFrost, season.year);
  const method = choices.method || defaultMethod(plant);

  const events = [];
  let growthStart = null;

  if (method === 'indoors') {
    // Path A — started indoors from seed.
    const sow = sowIndoorsDate(plant, lastFrost);
    const transplant = transplantDate(plant, lastFrost);
    if (sow) events.push({ label: 'Sow seeds indoors', date: sow });
    if (transplant) {
      const hardenStart = addDays(transplant, -hardeningDays(plant));
      events.push({ label: 'Harden off', date: hardenStart, endDate: transplant });
      events.push({ label: 'Transplant outside', date: transplant });
    }
    growthStart = transplant;
  } else if (method === 'seedling') {
    // Path C — bought as a seedling: no indoor sowing, but still harden.
    const transplant = transplantDate(plant, lastFrost);
    if (transplant) {
      const hardenStart = addDays(transplant, -hardeningDays(plant));
      events.push({ label: 'Harden off the seedling', date: hardenStart, endDate: transplant });
      events.push({ label: 'Transplant outside', date: transplant });
    }
    growthStart = transplant;
  } else {
    // Path B — direct-sown from seed: no transplant, no hardening.
    const sow = directSowDate(plant, lastFrost);
    if (sow) events.push({ label: 'Sow seeds outdoors', date: sow });
    growthStart = sow;
  }

  const harvest = harvestWindow(plant, growthStart);
  if (harvest) {
    events.push({ label: 'Harvest', date: harvest.from, endDate: harvest.to });
  }

  return {
    plant: plant.name,
    method,
    events,
    harvest,
    fallFrostStatus: fallFrostCheck(harvest, fallFrost),
  };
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
  hardeningDays,
  defaultMethod,
  buildSchedule,
};

// ----- Demo -----
// Runs ONLY when you run this file directly with `node schedule.js`.
if (require.main === module) {
  const season = { year: 2026, lastSpringFrost: '04-15', firstFallFrost: '10-22' };

  const tomato = {
    name: 'Tomato',
    startMethod: 'indoors',
    frostTolerance: 'tender',
    startIndoorsWeeksBeforeLastFrost: 6,
    transplantWeeksFromLastFrost: 1,
    directSowWeeksFromLastFrost: null,
    daysToMaturityMin: 70,
    daysToMaturityMax: 90,
  };

  const radish = {
    name: 'Radish',
    startMethod: 'direct',
    frostTolerance: 'hardy',
    startIndoorsWeeksBeforeLastFrost: null,
    transplantWeeksFromLastFrost: null,
    directSowWeeksFromLastFrost: -3,
    daysToMaturityMin: 25,
    daysToMaturityMax: 30,
  };

  function printSchedule(s) {
    console.log(`${s.plant} — grown via "${s.method}":`);
    s.events.forEach((e) => {
      const when = e.endDate
        ? `${formatDate(e.date)} – ${formatDate(e.endDate)}`
        : formatDate(e.date);
      console.log(`  ${e.label}: ${when}`);
    });
    console.log(`  Fall-frost check: ${s.fallFrostStatus}`);
    console.log('');
  }

  console.log('Season: Toronto 2026 (zone 6b), frost April 15 – October 22');
  console.log('');
  // Default method (tomato is naturally "indoors").
  printSchedule(buildSchedule(tomato, season));
  // Same plant, but the gardener buys a seedling instead.
  printSchedule(buildSchedule(tomato, season, { method: 'seedling' }));
  // Radish is direct-sown.
  printSchedule(buildSchedule(radish, season));
}
