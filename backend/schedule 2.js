// ============================================================
// The Scheduling Engine
// ------------------------------------------------------------
// Turns a plant + a season's frost dates into actual dates.
// See SCHEDULING_ENGINE.md for the full design.
//
//   Session 3.2 — date arithmetic + core date functions
//   Session 3.3 — harvest window + fall-frost check
//   Session 3.4 — buildSchedule: the seed-vs-seedling branching
//   Session 3.5 — manual date overrides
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

// ----- Reading dates from text -----

// A season stores its frost dates as "MM-DD" text (e.g. "04-15")
// plus a separate year. This turns those two into a real Date.
function parseFrostDate(monthDay, year) {
  if (!monthDay) return null;
  const [month, day] = monthDay.split('-').map(Number);
  // JavaScript months are 0-based: January is 0, so we subtract 1.
  return new Date(year, month - 1, day);
}

// Parse a full "YYYY-MM-DD" date (used for the gardener's overrides).
// We split it ourselves rather than `new Date(string)` because the
// built-in parser reads "2026-04-30" as UTC, which can land on the
// wrong day once it's shown in a local time zone.
function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const [year, month, day] = value.split('-').map(Number);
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
// Tender plants need the full ~10 days; hardier plants ~7.
function hardeningDays(plant) {
  return plant.frostTolerance === 'tender' ? 10 : 7;
}

// ----- The default method -----
//   'indoors'  — start from seed indoors
//   'direct'   — sow straight into the ground
//   'seedling' — buy a transplant
function defaultMethod(plant) {
  if (plant.startMethod === 'direct') return 'direct';
  if (plant.startMethod === 'indoors') return 'indoors';
  // 'either' — prefer direct sowing when the plant supports it.
  return plant.directSowWeeksFromLastFrost != null ? 'direct' : 'indoors';
}

// ----- buildSchedule: branching + overrides -----
// Takes a plant, a season, and the gardener's choices, and returns
// one complete, ordered schedule.
//   choices.method    — 'indoors' | 'seedling' | 'direct' (optional)
//   choices.overrides — { <eventKey>: "YYYY-MM-DD" } hand-set dates
//
// An override replaces the engine's computed date for that step.
// Crucially, dependent dates still flow FROM the override: if the
// gardener moves the transplant date, the harvest moves with it.
// Only the overridden date itself is pinned.
function buildSchedule(plant, season, choices = {}) {
  const lastFrost = parseFrostDate(season.lastSpringFrost, season.year);
  const fallFrost = parseFrostDate(season.firstFallFrost, season.year);
  const method = choices.method || defaultMethod(plant);
  const overrides = choices.overrides || {};

  // Use the gardener's override for this step if one exists,
  // otherwise the engine's computed date.
  function resolve(key, computed) {
    if (overrides[key]) {
      return { date: parseDate(overrides[key]), overridden: true };
    }
    return { date: computed, overridden: false };
  }

  const events = [];
  let growthStart = null;

  if (method === 'indoors') {
    // Path A — started indoors from seed.
    const sow = resolve('sow-indoors', sowIndoorsDate(plant, lastFrost));
    const transplant = resolve('transplant', transplantDate(plant, lastFrost));
    if (sow.date) {
      events.push({ key: 'sow-indoors', label: 'Sow seeds indoors', date: sow.date, overridden: sow.overridden });
    }
    if (transplant.date) {
      const hardenStart = addDays(transplant.date, -hardeningDays(plant));
      events.push({ key: 'harden-off', label: 'Harden off', date: hardenStart, endDate: transplant.date, overridden: false });
      events.push({ key: 'transplant', label: 'Transplant outside', date: transplant.date, overridden: transplant.overridden });
    }
    growthStart = transplant.date;
  } else if (method === 'seedling') {
    // Path C — bought as a seedling: no indoor sowing, but still harden.
    const transplant = resolve('transplant', transplantDate(plant, lastFrost));
    if (transplant.date) {
      const hardenStart = addDays(transplant.date, -hardeningDays(plant));
      events.push({ key: 'harden-off', label: 'Harden off the seedling', date: hardenStart, endDate: transplant.date, overridden: false });
      events.push({ key: 'transplant', label: 'Transplant outside', date: transplant.date, overridden: transplant.overridden });
    }
    growthStart = transplant.date;
  } else {
    // Path B — direct-sown from seed: no transplant, no hardening.
    const sow = resolve('direct-sow', directSowDate(plant, lastFrost));
    if (sow.date) {
      events.push({ key: 'direct-sow', label: 'Sow seeds outdoors', date: sow.date, overridden: sow.overridden });
    }
    growthStart = sow.date;
  }

  const harvest = harvestWindow(plant, growthStart);
  if (harvest) {
    events.push({ key: 'harvest', label: 'Harvest', date: harvest.from, endDate: harvest.to, overridden: false });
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
  parseDate,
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
      const tag = e.overridden ? '  (adjusted by gardener)' : '';
      console.log(`  ${e.label}: ${when}${tag}`);
    });
    console.log(`  Fall-frost check: ${s.fallFrostStatus}`);
    console.log('');
  }

  console.log('Season: Toronto 2026 (zone 6b), frost April 15 – October 22');
  console.log('');

  // The engine's own schedule.
  printSchedule(buildSchedule(tomato, season));

  // The gardener transplanted late — override that one date.
  // Watch the harvest move with it; only the transplant is pinned.
  printSchedule(
    buildSchedule(tomato, season, { overrides: { transplant: '2026-04-30' } })
  );

  // Radish, direct-sown, no overrides.
  printSchedule(buildSchedule(radish, season));
}
