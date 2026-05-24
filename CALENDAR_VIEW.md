# The Visual Schedule — Design (Phase 4, planned on paper)

This document plans the timeline view: the screen that takes the dates the
Phase 3 engine produces and draws them as a calendar a gardener can read at a
glance. As with the engine, we work out the design before writing the code.

It follows the wireframe (`wireframe.html`, screen 4 — "Planting calendar").

---

## 1. What the screen shows

One season, many plants, as a horizontal timeline:

```
            Apr     May     Jun     Jul     Aug     Sep     Oct
 Tomato     [==indoors==][====in the ground====][==harvest==]
 Lettuce        [==ground==][harvest]   [==ground==][harvest]
 Radish       [g][h]  [g][h]  [g][h]   ...succession batches...
```

- A **month strip** runs across the top.
- Each plant is **one row**.
- Inside each row, coloured **segments** (bands) show the stages, positioned
  left-to-right by date.

---

## 2. The one trick: turning a date into a position

A timeline is just a ruler. Every segment is placed with two numbers — a
`left` and a `width`, both percentages — and both come from one helper.

First the view fixes a visible date range: `rangeStart` and `rangeEnd` (see
section 5). Then any date becomes a percentage across that range:

```
dateToPercent(date) = (date - rangeStart) / (rangeEnd - rangeStart) * 100
```

A segment that runs from date A to date B is then:

```
left  = dateToPercent(A)
width = dateToPercent(B) - dateToPercent(A)
```

That's the whole engine of the screen. Everything else is colour and labels.

---

## 3. The three segment types

Matching the wireframe's legend and the engine's events:

| Segment | Colour | Means |
|---|---|---|
| **Start indoors** | `--c-indoor` | the weeks the plant grows inside, before transplanting |
| **In the ground** | `--c-ground` | from going outside until harvest begins |
| **Harvest** | `--c-harvest` | the harvest window itself |

---

## 4. Turning engine events into segments

The engine's `buildSchedule` returns an ordered `events` list. The view
converts those events into segments depending on the method:

**Indoors** (events: sow-indoors → harden-off → transplant → harvest)

```
Start-indoors segment:  sow-indoors date  →  transplant date
In-the-ground segment:  transplant date   →  harvest.from
Harvest segment:        harvest.from      →  harvest.to
```

**Bought seedling** (events: harden-off → transplant → harvest)

```
In-the-ground segment:  transplant date   →  harvest.from
Harvest segment:        harvest.from      →  harvest.to
```

**Direct-sown** (events: direct-sow → harvest)

```
In-the-ground segment:  direct-sow date   →  harvest.from
Harvest segment:        harvest.from      →  harvest.to
```

The **hardening-off** window is short and sits at the very end of the
start-indoors segment. The view can show it as a thin marker or a slightly
darker stripe at the right edge of that segment — a refinement, not a separate
band.

---

## 5. The visible date range

So every segment fits on screen, the range is computed from the data, not
hard-coded:

```
rangeStart = the earliest date of any event, rounded down to the 1st of its month
rangeEnd   = the latest date of any event, rounded up to the end of its month
```

The month strip then lists every month from `rangeStart` to `rangeEnd`. For a
Toronto season this naturally lands around March/April through October/November.

---

## 6. Succession crops

A succession crop (lettuce, radish) is sown in repeated batches. Each batch is
an independent little schedule, so each batch draws its **own** set of
segments on the **same row** — which is why lettuce and radish show several
short ground/harvest pairs in the wireframe. Generating those batch dates is
engine work; drawing them is just "more segments on the row." Session 4.3
handles this.

---

## 7. What each later session adds

- **4.2** — render the month strip and a single plant's segments.
- **4.3** — draw succession batches as repeated segments.
- **4.4** — let the gardener add and remove plants (plantings) in the season.
- **4.5** — interactivity: drag or edit a date, switch seed/seedling, and the
  segments recompute (this is where the engine's overrides from 3.5 are used).
- **4.6–4.7** — themed garden templates and the flow to apply one.

---

## 8. The one rule to remember

The timeline never "knows" about gardening. It only knows how to turn a date
into a left/width percentage. All the gardening intelligence already happened
in the Phase 3 engine; this screen is just the engine's answer, drawn.
