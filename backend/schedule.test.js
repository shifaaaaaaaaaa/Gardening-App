// Automated tests for the scheduling engine (session 3.8).
// Run with `npm test`. Each `it(...)` is one check; `expect(...)`
// states what the answer must be. If the engine ever changes and a
// date comes out wrong, the matching test fails loudly.

const {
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
  defaultMethod,
  buildSchedule,
} = require('./schedule');

// ----- Shared test fixtures -----
const season = { year: 2026, lastSpringFrost: '04-15', firstFallFrost: '10-22' };
const lastFrost = parseFrostDate('04-15', 2026);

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

describe('date helpers', () => {
  it('addDays moves a date forward', () => {
    expect(formatDate(addDays(new Date(2026, 3, 15), 7))).toBe('April 22, 2026');
  });
  it('addDays moves backward with a negative number', () => {
    expect(formatDate(addDays(new Date(2026, 3, 15), -42))).toBe('March 4, 2026');
  });
  it('addDays does not mutate the original date', () => {
    const d = new Date(2026, 3, 15);
    addDays(d, 100);
    expect(formatDate(d)).toBe('April 15, 2026');
  });
  it('addWeeks works in groups of 7 days', () => {
    expect(formatDate(addWeeks(new Date(2026, 3, 15), -6))).toBe('March 4, 2026');
  });
});

describe('parsing dates', () => {
  it('parseFrostDate builds a date from MM-DD and a year', () => {
    expect(formatDate(parseFrostDate('04-15', 2026))).toBe('April 15, 2026');
  });
  it('parseFrostDate returns null for missing input', () => {
    expect(parseFrostDate(null, 2026)).toBe(null);
  });
  it('parseDate reads YYYY-MM-DD without a timezone shift', () => {
    expect(formatDate(parseDate('2026-04-30'))).toBe('April 30, 2026');
  });
});

describe('core date functions', () => {
  it('sows tomato indoors 6 weeks before frost', () => {
    expect(formatDate(sowIndoorsDate(tomato, lastFrost))).toBe('March 4, 2026');
  });
  it('transplants tomato 1 week after frost', () => {
    expect(formatDate(transplantDate(tomato, lastFrost))).toBe('April 22, 2026');
  });
  it('direct-sows radish 3 weeks before frost', () => {
    expect(formatDate(directSowDate(radish, lastFrost))).toBe('March 25, 2026');
  });
  it('returns null when a step does not apply to the plant', () => {
    expect(directSowDate(tomato, lastFrost)).toBe(null);
  });
});

describe('harvest window', () => {
  it('uses the plant min/max range', () => {
    const h = harvestWindow(tomato, parseDate('2026-04-22'));
    expect(formatDate(h.from)).toBe('July 1, 2026');
    expect(formatDate(h.to)).toBe('July 21, 2026');
  });
  it('uses a variety days-to-maturity when one is given', () => {
    const h = harvestWindow(tomato, parseDate('2026-04-22'), 57);
    expect(formatDate(h.from)).toBe('June 18, 2026');
    expect(formatDate(h.to)).toBe('June 18, 2026');
  });
});

describe('fall-frost check', () => {
  const fallFrost = parseFrostDate('10-22', 2026);
  it('a summer harvest is in-season', () => {
    const h = { from: new Date(2026, 6, 1), to: new Date(2026, 6, 21) };
    expect(fallFrostCheck(h, fallFrost)).toBe('in-season');
  });
  it('a harvest straddling frost is tail-at-risk', () => {
    const h = { from: new Date(2026, 9, 19), to: new Date(2026, 9, 29) };
    expect(fallFrostCheck(h, fallFrost)).toBe('tail-at-risk');
  });
  it('a harvest entirely after frost is too-late', () => {
    const h = { from: new Date(2026, 9, 31), to: new Date(2026, 10, 10) };
    expect(fallFrostCheck(h, fallFrost)).toBe('too-late');
  });
});

describe('default method', () => {
  it('reads indoors / direct straight off the plant', () => {
    expect(defaultMethod(tomato)).toBe('indoors');
    expect(defaultMethod(radish)).toBe('direct');
  });
  it('prefers direct for an "either" plant that can be direct-sown', () => {
    expect(defaultMethod({ startMethod: 'either', directSowWeeksFromLastFrost: 1 })).toBe('direct');
  });
  it('falls back to indoors for an "either" plant that cannot', () => {
    expect(defaultMethod({ startMethod: 'either', directSowWeeksFromLastFrost: null })).toBe('indoors');
  });
});

describe('buildSchedule branching', () => {
  it('the indoors path is sow, harden, transplant, harvest', () => {
    const s = buildSchedule(tomato, season, { today: '2026-02-01' });
    expect(s.events.map((e) => e.key)).toEqual([
      'sow-indoors',
      'harden-off',
      'transplant',
      'harvest',
    ]);
  });
  it('the seedling path drops the indoor sowing', () => {
    const s = buildSchedule(tomato, season, { method: 'seedling', today: '2026-02-01' });
    expect(s.events.map((e) => e.key)).toEqual(['harden-off', 'transplant', 'harvest']);
  });
  it('the direct path is just sow and harvest', () => {
    const s = buildSchedule(radish, season, { today: '2026-02-01' });
    expect(s.events.map((e) => e.key)).toEqual(['direct-sow', 'harvest']);
  });
});

describe('buildSchedule overrides', () => {
  it('pins an overridden date and flows the harvest from it', () => {
    const s = buildSchedule(tomato, season, {
      overrides: { transplant: '2026-04-30' },
      today: '2026-02-01',
    });
    const transplant = s.events.find((e) => e.key === 'transplant');
    const harvest = s.events.find((e) => e.key === 'harvest');
    expect(formatDate(transplant.date)).toBe('April 30, 2026');
    expect(transplant.overridden).toBe(true);
    expect(formatDate(harvest.date)).toBe('July 9, 2026');
  });
});

describe('buildSchedule variety-aware maturity', () => {
  it('uses the chosen variety days-to-maturity', () => {
    const s = buildSchedule(tomato, season, {
      variety: { name: 'Sungold', daysToMaturity: 57 },
      today: '2026-02-01',
    });
    const harvest = s.events.find((e) => e.key === 'harvest');
    expect(s.variety).toBe('Sungold');
    expect(formatDate(harvest.date)).toBe('June 18, 2026');
  });
});

describe('buildSchedule rescue advice', () => {
  it('gives no advice when the schedule is still ahead', () => {
    const s = buildSchedule(tomato, season, { today: '2026-02-01' });
    expect(s.advice).toBe(null);
  });
  it('suggests buying a transplant when indoor sowing is already past', () => {
    const s = buildSchedule(tomato, season, { today: '2026-04-01' });
    expect(s.advice.severity).toBe('rescue');
  });
});
