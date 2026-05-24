# The Scheduling Engine — Design (Phase 3, planned on paper)

This document is the plan for the heart of the app: the part that turns a plant
and a season into actual dates. It is written **before any code**, on purpose.
The engine is just arithmetic on dates — but if the arithmetic is wrong, every
screen built on top of it is wrong. So we work it out here first.

Phase 3 then implements this document one piece at a time (sessions 3.2 onward).

---

## 1. What the engine does

**In:** one plant (from the catalog) + one season (frost dates).
**Out:** a small set of dated events for that plant — when to start it, when to
move it outside, and when to expect a harvest.

Everything the engine produces is a date or a date range. Nothing else.

The engine is a **pure function** — think `buildSchedule(plant, season,
choices)`. It is not tied to a screen or the database; it just takes a plant
record and a season and returns dates. That keeps the connection to the
catalog simple: every plant already carries its own timing fields
(`startMethod`, `startIndoorsWeeksBeforeLastFrost`, `daysToMaturityMin`, and so
on), so the engine reads those fields straight off whatever plant it is handed.
Session 3.12 wires this function into the backend; **Phase 4** is where the
gardener actually picks plants into a season and sees the resulting calendar on
screen.

---

## 2. The inputs

### From the plant (catalog fields)

| Field | Meaning |
|---|---|
| `startMethod` | `"indoors"`, `"direct"`, or `"either"` — how the plant is started |
| `startIndoorsWeeksBeforeLastFrost` | weeks *before* last frost to sow indoors |
| `transplantWeeksFromLastFrost` | weeks from last frost to move outside (can be negative = before frost) |
| `directSowWeeksFromLastFrost` | weeks from last frost to sow straight into the ground (can be negative) |
| `daysToMaturityMin` / `daysToMaturityMax` | range of days from the start of growth to harvest |
| `succession` | true if the plant can be re-sown through the season |
| `successionIntervalDays` | how many days between succession sowings |

### From the season

| Field | Meaning |
|---|---|
| `lastSpringFrost` | the date (this year) after which spring frost is unlikely |
| `firstFallFrost` | the date (this year) when fall frost becomes likely |

---

## 3. The core idea: everything anchors to the last spring frost

Almanac planting advice is almost always phrased as *"X weeks before/after your
last frost."* So the **last spring frost date is the anchor**. Every other date
is that anchor plus or minus a number of weeks.

One helper does all the heavy lifting:

```
addWeeks(anchorDate, weeks)  ->  a new date, weeks*7 days away
addDays(anchorDate, days)    ->  a new date, days away
```

A negative number moves earlier; a positive number moves later. That is the
entire toolkit.

---

## 4. The three calendars

Every plant follows one of three calendars through the season. The
`startMethod` field says which calendars are *allowed*; the gardener then picks
one (that choice is session 3.4):

| `startMethod` | Allowed calendars |
|---|---|
| `"indoors"` | A — start from seed indoors, or C — buy a seedling |
| `"direct"`  | B — sow straight into the ground |
| `"either"`  | any of A, B, or C |

### Path A — Started indoors from seed

```
sowIndoors     = lastSpringFrost - startIndoorsWeeksBeforeLastFrost weeks
transplant     = lastSpringFrost + transplantWeeksFromLastFrost weeks
hardenOffStart = transplant      - hardeningDays days
hardenOffEnd   = transplant
harvestFrom    = transplant      + daysToMaturityMin days
harvestTo      = transplant      + daysToMaturityMax days
```

