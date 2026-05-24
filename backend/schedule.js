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
//   Session 3.6 — variety-aware days-to-maturity
//   Session 3.7 — "too late" / rescue advice
// ============================================================

// ----- Date arithmetic helpers -----

// Return a NEW date that is `days` away. Negative moves earlier.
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

// A season stores frost dates as "MM-DD" text plus a separate year.
function parseFrostDate(monthDay, year) {
  if (!monthDay) return null;
  const [month, day] = monthDay.split('-').map(Number);
  // JavaScript months are 0-based: January is 0, so we subtract 1.
  return new Date(year, month - 1, day);
}

// Parse a full "YYYY-MM-DD" date (used for overrides and "today").
// We split it ourselves because `new Date("2026-04-30")` is read as
// UTC and can land on the wrong day in a local time zone.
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
// Days-to-maturity is counted from `growthStart` (the transplant date
// for an indoor-started plant, or the direct-sow date).
// If `varietyDays` is given (session 3.6), that single figure is used
// instead of the plant's min/max range.
function harvestWindow(plant, growthStart, varietyDays) {
  if (growthStart == null) return null;
  if (varietyDays != null) {
    const day = addDays(growthStart, varietyDays);
    return { from: day, to: day };
  }
  if (plant.daysToMaturityMin == null) return null;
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
function defaultMethod(plant) {
  if (plant.startMethod === 'direct') return 'direct';
  if (plant.startMethod === 'indoors') return 'indoors';
  // 'either' — prefer direct sowing when the plant supports it.
  return plant.directSowWeeksFromLastFrost != null ? 'direct' : 'indoors';
}

// ----- Rescue advice (session 3.7) -----
// Looks at a finished schedule and, if something is off, returns a
// concrete suggestion: { severity, message }. Returns null if all is
// well. `today` lets us judge what has already passed.
function rescueAdvice(plant, schedule, today) {
  // It is too late to start indoors, but transplanting is still ahead:
  // the gardener can buy a transplant and stay on schedule.
  if (schedule.method === 'indoors') {
    const sow = schedule.events.find((e) => e.key === 'sow-indoors');
    const transplant = schedule.events.find((e) => e.key === 'transplant');
    if (sow && transplant && sow.date < today && transplant.date >= today) {
      return {
        severity: 'rescue',
        message:
          `Too late to start ${plant.name} from seed indoors (that was ` +
          `${formatDate(sow.date)}). Buy a transplant instead — you can still ` +
          `plant it out around ${formatDate(transplant.date)}.`,
      };
    }
  }

  // The harvest cannot finish before the first fall frost.
  if (schedule.fallFrostStatus === 'too-late') {
    return {
      severity: 'too-late',
      message:
        `${plant.name} cannot mature before the first fall frost from this ` +
        `start date. Try a faster-maturing variety, or grow it next season.`,
    };
  }
  if (schedule.fallFrostStatus === 'tail-at-risk') {
    return {
      severity: 'caution',
      message:
        `The late end of ${plant.name}'s harvest may run into fall frost. ` +
        `A faster variety — or starting a little earlier — would be safer.`,
    };
  }

  // The first action is already in the past (and not the rescue case above).
  const first = schedule.events[0];
  if (first && first.date < today) {
    return {
      severity: 'caution',
      message:
        `${plant.name}'s ideal start date (${formatDate(first.date)}) has ` +
        `passed. You can still proceed, just a little behind schedule.`,
    };
  }

  return null;
}

// ----- buildSchedule: branching + overrides + variety + advice -----
//   choices.method    — 'indoors' | 'seedling' | 'direct' (optional)
//   choices.overrides — { <eventKey>: "YYYY-MM-DD" } hand-set dates
//   choices.variety   — { name, daysToMaturity } (optional)
//   choices.today     — "YYYY-MM-DD" or Date, for the rescue check
function buildSchedule(plant, season, choices = {}) {
  const lastFrost = parseFrostDate(season.lastSpringFrost, season.year);
  const fallFrost = parseFrostDate(season.firstFallFrost, season.year);
  const method = choices.method || defaultMethod(plant);
  const overrides = choices.overrides || {};
  const variety = choices.variety || null;

  // Use the gardener's override for this step if one exists.
  function resolve(key, computed) {
    if (overrides[key]) {
      return { date: parseDate(overrides[key]), overridden: true };
    }
    return { date: computed, overridden: false };
  }

  const events = [];
  let growthStart = null;

  if (method === 'indoors') {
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
    const transplant = resolve('transplant', transplantDate(plant, lastFrost));
    if (transplant.date) {
      const hardenStart = addDays(transplant.date, -hardeningDays(plant));
      events.push({ key: 'harden-off', label: 'Harden off the seedling', date: hardenStart, endDate: transplant.date, overridden: false });
      events.push({ key: 'transplant', label: 'Transplant outside', date: transplant.date, overridden: transplant.overridden });
    }
    growthStart = transplant.date;
  } else {
    const sow = resolve('direct-sow', directSowDate(plant, lastFrost));
    if (sow.date) {
      events.push({ key: 'direct-sow', label: 'Sow seeds outdoors', date: sow.date, overridden: sow.overridden });
    }
    growthStart = sow.date;
  }

  // Session 3.6: if a variety was chosen, use its days-to-maturity.
  const varietyDays = variety ? variety.daysToMaturity : null;
  const harvest = harvestWindow(plant, growthStart, varietyDays);
  if (harvest) {
    events.push({ key: 'harvest', label: 'Harvest', date: harvest.from, endDate: harvest.to, overridden: false });
  }

  const result = {
    plant: plant.name,
    variety: variety ? variety.name : null,
    method,
    events,
    harvest,
    fallFrostStatus: fallFrostCheck(harvest, fallFrost),
  };

  // Session 3.7: attach rescue advice based on what has already passed.
  const today = choices.today ? parseDate(choices.today) : new Date();
  result.advice = rescueAdvice(plant, result, today);
  return result;
}

// ----- buildSuccession (session 4.3) -----
// A succession crop is re-sown in batches through the season. This
// returns an ARRAY of schedules — one per batch — each sown
// `successionIntervalDays` after the last, stopping once a new batch
// could no longer mature before the first fall frost.
// Non-succession plants simply return a one-element array.
function buildSuccession(plant, season, choices = {}) {
  const main = buildSchedule(plant, season, choices);
  const batches = [main];

  // Extra batches only apply to direct-sown succession crops.
  if (!plant.succession || !plant.successionIntervalDays) return batches;
  if (main.method !== 'direct') return batches;

  const firstSow = main.events.find((e) => e.key === 'direct-sow');
  if (!firstSow) return batches;

  for (let n = 1; n < 30; n++) {
    const nextSow = addDays(firstSow.date, n * plant.successionIntervalDays);
    const batch = buildSchedule(plant, season, {
      ...choices,
      overrides: { ...(choices.overrides || {}), 'direct-sow': nextSow },
    });
    // Stop once a batch can no longer finish before fall frost.
    if (batch.fallFrostStatus === 'too-late') break;
    batches.push(batch);
  }
  return batches;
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
  rescueAdvice,
  buildSchedule,
  buildSuccession,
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
    directSowWeeksFromLastFrost: -3,
    daysToMaturityMin: 25,
    daysToMaturityMax: 30,
  };

  function printSchedule(s) {
    const v = s.variety ? ` (variety: ${s.variety})` : '';
    console.log(`${s.plant}${v} — grown via "${s.method}":`);
    s.events.forEach((e) => {
      const when = e.endDate
        ? `${formatDate(e.date)} – ${formatDate(e.endDate)}`
        : formatDate(e.date);
      const tag = e.overridden ? '  (adjusted by gardener)' : '';
      console.log(`  ${e.label}: ${when}${tag}`);
    });
    console.log(`  Fall-frost check: ${s.fallFrostStatus}`);
    if (s.advice) console.log(`  Advice [${s.advice.severity}]: ${s.advice.message}`);
    console.log('');
  }

  console.log('Season: Toronto 2026 (zone 6b), frost April 15 – October 22');
  console.log('');

  // The engine's own schedule (pretend it is early February).
  printSchedule(buildSchedule(tomato, season, { today: '2026-02-01' }));

  // Session 3.6 — a fast cherry variety matures sooner than the range.
  printSchedule(
    buildSchedule(tomato, season, {
      today: '2026-02-01',
      variety: { name: 'Sungold (cherry)', daysToMaturity: 57 },
    })
  );

  // Session 3.7 — it is now April 1: too late to sow tomato indoors.
  printSchedule(buildSchedule(tomato, season, { today: '2026-04-01' }));

  // Radish, direct-sown.
  printSchedule(buildSchedule(radish, season, { today: '2026-02-01' }));
}