Days-to-maturity is counted **from the transplant date**, not from the indoor
sowing. (The catalog notes say this explicitly, e.g. tomato: *"Maturity is
counted from transplant."*)

### Path B — Direct-sown from seed

```
directSow   = lastSpringFrost  +  directSowWeeksFromLastFrost weeks
harvestFrom = directSow        +  daysToMaturityMin days
harvestTo   = directSow        +  daysToMaturityMax days
```

There is no transplant and no hardening — the plant grows where it is sown,
already outdoors. This is the path for lettuce, radish, beans, carrots, peas,
and most quick crops, and it is the one that pairs with succession sowing
(section 6) for a continuous harvest.

### Path C — Bought as a seedling

A gardener who buys a transplant from a nursery skips the indoor sowing and the
weeks of indoor growing. But the seedling was still raised in a protected
greenhouse, so it **still needs hardening off** before going in the ground —
unless the nursery confirms it was already hardened.

```
transplant     = lastSpringFrost + transplantWeeksFromLastFrost weeks
hardenOffStart = transplant      - hardeningDays days
hardenOffEnd   = transplant
harvestFrom    = transplant      + daysToMaturityMin days
harvestTo      = transplant      + daysToMaturityMax days
```

A bought seedling's calendar has just two spring events — harden off, then
transplant — and no sow-indoors date. This path also drives the budget
(session 3.9): it uses the plant's `seedlingCost`, while Paths A and B use
`seedCost`.

### Hardening off (Paths A and C)

Any seedling moved from indoors or a greenhouse into the open garden must be
*hardened off*: set outside a little longer each day over a stretch of days
right before transplanting, so the sudden sun, wind, and cooler nights don't
shock it. The Old Farmer's Almanac recommends **7–10 days**, so the calendar
shows it as a window from `hardenOffStart` to `transplant`. `hardeningDays`
depends on how tender the plant is (its `frostTolerance`): tender plants such
as tomato and pepper need the full ~10 days; half-hardy and hardy plants
acclimate faster, so ~7 days is enough. Direct-sown plants (Path B) skip this
step — there is no seedling to harden.

---

## 5. The fall-frost deadline check

A spring date can be fine but the *harvest* can still fall after the first fall
frost — meaning the plant runs out of season. So the engine compares the harvest
to `firstFallFrost`:

- `harvestTo` is **before** `firstFallFrost` → ✅ comfortably in season.
- `harvestTo` is **after** `firstFallFrost` but `harvestFrom` is before it → ⚠️ the
  tail of the harvest is at risk; pick a faster variety or start earlier.
- `harvestFrom` is **after** `firstFallFrost` → ❌ it cannot mature in time this
  year from this start date.

That ❌ case is what session 3.7 ("too late from seed / seedling rescue")
turns into helpful advice — e.g. *"too late to sow; buy a transplant instead."*

---

## 6. Succession sowings

If `succession` is true, the plant can be sown repeatedly. Starting from the
first sow date, the engine adds `successionIntervalDays` over and over:

```
sow #1 = first sow date
sow #2 = sow #1 + successionIntervalDays
sow #3 = sow #2 + successionIntervalDays
...stop when (sow #n + daysToMaturityMax) would land after firstFallFrost
```

In other words: keep starting new batches until a new batch could no longer
mature before fall frost.

This is what turns one harvest into a *continuous* one instead of a single
glut. Lettuce (`succession: true`, every 14 days) and radish (every 10 days)
are the classic cases — sow a short row every week or two, and as each row is
harvested and cleared you re-sow that spot, picking fresh leaves or roots from
spring right through fall. The engine produces the full list of these sow
dates for a season so the calendar and task list can show every batch.

---

## 7. Worked example — Tomato, Toronto (zone 6b)

Season: `lastSpringFrost = April 15`, `firstFallFrost = October 22`.
Tomato: `startMethod: indoors`, indoors 6 weeks before, transplant 1 week after,
days to maturity 70–90, not a succession crop.

```
sowIndoors     = April 15 - 6 weeks (42 days)  =  March 4
hardenOffStart = April 22 - 10 days            =  April 12
transplant     = April 15 + 1 week  (7 days)   =  April 22
harvestFrom    = April 22 + 70 days            =  ~July 1
harvestTo      = April 22 + 90 days            =  ~July 21
```

Tomato is tender, so `hardeningDays` is 10. Its calendar reads: sow seeds
indoors **March 4**, begin hardening off **April 12**, transplant outside
**April 22**, harvest from **~July 1**.
Fall-frost check: harvest (early-to-mid July) is far before October 22 → ✅.

---

## 8. Worked example — Radish, Toronto (zone 6b)

Season: same frost dates. Radish: `startMethod: direct`, direct-sow 3 weeks
*before* last frost, days to maturity 25–30, succession every 10 days.

```
directSow   = April 15  - 3 weeks (21 days)  =  March 25
harvestFrom = March 25  + 25 days            =  ~April 19
harvestTo   = March 25  + 30 days            =  ~April 24
```

Succession: the next sowing is March 25 + 10 days = April 4, then April 14, and
so on — new batches every 10 days, right up until a batch could no longer mature
before October 22 (which, for a 30-day radish, is almost the whole season).

---

## 9. What this design deliberately leaves for later sessions

- **3.5 Manual overrides** — the gardener can hand-edit any computed date; the
  engine must treat an override as fixed and not recalculate it.
- **3.6 Variety-aware maturity** — if the gardener picks a specific variety, use
  *that variety's* days-to-maturity instead of the plant's range.
- **3.7 Rescue logic** — turn the ❌ "too late" case into a concrete suggestion.
- **3.8 Automated tests** — lock all of this arithmetic down with Vitest so a
  future change can't quietly break it.
- **3.9–3.10 Budget & shopping list** — cost side of the engine.
- **3.11 Crop rotation** — warn when a plant follows a same-family plant.

---

## 10. The one rule to remember

Every date the engine produces is **the last spring frost, plus or minus a
number of days**. Get that anchor and that arithmetic right, and the calendar,
the task list, and the cost estimate all follow from it.
