# Garden Planner — Build Log

A running record of every working session: what was done, decisions made, commands run, and where we stopped. New sessions are added to the bottom as the project progresses. This is the "session log" referred to in `WEEKLY_WORK_PLAN.md`.

---

## Project files

Everything created for this project lives in this folder:

- `PROJECT_PLAN.md` — the full project plan: vision, features, tech stack, data model, phases.
- `WEEKLY_WORK_PLAN.md` — the session-based work schedule and the session backlog (now 139 sessions across the seventeen-phase roadmap).
- `progress-tracker.html` — interactive progress tracker (check off sessions as you go).
- `wireframe.html` — mid-fidelity wireframe of the five core app screens.
- `NAME_IDEAS.md` — candidate names for the app.
- `BUILD_LOG.md` — this file.

Once the code project begins, app code (frontend, backend) will be added to this folder too.

---

## Phase 0 — Foundations & setup

### Session 0.1 — Install the core tools · ✅ Completed

Confirmed the development toolchain. Checking first revealed most tools were already installed:

- Node.js — v20.14.0 (a valid LTS version; fine for this project)
- npm — 10.7.0 (bundled with Node)
- Git — 2.39.3 (Apple Git)
- VS Code — installed and confirmed opening.

Lesson: always check with `--version` before installing anything — a version number means the tool is already there.

### Session 0.2 — Project repo, GitHub & Claude Code · ✅ Completed

Goal: turn the project folder into a Git repository, make the first commit, push it to GitHub, and install Claude Code.

Steps and commands:

1. **Configure Git identity** (one-time, global):
   - `git config --global user.name "..."`
   - `git config --global user.email "..."` (same email as the GitHub account)
   - `git config --global init.defaultBranch main`
2. **Create a GitHub account** at github.com (free plan).
3. **Initialize the repository**: `cd` into the "Gardening App" folder, then `git init`.
4. **Create `.gitignore`** containing: `node_modules/`, `dist/`, `build/`, `.env`, `.DS_Store`.
5. **First commit**: `git add .` then `git commit -m "Initial commit: project plans and setup"`.
6. **Publish to GitHub**: via VS Code's Source Control panel → "Publish Branch" → private repository named `Gardening-App`.
7. **Install Claude Code**: `curl -fsSL https://claude.ai/install.sh | sh`
   - Installed: Claude Code v2.1.150 at `~/.local/bin/claude`.
   - PATH fix required (installer's folder was not on PATH):
     `echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc && source ~/.zshrc`
   - Then `claude --version` to verify, and `claude` to sign in via browser.

Status: complete. The project folder is now a Git repository, published to GitHub at github.com/shifaaaaaaaaaa/Gardening-App, and Claude Code v2.1.150 is installed and signed in.

Follow-up: files created after the first push (`wireframe.html`, `NAME_IDEAS.md`, `BUILD_LOG.md`, and an updated `PROJECT_PLAN.md`) were committed and pushed so GitHub matches the local folder — using the everyday Git loop: `git status` → `git add .` → `git commit -m "..."` → `git push`.

---

### Session 0.3 — React frontend skeleton · ✅ Completed

Created the first real piece of the app: the React frontend.

- Updated Node.js to a current LTS — the build tool Vite (v8) requires Node 20.19+, and the machine was on 20.14.
- Scaffolded a React app with Vite into the `frontend/` subfolder. The reliable command, with the template locked in: `npm create vite@latest frontend -- --template react`.
- Ran the dev server with `npm run dev`; the app appeared at http://localhost:5173.
- Edited `src/App.jsx` — changed the heading to "Garden Planner" — and saw hot reload update the browser.
- Committed and pushed: commit `a4e99eb`, "Add React frontend skeleton (Vite)".

Bumps along the way (all resolved): the Vanilla template was scaffolded by mistake before React; a project folder was created in the wrong location and moved into place; commands were run from the home folder a couple of times.

Lessons: every new Terminal window opens in the home folder (`~`) — always `cd` into the project first, and check the prompt. The dev server is a live process — `localhost:5173` only works while `npm run dev` is running.

Project structure now: `Gardening App/` holds the planning documents plus a `frontend/` folder containing the React app.

---

### Session 0.4 — Express backend skeleton · ✅ Completed

Created the server-side half of the app.

- Made a `backend/` folder in the project root and initialized it with `npm init -y`.
- Installed Express with `npm install express`.
- Created `backend/server.js` — a minimal Express server that replies at the `/` route and listens on port 3001.
- Ran it with `node server.js` and confirmed the message at http://localhost:3001.
- Committed and pushed the backend skeleton, together with the build-log and progress-tracker updates.

Bump along the way: the server code was first pasted into the Terminal instead of into a file. Lesson: the Terminal *runs commands*; code lives *inside files* created in the editor.

Project structure now: `Gardening App/` holds the planning documents, a `frontend/` folder (React app), and a `backend/` folder (Express server).

---

### Session 0.5 — Connecting the frontend & backend · ✅ Completed

The Phase 0 finale: the two halves of the app now talk to each other.

- Added the `cors` package to the backend and a JSON API route, `/api/hello`.
- Rewrote `frontend/src/App.jsx` to fetch `/api/hello` when the page loads (using `useState` and `useEffect`) and display the message.
- Ran both servers together — the React page successfully showed a message fetched live from the Express backend.
- Committed and pushed: commit `f0514d7`, "Connect frontend to backend (Phase 0 complete)".

New concepts: CORS (why browsers block cross-address calls), JSON API routes, `fetch`, and the React `useEffect` hook.

---

## 🎉 Phase 0 complete

All five setup sessions (0.1–0.5) are done. The project now has: an installed toolchain, a Git repository backed up on GitHub, a React frontend, an Express backend, and a working connection between them. 5 of 74 sessions complete.

**Next: Phase 1 — the vegetable catalog**, beginning with session 1.1.

---

## Phase 1 — Plant catalog & varieties

Phase 1 turned the app from an empty shell into something with real content: a large, fact-checked plant catalog, a database to hold it, an API to serve it, and three frontend screens to browse it.

### Sessions 1.1–1.2 — Building the catalog · ✅ Completed

Started a vegetable catalog and then, at the user's request, expanded the scope well beyond the original 16 crops. After a survey of competitor apps and plant data sources, the catalog grew in stages (16 → 75 → 200 → **237 plants**): 75 vegetables, 45 herbs, 80 flowers, and 37 North American natives. Each plant carries core growing fields — frost tolerance, start method, sowing/transplant timing, days to maturity, spacing, sun, succession info, and notes. Numeric fields use `{min, max}` ranges rather than single numbers, since real growing figures are ranges.

### Session 1.3 — Botanical family & task types · ✅ Completed

Added `plant-classification.json`: a botanical family and a list of relevant task types (pruning, staking, deadheading, etc.) for every plant. Family data later powers crop-rotation logic.

### Session 1.4 — Care tips · ⏸️ Deferred to Phase 9

Hand-writing care tips for 237 plants is large and error-prone. Decision: source care tips from the Perenual API in Phase 9 instead.

### Session 1.5 — Varieties dataset · ✅ Completed

Built `varieties.json`: 98 named varieties (e.g. tomato types) linked to their parent plant, each with days-to-maturity and trait notes.

### Sessions 1.6–1.7 — Cost, space & companions · ✅ Completed

Added `plant-growing-details.json` (seed cost, seedling cost, space footprint) and `companions.json` (50 entries of "good with" / "avoid" relationships). Companion data will drive planting hints later.

### Session 1.8 — Prisma & the database schema · ✅ Completed

Installed Prisma and set up a local SQLite database. Defined two tables — `Plant` and `Variety` — with a one-to-many relation. Bump along the way: Prisma 7 had breaking changes, so we pinned to Prisma 6 (`prisma@6`, `@prisma/client@6`). New concepts: ORM, schema, migration.

### Session 1.9 — The seed script · ✅ Completed

Wrote `backend/prisma/seed.js`: it reads the six JSON data files, merges the depth data by plant id, flattens range objects into `Min`/`Max` columns, and loads everything into the database. Result: 237 plants and 98 varieties in `dev.db`.

### Session 1.10 — Backend endpoints · ✅ Completed

Added API routes to `server.js`: `GET /api/plants` (the whole catalog) and `GET /api/plants/:id` (one plant with its varieties, 404 if not found). A `formatPlant()` helper turns JSON-text columns back into real arrays.

### Session 1.11 — Browse the catalog · ✅ Completed

Rebuilt `frontend/src/App.jsx` to fetch `/api/plants` on load and render the catalog as a list. New concepts: list rendering with `.map()` and `key` props.

### Session 1.12 — Plant detail page · ✅ Completed

Added conditional rendering: a loading state, a list state, and a detail state. Clicking a plant fetches `/api/plants/:id` and shows its facts and varieties, with a "back to catalog" button.

### Session 1.13 — Plant wishlist · ✅ Completed

Added a wishlist: star plants to save them, with a filter to view only starred plants. Stars persist across reloads via `localStorage`. New concepts: lazy initial state, a `useEffect` that saves on change, deriving a filtered view instead of duplicating data, and immutable array updates.

### Session 1.14 — Pollinator value & native status · ✅ Completed

Built `plant-ecology.json` (native true/false and pollinator value for all 237 plants). This was completed earlier as part of the catalog data work.

### Sessions 1.15–1.16 — Pest & disease reference · ⏸️ Deferred to Phase 9

Like care tips, pest and disease information will come from the Perenual API rather than being hand-curated. The reference lookup screen will be built then.

### Session 1.17 — Phase 1 review · ✅ Completed

Reviewed and smoke-tested everything Phase 1 built: the database seeds cleanly, both API endpoints respond, and the three frontend screens (catalog, detail, wishlist) all work. Wrote this Phase 1 summary into the build log and committed.

Data quality note: all 237 plants were verified against extension-service sources (Virginia Tech, University of Georgia, Colorado State, Penn State). Only two corrections were needed (tomato days-to-maturity and calendula frost tolerance), so the catalog is sound.

---

## 🎉 Phase 1 complete (working sessions)

All Phase 1 build sessions are done; sessions 1.4, 1.15 and 1.16 are intentionally deferred to Phase 9 (Perenual API). The app now has a 237-plant catalog in a real database, an API serving it, and three working screens. 18 of 108 sessions complete.

**Next: Phase 2 — Gardens, zones & seasons.**

---

## Phase 2 — Gardens, zones & seasons

Phase 2 gave the app a sense of place and time: a gardener can now describe their actual garden, its climate zone, and the seasons they are planning — with a budget and a seed inventory.

### Session 2.1 — Hardiness-zone data · ✅ Completed

Built `backend/data/zones.json`: 18 USDA zones (2a–10b), each with a minimum-temperature range and *default* last-spring / first-fall frost dates. Important nuance learned: a hardiness zone only rates winter cold-hardiness — it does not truly define frost timing — so these frost dates are editable defaults, not facts. Toronto sits around zone 6b.

### Session 2.2 — Garden and Season tables · ✅ Completed

Added two models to `schema.prisma`: `Garden` (name, context, zone) and `Season` (year, frost dates), with a one-to-many relation. New ids use `@default(cuid())` because gardens are user-created. Migration: `add_garden_and_season`.

### Session 2.3 — Garden and season endpoints · ✅ Completed

Added API routes: `GET /api/zones`, plus create/list/get for gardens and create/update for seasons. Introduced `express.json()` middleware (reading POST/PATCH request bodies) and request validation (returning a `400` error instead of crashing).

### Sessions 2.4–2.6 — The gardens frontend · ✅ Completed

Split the app into components: a new `GardensView.jsx`, with `App.jsx` reduced to a two-button nav. Built a create-a-garden form (controlled inputs, `onSubmit` + `preventDefault`), a zone selector that `PATCH`es the garden, and a seasons section that creates seasons and edits frost dates (`defaultValue` + `onBlur`, saving only when you click away). Concepts: components in their own files, controlled vs. uncontrolled inputs, the POST/PATCH-then-reload pattern.

### Sessions 2.7–2.8 — Budget and seed inventory · ✅ Completed

Added `budgetMin` / `budgetMax` columns to `Season` (a budget *range*) and a new `SeedInventory` table — the first record that references two other tables at once (a garden and a plant). The season update route became a *partial update* (only changing the fields actually sent). The seed list uses the HTTP `DELETE` method. Migration: `add_budget_and_seed_inventory`.

### Session 2.9 — Multiple gardens · ✅ Completed

Satisfied by the `GardensView` design itself: the view lists every garden and lets the gardener click freely between them, with a back button. No extra work was needed.

### Session 2.10 — Phase 2 review · ✅ Completed

Smoke-tested the whole gardens flow — creating gardens, switching zones, adding seasons with budgets, recording and removing seed packets — and confirmed the plant catalog still works alongside it. Wrote this Phase 2 summary and committed.

Debugging note: a corrupt `node_modules` (a half-installed `effect` package left over from the earlier "no space left on device" error) blocked Prisma entirely. Fixed with a clean reinstall (`rm -rf node_modules package-lock.json && npm install`). Lesson reinforced: `node server.js` is a long-running process — it must have its own terminal tab, and running another command in that tab stops the server.

---

## 🎉 Phase 2 complete

All ten Phase 2 sessions are done. The app now models gardens, climate zones, seasons, budgets, and a seed inventory, on top of the Phase 1 plant catalog. 29 of 108 sessions complete.

**Next: Phase 3 — the scheduling engine.**

---

## Phase 3 — The scheduling engine

Phase 3 built the brain of the app: the code that turns a plant plus a season into real dates, costs, and warnings. Most of it lives in three pure-logic modules in `backend/` — `schedule.js`, `budget.js`, and `rotation.js` — kept deliberately separate from the server and database so they are easy to reason about and test.

### Session 3.1 — Plan the engine on paper · ✅ Completed

Wrote `SCHEDULING_ENGINE.md` before any code: the inputs, the three calendars (from seed indoors, direct-sown, bought seedling), the harvest window, the fall-frost check, succession sowing, hardening off, and worked examples. Refined it twice on the gardener's feedback — adding the hardening-off window for bought seedlings and clarifying how the engine connects to the catalog.

### Session 3.2 — Core date functions · ✅ Completed

Started `schedule.js`: `addDays` / `addWeeks` (the whole toolkit — every date is the last frost plus or minus some days), `parseFrostDate`, and the three core functions `sowIndoorsDate`, `transplantDate`, `directSowDate`.

### Session 3.3 — Harvest window & fall-frost check · ✅ Completed

Added `harvestWindow` (days-to-maturity counted from the growth-start date) and `fallFrostCheck`, which returns `in-season`, `tail-at-risk`, or `too-late`.

### Session 3.4 — Seed-vs-seedling branching · ✅ Completed

Added `buildSchedule` — the heart of the engine. It branches on the method (`indoors` / `seedling` / `direct`), assembles an ordered list of dated events including hardening off, and returns a complete schedule object.

### Session 3.5 — Manual date overrides · ✅ Completed

`buildSchedule` now accepts `choices.overrides`. An overridden date is pinned, but dependent dates still flow from it — move the transplant and the harvest moves with it. Added `parseDate` to avoid the UTC off-by-one bug.

### Session 3.6 — Variety-aware maturity · ✅ Completed

A chosen variety's days-to-maturity overrides the plant's range, so a fast cherry tomato harvests sooner than a slow beefsteak.

### Session 3.7 — "Too late" / rescue advice · ✅ Completed

Added `rescueAdvice`: compares the schedule against today and the fall frost, and returns concrete suggestions — most notably "too late to start from seed indoors; buy a transplant instead."

### Session 3.8 — Automated tests · ✅ Completed

Added Vitest, `vitest.config.js`, and `schedule.test.js` — around 25 checks covering every engine function. `npm test` now guards the date arithmetic against future regressions.

### Sessions 3.9–3.10 — Budget & shopping list · ✅ Completed

Built `budget.js`: `curateBudget` totals a plot's cost and judges it against the season's budget range; `buildShoppingList` produces the running cost estimate — the curated list minus seeds the gardener already owns in their Phase 2 inventory.

### Session 3.11 — Crop-rotation check · ✅ Completed

Built `rotation.js`: `rotationCheck` warns when a plant's botanical family would return to a spot within a 3-year rotation window. The logic is ready; session 5.9 surfaces it in the bed designer.

### Session 3.12 — Wiring the engine to the backend · ✅ Completed

Added `GET /api/schedule?plantId=...&seasonId=...&method=...` to `server.js`: it loads a plant and a season from the database and runs `buildSchedule` on them, so the engine is now reachable over the API. Phase 4 will draw the result as a visual calendar.

---

## 🎉 Phase 3 complete

All twelve Phase 3 sessions are done. The app can now compute a full planting schedule — sow, harden, transplant, harvest — with fall-frost checks, manual overrides, variety awareness, rescue advice, a budget and shopping list, and crop-rotation warnings, all covered by automated tests. 41 of 108 sessions complete.

**Next: Phase 4 — the visual schedule & calendar.**

---

## Phase 4 — The visual schedule & calendar

Phase 4 turned the Phase 3 engine's output into something a gardener can see and interact with: a horizontal timeline of every plant in a season.

### Session 4.1 — Design the timeline view · ✅ Completed

Wrote `CALENDAR_VIEW.md`, following the wireframe: a month strip, one row per plant, coloured bands. The core idea — a `dateToPercent` helper turns any date into a left/width percentage; the screen knows nothing about gardening, it just draws the engine's answer.

### Session 4.2 — Render the timeline · ✅ Completed

Built `CalendarView.jsx` and a Calendar tab. It fetches schedules from `/api/schedule` and draws the month strip plus plant rows, with `eventsToSegments` converting engine events into start-indoors / in-the-ground / harvest bands.

### Session 4.3 — Succession crops · ✅ Completed

Added `buildSuccession` to the engine — for a direct-sown succession crop it returns an array of batch schedules. The calendar draws every batch's bands on the same row.

### Session 4.4 — Plantings · ✅ Completed

Added a `Planting` table (a plant chosen for a season) with create/delete endpoints. The calendar now shows the gardener's chosen plants, added and removed from the screen itself.

### Session 4.5 — Interactivity · ✅ Completed

Added an `overrides` column to `Planting`, a `PATCH` endpoint, and a per-planting schedule endpoint. Each calendar row expands to a panel: switch the growing method, and hand-adjust any anchor date (the engine's overrides reaching the screen).

### Variety fix (mid-phase correction)

The gardener spotted that variety selection was not reaching the calendar. Added a `varietyId` column to `Planting`; the schedule endpoint now feeds the chosen variety's days-to-maturity to the engine, and the adjust panel has a variety dropdown. A fast vs. slow variety now draws genuinely different harvest dates.

### Sessions 4.6–4.7 — Themed templates · ✅ Completed

Built `templates.json` (six curated plans — salad, herb, pollinator, cut-flower, beginner, Three Sisters), a `GET /api/templates` endpoint, and an `apply-template` endpoint. The calendar has a template picker that populates a whole season at once.

### Session 4.8 — Phase 4 review · ✅ Completed

Smoke-tested the calendar end to end and wrote this summary.

---

## 🎉 Phase 4 complete

All eight Phase 4 sessions are done. The app now has a working visual planting calendar: pick plants (or apply a theme), see each one's timeline, switch methods and varieties, hand-adjust dates, and watch succession crops repeat across the season. 49 of 108 sessions complete.

**Next: Phase 5 — the garden designer & beds.**

---

## Phase 5 — The garden designer & beds

Phase 5 built a visual garden designer: beds drawn to scale, plants dragged onto them, with spacing, square-foot, companion, and crop-rotation guidance.

### Sessions 5.1–5.2 — Beds: table and endpoints · ✅ Completed

Added the `GardenBed` model (name, type, sun, real dimensions in cm) and create/update/delete endpoints.

### Session 5.3 — Drag-and-drop library · ✅ Completed

Chose and installed `@dnd-kit/core` — the modern, touch-friendly React drag-and-drop library, picked over native HTML5 DnD for its mobile support.

### Units foundation (mid-phase addition)

At the gardener's request, built a units system: `units.js` (cm⇄in, °C⇄°F, m and ft conversions), a `UnitsContext` so any screen can read the preference, a metric/imperial toggle in the nav, and a locale-based default. Data stays canonical metric; only display converts. Recorded as feature 27 in the plan.

### Session 5.4 — The designer canvas · ✅ Completed

Built `BedDesigner.jsx`: each bed drawn as a scaled rectangle, with create, remove, and live-editable dimensions. Beds can be entered and shown in cm, m, in, or ft — so a homestead bed reads "12 m" not "1200 cm".

### Session 5.5 — Drag-and-drop placement · ✅ Completed

A `Placement` table (a plant placed on a bed, with a quantity) and endpoints. A filterable plant palette; drag a plant onto a bed to place it. Uses a `DragOverlay` so the dragged chip floats above everything, unclipped.

### Session 5.6 — Spacing guidance · ✅ Completed

Each placed plant shows how many fit in the bed, from its spacing and the bed's size; overcrowding is flagged.

### Session 5.7 — Square-foot gardening mode · ✅ Completed

A per-bed toggle draws a 1-foot grid and shows square-foot plant counts (1, 4, 9, or 16 per square).

### Session 5.8 — Companion-planting hints · ✅ Completed

Each bed lists the good and bad companion pairs among the plants placed in it, from the Phase 1 companion data.

### Session 5.9 — Crop-rotation memory · ✅ Completed

Added a `BedHistory` table. The gardener can manually record past crops (to seed the first year), and an "archive" action copies the current plants into history. The designer then warns when a placed plant's botanical family grew in that bed within the last three years.

### Session 5.10 — Phase 5 review · ✅ Completed

Smoke-tested the designer end to end and wrote this summary.

---

## 🎉 Phase 5 complete

The garden designer is done: scaled beds, drag-and-drop planting, spacing and square-foot guidance, companion hints, and crop-rotation memory — plus an app-wide units system. 59 of 108 sessions complete.

**Next: Phase 6 — tasks & reminders.**

---

## Phase 6 — Tasks & reminders

Phase 6 turned the schedule into an actionable to-do list, with calendar export and a printable plan.

### Session 6.1 — Generate tasks from plantings · ✅ Completed

Added the `Task` table and a `generate-tasks` endpoint that runs the engine over every planting and turns each schedule event into a dated, tickable task.

### Session 6.2 — Care tasks · ✅ Completed

Generation also reads each plant's care `taskTypes` — prune, stake, pinch, deadhead, take cuttings, thin, hill, divide, cure — and dates them sensibly within the growth window.

### Session 6.3 — Task endpoints · ✅ Completed

`GET /api/seasons/:id/tasks` lists a season's tasks; `PATCH /api/tasks/:id` toggles the done flag.

### Session 6.4 — The "This Week" list · ✅ Completed

A new Tasks tab: generate tasks, see them grouped into Overdue / This week / Later, tick them off. On the gardener's request, finished tasks collect in their own collapsible "Completed" section.

### Session 6.5 — .ics calendar export · ✅ Completed

`ics.js` builds an iCalendar file of a season's tasks, each an all-day event with a reminder alarm — 9am on weekends, 5pm on weekdays. A "Download calendar (.ics)" link on the Tasks tab.

### Session 6.6 — Fertilizing tasks · ✅ Completed

Task generation also adds feeding reminders every three weeks through each planting's growth window.

### Session 6.7 — Printable garden plan · ✅ Completed

A "Print garden plan" button opens a print-friendly page — garden name, every bed with its plants and dimensions, and a combined plant list — which the gardener saves as a PDF from the browser's print dialog (no extra dependency needed).

### Session 6.8 — Phase 6 review · ✅ Completed

Smoke-tested the task flow and wrote this summary.

---

## 🎉 Phase 6 complete

The app now generates a full task list from the plan — sowing, transplanting, care, and feeding — groups it into This Week, exports it to any calendar app, and prints a garden plan. 67 of 108 sessions complete.

**Next: Phase 7 — tracking & journal.**

---

## Phase 7 — Tracking & journal

Phase 7 turned the app from a planner into a record-keeper. The gardener can now log what happens in the garden — harvests, sprays, pests, first blooms, soil tests, photos, and a dozen other things — see how this season stacks up against last, and use four practical calculators when they need a number on the spot.

### Session 7.1 — JournalEntry schema · ✅ Completed

Added the `JournalEntry` table: `type`, `date`, optional `plantId`, free-form `amount` (so "2 kg", "12 fruits", or "neem oil" all fit the same column), `notes`, and `photoUrl`. Migration was held until 7.7 so the gardener would only have to run one. POST `/api/gardens/:id/journal` and DELETE `/api/journal/:id` cover the writes; `GET /api/gardens` was extended to include each garden's journal entries.

### Sessions 7.2–7.4 — Harvest, spray, and bloom logs · ✅ Completed

Built `JournalView.jsx` with three starting entry kinds — harvest, spray, first-bloom. A garden picker, a type filter, a single add-an-entry form whose detail field is labelled by the entry type ("Amount" for a harvest, "Product used" for a spray, hidden for a first-bloom record). Then on a follow-up pass the gardener asked for many more kinds of entry, so the list grew to 23 built-in types organised into five categories — Milestones, Plant care, Problems, Soil & climate, General — and the form's plain `<select>` became a searchable, categorised combobox. The type picker has an "Other (custom)" path: type any new kind, hit the "+ Use as custom type" row, and the entry kind is remembered in `localStorage` for future sessions. The same combobox is used for both the form and the filter, so the two controls behave the same way.

### Session 7.5 — Photo journal · ✅ Completed

The schema's `photoUrl` field is used to attach an optional photo to *any* journal entry — a harvest, a pest sighting, a first bloom, anything. Photos are picked with a normal file input, shrunken in the browser to 800 px on the long edge at JPEG quality 0.8 (turning a phone photo into roughly 60–150 KB), and stored as a base64 data URL right alongside the rest of the entry — no separate image-hosting service needed. Thumbnails appear inline in the entry list; clicking a thumbnail opens a click-anywhere-to-close lightbox. Friendly error messages handle non-image files. Future-cost note: if the journal ever holds thousands of photos we'll move them to disk and store paths, but for a hobby garden this is fine.

### Session 7.6 — Season-history view · ✅ Completed

Added a "History" tab and a `HistoryView.jsx`. It crunches every garden's data into one card per season, sortable by year, with headline numbers across the top (seasons, plantings, harvests, issues logged, percentage of tasks done) and an expandable detail panel for each card — journal entries grouped by category, top crops by harvest count (with an attempt to total their amounts when the gardener wrote a leading number), the season's plantings, and any issues encountered. The "All gardens" view rolls everything up; a filter narrows to one garden. No new endpoints needed — the existing `GET /api/gardens` already has every field this view reads.

### Session 7.7 — Soil-test tracking · ✅ Completed

Added the `SoilTest` model (date, garden, optional bed, and string fields for pH, N, P, K, organic matter, and notes — strings so a home test kit's "low / medium / high" is welcome alongside a lab's actual ppm numbers). POST `/api/gardens/:id/soil-tests` and DELETE `/api/soil-tests/:id`. In My Gardens, each garden detail page now has a Soil Tests section: the existing tests appear in a list, and a small form below adds a new one — any field can be left blank, so a quick pH-only record takes seconds. When a bed is deleted, its soil tests don't vanish: we `updateMany` them to detach `bedId` (set to null) so the historical record survives.

### Session 7.8 — Fertilizer calculator (and three more) · ✅ Completed

Added a "Tools" tab — a home for small calculators. The first, the fertilizer calculator, takes a fertilizer's NPK ratio (ten presets covering balanced synthetics, urea, fish emulsion, blood meal, bone meal, kelp meal, alfalfa meal, and compost — plus a custom row), a target nitrogen rate, and the bed's dimensions, and outputs how much fertilizer to spread along with the P₂O₅ and K₂O it delivers and an optional cost estimate from a bag size and price. Beds can be picked from the gardener's saved list, which autofills the dimensions in their chosen units.

On the gardener's "what else?" prompt we added three more calculators the same day:

- **Compost / mulch / soil volume** — material presets with sensible default depths (compost top-dress 2", mulch 3", raised-bed fill 10"), bed dimensions, depth. Outputs cubic feet + cubic yards (imperial) or m³ + litres (metric), with a "roughly N 50-L bags" estimate for retail planning.
- **pH adjuster** — pick a bed, pick a target pH, pick soil type (sandy / loamy / clay). The current pH pre-fills from the most recent soil test recorded for that bed (or the garden as a whole if no bed-specific test exists). Returns garden lime to raise or elemental sulfur to lower, using standard extension-service rates per 100 sq ft. If the requested shift is more than 1 pH unit the calculator caps the recommendation at 1 unit and warns to retest in six months — the right horticultural advice.
- **Plant spacing → quantity** — pick any plant from the catalog and a bed; the calculator returns how many fit in both traditional rows and square-foot gardening side by side, with a strategy switch (tight vs. generous spacing) and a small companion-planting hint.

All four calculators share one Units toggle at the top of the page so flipping metric/imperial once switches every label and every result. The fertilizer rate dropdown's labels were initially imperial-only, which was a bug — fixed mid-session to render "g N / m²" when metric is selected.

### Cross-cutting work in Phase 7

Three things came up while building the journal that ended up touching the rest of the app:

- **Designer ↔ Calendar auto-sync** — the gardener noticed that placing a plant on a bed (Designer) didn't add it to the season's plantings (Calendar), so the two screens showed contradictory things. We made placement on a bed also create a Planting in the garden's latest frost-dated season, and made removal symmetric: dropping the last placement of a plant deletes its Planting (and tasks); deleting a Planting deletes its placements. Now the Designer, Calendar, and Tasks all read the same truth.
- **Cascade deletes** — SQLite + Prisma doesn't cascade by default, so deleting a Garden or Season would fail on foreign-key constraints. We walked each delete by hand: a Bed deletes its placements + history; a Season deletes its plantings + tasks; a new Garden delete wipes seasons, plantings, tasks, beds, placements, history, seed inventory, journal entries, and soil tests. The Bed delete also preserves any soil-test rows by setting their `bedId` to null instead of deleting them — the lab data is the gardener's, not the bed's.
- **My Gardens read-through** — every season inside a garden detail now shows its plantings inline (with a delete button that uses the same sync), so the gardener can answer "what did I plan for this year?" without flipping to Calendar.

### Session 7.9 — Phase 7 review · ✅ Completed

Smoke-tested the journal flow (add a harvest with a photo, add a custom type, attach to a plant, filter the log), the history view (open multiple gardens, expand a season), the soil tests (add a partial test, see it appear in the pH adjuster's pre-fill), and all four calculators against hand-checked reference numbers. Wrote this Phase 7 summary and bumped the progress tracker.

Schema migration `add_tasks_journal_soiltests` was held until the end of the phase so the gardener would only have to run one. It covers `Task` (from session 6.1), `JournalEntry`, `SoilTest`, and a `varietyId` column added to `Planting` for variety-aware scheduling.

---

## 🎉 Phase 7 complete

All nine Phase 7 sessions are done. The app now logs what happens in the garden, summarises year over year, tracks soil tests, attaches photos to entries, and packs four practical calculators (fertilizer, soil volume, pH adjuster, plant spacing). Phase 9 picked up a new session — "Revisit Garden Tools" — to decide which weather-aware calculators (watering, growing-degree days, succession sowing) are worth building once weather data is in. Total grew from 108 to 109 sessions. 76 of 109 sessions complete.

The "Usable single-user app" milestone (Phases 0–7) is technically at 79 sessions because three Phase 1 sessions (1.4 care tips, 1.15 pest/disease data, 1.16 pest/disease lookup) are deferred to Phase 9 — they'll be filled in when the Perenual API is connected.

**Next: Phase 8 — user accounts & login** (Supabase Auth, scoping data per user), unless the gardener wants to jump ahead to Phase 10 for the look-and-feel pass.

---

## Phase 9 — Weather intelligence

Phase 9 wired live weather into the app. Open-Meteo (free, no API key) gives a 7-day forecast plus current conditions; the backend caches each lookup for an hour, then derives frost alerts and a weekly watering recommendation from the same payload. Phase 9 was done out of order, before Phase 8 — Phase 8 (Supabase Auth) needs the gardener to create an account first, while Phase 9 is fully self-contained.

### Session 9.1 — Open-Meteo + the weather module · ✅ Completed

Created `backend/weather.js`. Wraps two Open-Meteo endpoints — the geocoder (`/v1/search`) for turning "Toronto" into lat/lon, and the forecast endpoint for current + daily + hourly. Both share a one-hour in-memory cache keyed by lat/lon (rounded to 4 decimals) and by lowercased query, so a busy garden page doesn't pummel the API. The module also exposes pure helpers — `dailyForecast(weather)` flattens the response into a friendly per-day array, `frostAlerts(weather)` classifies cold nights into frost-risk / frost / hard-frost using the standard ≤2 / ≤0 / ≤-2 °C thresholds, and `wateringRecommendation(weather)` does a 7-day water balance against a 25 mm target. There's also `describeCode(code)` mapping WMO 4677 weather codes to small icons + labels.

### Session 9.2 — Schema + endpoints for garden location and weather · ✅ Completed

`Garden` gained `latitude`, `longitude`, and `locationName`. Endpoints: `GET /api/geocode?q=...`, `PATCH /api/gardens/:id/location`, `GET /api/gardens/:id/weather`, and a convenience `GET /api/gardens/:id/frost-alerts`. The weather endpoint runs every response through `shapeWeather()` which adds the `codeDesc` icons and bundles the watering recommendation and frost alerts into one payload — so a frontend that wants any of those gets all of them from one cached fetch. Every endpoint returns a friendly error when the garden has no location or when Open-Meteo is unreachable.

### Session 9.3 — WeatherView (current + 7-day forecast) · ✅ Completed

A new top-level "Weather" tab and `WeatherView.jsx`. Garden picker at the top; if the active garden has no location yet, a city-search picker (calling our `/api/geocode` proxy) lets the gardener pick a place from a typed match list. Once a location is saved, the view shows: a frost banner at the top if alerts exist, a current-conditions card (temp + feels-like + humidity + wind), a horizontally scrollable 7-day strip with weather-code icons + high/low + precipitation, and a watering-recommendation card. Temperatures flip with the units toggle.

### Session 9.4 — Frost alerts · ✅ Completed

The classification logic from 9.1 surfaces in two places. WeatherView shows a banner at the top when any of the next 7 days drop to 2 °C or below. TasksView shows the same banner above the task list — that's where the gardener is when deciding what to do this week, so the alert lives where it'll actually be seen. Both banners include the date, the low, and the severity, and the TasksView banner notes "full forecast on the Weather tab" so it doesn't try to be everything.

### Session 9.5 — Weather-aware watering · ✅ Completed

`wateringRecommendation(weather)` computes the next-7-day water balance: forecast rain minus evapotranspiration (Open-Meteo provides FAO ET₀, the reference evapotranspiration that's used in most US extension watering guides) against a 25 mm target (≈ 1 inch/week, the standard rate for home vegetable gardens). The output is a friendly sentence — "Water the equivalent of 12 mm (0.47 in) this week" — plus the raw numbers. Shown in WeatherView and TasksView as side-by-side banners.

### Session 9.6 — Perenual API · ⏸️ Stubbed (waiting on key)

Created `backend/perenual.js` with `searchByName`, `fetchSpecies`, and `findPlant`. `isConfigured()` checks for `PERENUAL_API_KEY` in the environment; if absent, every function returns `null` and the rest of the app behaves as if Perenual were never there. Added two endpoints — `GET /api/perenual/status` (always returns the wired/unwired state) and `GET /api/perenual/lookup?name=...` (503s when no key, returns a Perenual species record when configured). The integration is genuinely less critical than originally planned, because the Phase 1 catch-up sourced care tips and pest/disease data straight from extension publications. Activation is documented in the perenual.js header: get a free key at perenual.com/users/register, add `PERENUAL_API_KEY=…` to `backend/.env`, restart, done.

### Session 9.7 — Revisit Garden Tools · ✅ Completed

Added two weather-aware calculators to the Tools tab:

- **Watering needs (weather-aware)** — pick a garden (must have a location), pick or enter a bed size, pick a weekly water target (light / vegetables / heavy / fruiting). Outputs the water shortfall in millimetres + the total volume in litres or US gallons for that specific bed. Honest to the forecast: when it's going to rain enough, the recommendation says so and gives a zero-volume reading.
- **Growing-degree days** — pick a garden, pick a base temperature (40 °F / 50 °F / 60 °F covers cool-season / warm-season / heat-loving). Returns this week's GDD accumulation with a daily breakdown table (date · avg °C · day GDD · running total) and reference thresholds from extension literature (peas ≈ 800 °F-days, sweet corn ≈ 2,000, tomatoes ≈ 1,400). Forecast-only for now; full-season accumulation waits on wiring Open-Meteo's archive endpoint.

### Session 9.8 — Phase 9 review · ✅ Completed

Verified every changed file with `node --check` or esbuild parse. Wrote this Phase 7 summary. Each weather-touching endpoint returns 503 with a `detail` message when Open-Meteo is unreachable, so the frontend can show a friendly error rather than freezing. Each weather-touching frontend view checks for a missing `latitude` first and offers the city-search picker instead of erroring.

---

## 🎉 Phase 9 complete (working sessions)

7 of 8 Phase 9 sessions are done; 9.6 (Perenual enrichment) is stubbed cleanly and unlocks the moment a free key lands in `backend/.env`. Plus a migration is needed for the new `latitude` / `longitude` / `locationName` columns on `Garden`. 86 of 109 sessions complete.

**Next: Phase 8 — user accounts & login** (needs the gardener to create a Supabase project), or **Phase 10 — look-and-feel + deploy** (the design pass the gardener has been waiting on since Phase 5).

---

## Doc reconciliation (June 2026)

Two things in the codebase had run ahead of this log; recording them here so the log matches reality:

- **Care tips + pest/disease catalog landed early.** Sessions 1.4, 1.15 and 1.16 were marked "deferred to Phase 9 (Perenual)", but the work was actually done from cooperative-extension sources instead of the API: the schema gained `careTips` / `careTipsSources` on `Plant` and a full `PestDisease` model (many-to-many to `Plant` via `PestDiseaseHosts`), with a `Reference` tab in the frontend and `GET /api/pest-diseases[/:id]` endpoints. Migration: `add_care_tips_and_pest_diseases`. So Perenual (9.6) is now truly optional garnish — care and pest/disease data already ship curated.
- **Garden location columns.** `latitude` / `longitude` / `locationName` on `Garden` (Phase 9) are in the schema; if a dedicated migration was never generated, the next `prisma migrate dev` will fold them in alongside new changes (see below).

---

## Garden Assistant — the scoped AI agent (new feature, after Phase 9)

A new feature requested mid-project: an AI agent embedded in the app. This **reverses the original "photo diagnosis out of scope" decision** for disease/pest diagnosis (recorded as feature 29 in `PROJECT_PLAN.md`; photo *plant identification* stays out of scope). The agent does three jobs: general gardening Q&A, photo disease/pest diagnosis, and a developer feedback loop that captures questions it can't answer.

### Design decisions

- **Open-source model behind a swappable provider.** `backend/assistant.js` wraps a vision/chat LLM through one `ask()` contract with two adapters: **OpenRouter** (free-tier hosted open-source models — the default, because it's the only option that's open-source *and* survives deployment to free web hosting) and **Ollama** (local/offline). A specialized PlantVillage-style classifier could be added later as a third provider with no other code changes. Chosen over Google Gemini because Gemini isn't open-source.
- **Stub pattern, like Perenual.** `isConfigured()` is false until `OPENROUTER_API_KEY` is set; the API then returns a friendly 503 and nothing else breaks. Activates the moment a key lands in `backend/.env`.
- **Strictly scoped.** The system prompt confines the agent to gardening + helping with this app, and injects the app's feature list plus a compact summary of the gardener's own catalog/gardens/plantings so answers are personalized and can point to the right tab.
- **Advisory diagnoses.** Photo diagnosis returns 1–3 ranked candidates with confidence and organic-treatment notes, always flagged advisory with a "confirm with your extension service" caveat.
- **Rate limiting.** `backend/ratelimit.js` — in-memory (mirrors the weather cache), a per-user/IP daily cap (default 15) plus a global hourly ceiling (default 120), both env-tunable. Checked *before* the API call so a blocked request costs nothing.
- **Developer feedback loop.** New `AssistantFeedback` model: whenever the model is out of its depth (it self-reports `answered:false` or low `confidence`), the server logs the question (not a full transcript — only the gaps). A collapsible "Developer" panel in the Assistant tab lists them with mark-reviewed/delete.
- **Deep integration.** Suggested conditions are matched to real entries in the pest/disease Reference library; a diagnosis can be saved straight to the garden journal (reusing the journal's photo pipeline). `express.json` limit raised to 10 MB so base64 photos fit (this also fixes a latent journal-photo size limit).

### Files

- New: `backend/assistant.js`, `backend/ratelimit.js`, `frontend/src/AssistantView.jsx`.
- Changed: `backend/prisma/schema.prisma` (`AssistantFeedback` model), `backend/server.js` (require + four `/api/assistant/*` endpoints + context builder + JSON limit), `frontend/src/App.jsx` (Assistant nav tab + view).
- Docs: `PROJECT_PLAN.md` (feature 29; scope note), this log.

### To finish activation (run in your terminal — the established workflow)

1. **Migrate the database** (adds the `AssistantFeedback` table; also folds in any pending Garden location columns):
   ```
   cd backend
   npx prisma migrate dev --name add_assistant_feedback
   ```
   Accept the generated migration when prompted. This also regenerates the Prisma client.
2. **Add a free model key** to `backend/.env`:
   ```
   OPENROUTER_API_KEY=sk-or-...
   # optional: pick a current free *vision* model from https://openrouter.ai/models
   # ASSISTANT_MODEL=meta-llama/llama-3.2-11b-vision-instruct:free
   ```
   (Or for local/offline: `ASSISTANT_PROVIDER=ollama` + `ASSISTANT_MODEL=llama3.2-vision` after `ollama pull llama3.2-vision`.)
3. **Restart the backend** (`node server.js`) and open the **Assistant** tab. Until step 2, the tab shows a friendly "not set up yet" note and the rest of the app is unaffected.

*Note: end-to-end build verification (Vite) couldn't be run from the assistant's sandbox because the running dev server holds file locks on the project tree; all backend files pass `node --check`, and the frontend will hot-recompile in your dev server.*

---

## Roadmap change (June 2026) — build the best-in-class feature set before deploying

After Phase 9, `PROJECT_PLAN.md` was deliberately expanded from the original
twelve-phase plan to a **sixteen-phase** plan covering features 30–43 plus the
immersive design overhaul, with a settled decision: **build the whole feature
set and the design system *before* going online.** The phase numbers shifted —
the old "Phase 10 (polish + deploy)" and "Phase 11 (app stores)" became the new
Phases 15 and 16, and four new feature phases (10–14) were inserted ahead of
them. **Phase 8 (user accounts / Supabase Auth) was intentionally skipped for
now** — it needs the gardener to stand up a Supabase project, and every feature
since is self-contained and works single-user — so work jumped straight to the
new Phase 10.

The new phase map: **10** immersive design system · **11** planning intelligence
· **12** outcomes & insight · **13** proactive & knowledge · **14** sourcing &
reach · **15** deploy (web) · **16** app stores. Phases 10–12 are done (below);
8 and 13–16 remain.

---

## Phase 10 — Immersive design system & UX

The look-and-feel overhaul of `PROJECT_PLAN.md` §14: the earthy-but-ethereal
"moonlit night-garden" identity, rendered as a real theming + atmosphere layer
rather than a flat palette swap. Shipped as the "Green Thumb" design system.

- **Theming.** `ThemeContext` provides a dark "moonlit night-garden" theme and a
  light "earthy paper" theme, auto-following the system setting with a manual
  cycle toggle in the nav (mirroring the Units toggle). Every hardcoded colour
  across all ten views (Gardens, Calendar, Designer, Tasks, Journal, History,
  Tools, Reference, Weather, Assistant) was mapped to theme variables so dark
  and light both render correctly.
- **Atmosphere.** `ShaderBackground` is a hand-written WebGL aurora (no three.js)
  with an in-shader vignette and a brightened nebula palette, plus a
  reduced-motion + no-WebGL fallback (honouring the accessibility guardrail). An
  ambient drift layer and `Gardenscape` (a layered foliage/grass/flower border
  pinned along the bottom) add depth; `FloatingParticles` renders sparse warm
  fireflies in dark mode and drifting pollen in light mode.
- **Identity & components.** A Green Thumb SVG logo (sprout + wordmark) in the
  nav, with a matching favicon and page title. "Hyperrealistic" glass buttons —
  layered translucency, specular highlight, inner glow, depth shadow, a hover
  gloss sweep. The home screen was rebuilt: hero header removed, replaced with
  search + category filters and a glass plant-card grid (per-plant emoji + meta
  badges). View transitions use `framer-motion`.
- **Reversible deletes.** A `ToastContext` Undo toast now defers bed and garden
  deletions, so a removal can be taken back with no data loss.

---

## 🎉 Phase 10 complete

The immersive design system is in: dark/light theming that follows the system,
a WebGL ambient background with safe fallbacks, the Green Thumb identity, glass
components, and reversible deletes — held to the performance, accessibility, and
offline guardrails. `PROJECT_PLAN.md` was updated with features 30–43, the
revised roadmap, the design vision, and the crunchy/Patagonia audience.

**Next: Phase 11 — planning intelligence.**

---

## Phase 11 — Planning intelligence

Four planning features that turn the app's existing catalog/companion/rotation/
spacing/weather data into finished recommendations rather than guidance.

### Smart bed auto-planner (feature 30) · ✅ Completed

`autoPlanBed()` in `bedHelpers.js` picks an optimal guild for a bed — matching
the bed's sun, avoiding its crop-rotation history, favouring companion synergy
(never placing clashing pairs), and sizing quantities to the bed's area. The
Designer gained an "Auto-plan this bed" panel with a goal selector, a shuffle,
and apply; the placement API now accepts a `quantity` so a whole plan applies in
one call per plant.

### Detect zone by address · ✅ Completed

`weather.js` `averageAnnualMinC()` pulls ~6 years of historical winter lows from
Open-Meteo's archive endpoint; the new `GET /api/zone-from-address` geocodes an
address and maps that average low to a USDA zone. The create-garden form gained
a "detect from your address" control. Verified: Toronto → 6b, Winnipeg → 4a,
Miami → 10b, Phoenix → 10a.

### Continuous-harvest succession (feature 35) · ✅ Completed

The Calendar now surfaces the engine's succession batches as an explicit re-sow
schedule in each planting's panel (sow date → harvest window per batch, with an
interval/coverage summary), plus a 🔁 marker on succession-capable crops. No
backend change — it reuses the `buildSuccession` output already returned per
planting.

### "Grow what you eat" sizing (feature 36) · ✅ Completed

`yieldHelpers.js` adds rough per-plant seasonal yield estimates (from extension
averages) and a `growToEat()` sizing helper. The plant detail page gained a "How
many should I grow?" calculator — enter servings per week and weeks, get the
number of plants to grow, in the gardener's units.

### Per-bed sun mapping (feature 37) · ✅ Completed

A bed's observed daily sun-hours can be logged (remembered per browser, like the
square-foot toggle); `bedHelpers.sunLevelFromHours` maps it to full / part /
shade. The auto-planner now plans against the bed's *real* light via
`effectiveBed()`, and the Designer shows the derived level with a note when it
overrides the bed's set sun.

### UX trims (alongside the above)

The nav was slimmed from ~14 buttons to 5 primary tabs + a "More" dropdown, and
the Assistant moved out of the nav into a floating glowing-leaf FAB that opens a
glass chat panel.

---

## 🎉 Phase 11 complete

Planning intelligence is in: the smart bed auto-planner, address-based zone
detection, continuous-harvest succession, "grow what you eat" sizing, and per-bed
sun mapping. The app now produces finished plans, not just guidance.

**Next: Phase 12 — outcomes & insight.**

---

## Phase 12 — Outcomes & insight

Three features that close the loop from plan to result.

### "Today" dashboard home (feature 40) · ✅ Completed

A read-only landing hub — now the app's home, opened by the logo, with no new
nav button — that aggregates, per active garden: today's weather plus the next
frost alert and watering guidance, this week's tasks (overdue + due, from the
latest season), and recent journal activity. A garden picker appears when there
are several; friendly empty states guide first-time setup. New file
`TodayView.jsx`.

### Harvest yield + value forecast (feature 31) · ✅ Completed

The Calendar gained a collapsible "Harvest forecast" panel: per-crop estimated
yield (extension-average kg per plant × the bed-placement quantity), the harvest
month, and an estimated retail value, with season totals. `yieldHelpers.js` adds
`estimatedPricePerKg`. Flowers and snipping herbs are excluded, and the whole
panel is clearly labelled as a rough estimate that will refine against the
journal's actual harvest logs over seasons.

### Growth photo time-lapse (feature 41) · ✅ Completed

A scrubbable, auto-playing time-lapse of a garden's dated journal photos. New
`Timelapse.jsx` is a self-contained glass overlay (play/pause, prev/next, a
scrub slider, a frame counter); `JournalView` shows a "Time-lapse (N)" button
once a garden has two or more photo entries, feeding it the photo entries sorted
oldest-first. Styled with the `.glass` primitive and `.tl-*` classes. Committed
together with a botanical-border refresh of `Gardenscape` (organic leaf/fern/
bloom shapes in three depth rows, replacing the flat silhouette). Frontend
builds clean (`npm run build`).

---

## 🎉 Phase 12 complete

Outcomes & insight is in: the "Today" home dashboard, the harvest yield + value
forecast, and the growth photo time-lapse. With Phases 10–12 done, the only
features Claude proposed that remain unbuilt are in Phases 13–14 (proactive
notifications, variety recommender, pollination/seed-starting tracker,
seed-packet OCR, independent-seed sourcing, expanded climate models, and shared/
collaborative gardens).

**Next: Phase 13 — proactive & knowledge** (features 32, 38, 39, 33), then
Phase 14 (sourcing & reach), with Phase 8 (accounts) and Phases 15–16 (deploy,
app stores) still pending.

---

## Phase 13 — Proactive & knowledge

The four remaining "knowledge" features Claude proposed, built one per session, each
green-built and committed.

### Variety recommender + disease-resistance data (feature 38) · ✅ Completed

The plant detail page ranks a crop's varieties for the gardener's actual
frost-free window (prefilled from their latest season): each is scored on season
fit, speed, and bred-in resistance, with a "Top pick" and a fit chip (Fits /
Cuts it close / Too long). Disease-resistance codes (V/F/N/T/S/CMV/DM/PM) merge
onto each variety server-side from a new, verify-and-extend
`variety-resistance.json`, shown as chips with a legend; heirlooms read as "no
bred-in resistance" rather than unknown. Backend: `formatVariety()` +
`GET /api/variety-resistance-legend` (no schema change). Frontend:
`varietyHelpers.js` + plant-detail UI.

### Pollination & seed-starting tracker (feature 39) · ✅ Completed

New "Seedlings" tab. A seed-starting tracker logs an indoor sowing (crop,
variety, tray, cells sown, date) and records germination, showing each sowing's
rate and a running average so a weak seed lot stands out. A hand-pollination
guide lists the crops you grow that may need help — cucurbits (monoecious) and
indoor fruiting crops — each with a one-line how-to and a "Log today" button.
Both stored per-browser in `localStorage` (the sun-mapping pattern — no schema
change); crops derived from the catalog's botanical family.

### Proactive notifications (feature 32) · ✅ Completed

A bell in the nav aggregates each garden's derived alerts from a new
`GET /api/gardens/:id/notifications` — frost (naming the exact tender plants in
beds to cover), tasks due/overdue this week, and watering guidance — all from the
existing weather + task engines, no new tables. Dismissals persist per-browser.
The gardener can opt into free *foreground* browser notifications (Web
Notifications API — no VAPID/server); a high-severity frost alert then also fires
a desktop notification while the app is open. Background push (service worker +
VAPID) and email remain the documented next step.

### Seed-packet OCR scan (feature 33) · ✅ Completed

On the Seedlings tab, photograph a seed packet and the Garden Assistant's vision
model reads off crop, variety, days-to-maturity, sow timing and spacing into a
draft the gardener confirms before it's added to the seed inventory (never
auto-saved). Matches the read crop to a catalog plant so confirm = one POST to
the existing `/seeds` endpoint. Backend: `assistant.scanSeedPacket()` reuses the
vision provider plumbing + a narrow extraction prompt; `POST /api/seed-packet/scan`
(rate-limited, 503 without a key, 502 on upstream error). Frontend:
`SeedPacketScanner` + a shared `imageUtils` shrink pipeline. A clean stub like
Perenual/Assistant — friendly "not set up" state without a key.

---

## 🎉 Phase 13 complete

Proactive & knowledge is in: the variety recommender with resistance data, the
pollination & seed-starting tracker, proactive notifications, and seed-packet
OCR. **Next: Phase 14 — sourcing & reach.**

---

## Phase 14 — Sourcing & reach

### Independent GMO-free seed sourcing (feature 34) · ✅ Completed

New "Seed sources" tab: a curated directory of independent, GMO-free seed houses
— Safe Seed Pledge signatories and organic / heirloom / open-pollinated growers
(West Coast Seeds, High Mowing, Johnny's, Baker Creek, Fedco, Southern Exposure,
Adaptive, Uprising, and more) — deliberately NOT Amazon or mass-market, matching
the app's audience. Filter by region (Canada / USA) and by what you're buying;
Safe Seed Pledge and organic tags are highlighted; the budget step's shopping
list hands off here. Backend: `seed-suppliers.json` (verify-and-extend) +
`GET /api/suppliers?region=`. No fabricated affiliate links.

### Expanded climate models & hemispheres (feature 43) · ✅ Completed

New "Climate" tab: a reference for the world's main zone systems (USDA, Canadian
NRCan, RHS UK, Australian, AHS heat) with each one's basis and range, plus a
temperature converter — enter your average winter low and get the USDA zone and
the exact RHS rating (temperature-defined, so precise; the others noted as
approximate). Hemisphere handling: `zone-from-address` now detects the hemisphere
from latitude and, south of the equator, shifts the default frost dates by six
months so the growing season correctly spans the new year (verified: Christchurch
moves to spring/autumn-side frosts; Toronto unchanged). The frost-anchored engine
then works anywhere. Backend: `climate-systems.json` + `GET /api/climate-systems`
(`?minC=` converter) + `shiftMonthsMMDD`. Frontend: `ClimateView`.

### Shared / public garden page (feature 42) · ✅ Completed

A "Share (read-only)" button on each garden copies a public link containing a
random, unguessable share token; opening it renders a standalone, nav-free read-only page —
the plan, beds, and what's growing — without the owner's private data (no
budgets, soil tests, or journal notes). No router dependency: `main.jsx` branches
to `SharedGardenView` when `?share=` is present. Backend: `GET /api/share/:token`
(curated public projection, 404 when missing). **Multi-user collaboration on a
shared garden is the remaining half and waits on Phase 8 accounts** — this ships
the shareable part now.

---

## 🎉 Phase 14 complete (build-out)

Sourcing & reach is in: independent GMO-free seed sourcing, expanded climate
models with hemisphere handling, and shareable read-only garden pages. With this,
**every feature Claude proposed (30–43) is built**, except the collaboration half
of feature 42, which is gated on Phase 8 accounts. The engine's 26 Vitest checks
still pass.

**Remaining:** Phase 8 (user accounts / Supabase Auth) — and with it feature 42's
multi-user collaboration — then Phase 15 (deploy: env-var API base, Supabase
Postgres, Render + Vercel, offline mode) and Phase 16 (Capacitor + app stores).

---

## Pre-deploy hardening (before Phase 8 / Phase 15)

A round of work chosen deliberately because each piece is cheaper or safer to do
*before* accounts and deployment freeze the data model and go public.

### Seed-saving guide (feature 26) · ✅ Completed

A planned-but-unbuilt feature from the original set finally lands. The plant
detail page gains a "Saving seed" panel for the 25 main crops: difficulty
(easy/moderate/advanced, set by pollination biology), pollination type, isolation
needs, seed viability in years, whether it comes true (open-pollinated/heirloom
yes; F1 hybrids no), and a harvest/clean/dry/store how-to. An "Add saved seed"
control drops it into a garden's seed inventory, closing the plan → save →
inventory → budget loop. Backend: `seed-saving.json` merged onto the plant
endpoint (no schema change). Pairs naturally with the variety-resistance data
(heirloom = save seed; hybrid = bred-in resistance).

### Lift browser-only data into the database · ✅ Completed

Several features had stored real garden data in `localStorage` (fine for a
single-user prototype, but it wouldn't survive a new device or per-user scoping).
Promoted the durable ones to the database so accounts/sync "just work" later:
per-bed sun-hours (feature 37) and the square-foot toggle now persist on the
`GardenBed` record (`sunHours` / `squareFoot` columns); the seed-starting sowings
and hand-pollination log (feature 39) move to new `SeedSowing` / `PollinationLog`
tables with full CRUD. BedDesigner and the Seedlings view now read/write the API.
Device-level preferences (theme, units, reminder times, custom journal types)
stay local by design. Migration: `lift_local_data` (additive).

### Data export / import (backup & restore) · ✅ Completed

New "Backup" tab. Export downloads one JSON file with every bit of the gardener's
data — gardens and all nested records, seed-starting sowings, pollination logs —
plus the browser-only prefs; the shared catalog is referenced by id, not copied.
Restore is a confirmed destructive replace that wipes and recreates everything,
remapping foreign keys to fresh ids. Backend: `GET /api/export` +
`POST /api/import` (versioned, dependency-ordered). Verified with a full
round-trip — counts and frost dates preserved. (Testing caught that Season frost
dates are `String`, not `DateTime` — fixed before it could corrupt a restore.)
This is the gardener's insurance now and the migration path into accounts later.

### First-run onboarding flow · ✅ Completed

A fresh, garden-less account now opens to a short guided wizard instead of an
empty dashboard: name the garden + pick a space type, detect the hardiness zone
from an address (frost dates, hemisphere-aware, come with it), then create the
garden and this year's season in one step — ending on a "where to next?" screen.
Skippable and remembered; existing users are unaffected. Driven by an explicit
`onboardingActive` flag so the wizard survives its own success step.

---

*Future sessions will be appended here as they happen.*

---

## Supabase accounts + PostgreSQL foundation · 🚧 Active

The project is now connected to a real Supabase PostgreSQL database. The former
SQLite migration chain is preserved under `prisma/migrations-sqlite-archive`, a
clean PostgreSQL baseline and required-owner migration are applied, and the
curated catalog is live with 237 plants, 98 varieties, and 25 pest/disease
entries. User-owned tables require a Supabase user id at the database level.

Supabase Auth now covers sign-up, sign-in, sign-out, session restoration,
forgot-password email, and the recovery-link new-password screen. The Express
API verifies Supabase JWTs, defaults every non-public API route to authenticated,
and scopes gardens, beds, seasons, plantings, tasks, journals, soil tests,
seed-starting, pollination, exports, imports, sharing, weather, and assistant
context to the authenticated owner. The remaining Phase 8 gate is a live
two-account isolation test once the correct browser publishable key is installed.

Runtime hardening completed alongside the account work: predictable JSON 403s
for blocked CORS origins, database readiness checks, graceful API shutdown,
all-or-nothing backup restoration, catalog-reference validation, owner-only env
file permissions, GitHub secret scanning/push protection, and a one-command root
development script. Vite 8 vendor splitting reduced the main entry bundle from
about 569 kB to 46 kB; frontend lint/build pass and the backend suite is at 32
passing tests.

Read-only garden links can now be revoked from the garden screen; recreating a
link generates a fresh random token, so an old URL stops working immediately.
The public route was browser-tested for a safe 404, and local CORS now supports
both `localhost` and `127.0.0.1`. The API also suppresses framework disclosure
and emits basic anti-sniffing, anti-framing, and no-referrer security headers;
the frontend's no-referrer policy prevents a share token in the URL from leaking
through outbound referrers.

The plant wishlist is account-backed now instead of being trapped in one
browser. A new `WishlistPlant` table and owner-scoped API routes sync saved
plants across devices; the first authenticated load merges the old
`localStorage` stars into the account and removes that legacy copy only after
the import succeeds. Account backups now include wishlist plant ids as well.
Migration: `add_account_wishlist` (applied to Supabase).

Deployment preparation is checked into the project structure without creating
any external service yet: `render.yaml` defines the Ohio Node API, Prisma
pre-deploy migrations, initial catalog seed, readiness health check, graceful
shutdown window, and dashboard-only secrets; `frontend/vercel.json` defines the
Vite build and static security headers. `DEPLOYMENT.md` records the safe provider
order and environment-variable boundary. A GitHub Actions workflow now runs the
32 backend tests, frontend lint, and production build before Render auto-deploys
a commit. Both production dependency trees audit at zero known vulnerabilities;
currently reported advisories are limited to development-only build/test tools.

### Phase 8 account boundary · ✅ Completed

Two real Supabase accounts were created and exercised against the local API.
Each account initially saw an empty garden list, each saw only its own labeled
garden after setup, and the private terminal verifier passed both list filtering
and direct-record access attempts in both directions. The verifier uses hidden
password prompts, keeps tokens in memory, and removes its temporary records. The
two browser-created test gardens were also removed after verification. This
closes the live account-isolation gate: sign-up, sign-in, sign-out, recovery,
session restoration, API authentication, and owner authorization are working
against Supabase PostgreSQL.

### Phase 14.6–14.7 multi-user collaboration · ✅ Completed

Garden owners can now create single-use editor invitations that expire after
seven days. A recipient signs in through the existing Supabase flow, reviews
which garden is being shared, accepts the link, and sees it in My Gardens with a
clear editor badge. Editors can work with the shared garden's beds, placements,
seasons, plantings, tasks, journal, soil tests, seed inventory, weather location,
notifications, schedules, and assistant context. Changes appear for the owner
through the same PostgreSQL records.

The authorization boundary stays deliberately asymmetric. Only the owner can
delete the garden, create or revoke a public read-only link, issue invitations,
or remove collaborators. Editors can leave at any time. Removing a member
immediately blocks both garden reads and direct child-record access. Public
share tokens are hidden from collaborators.

Database migration `add_garden_collaboration` adds `GardenMember` and
short-lived `GardenInvite` records with cascading garden cleanup and unique
membership/token constraints. The migration is applied to Supabase. A pure
authorization helper now carries the owner-or-member rule through every nested
garden resource, backed by five new unit tests; the backend suite is at 37
passing tests. Frontend lint and the production build pass, the invalid-invite
state was browser-tested with no console errors, and the database-level access
smoke test passed.

Most importantly, the private two-account verifier passed the full live flow:
uninvited access denied → invitation accepted → editor change visible to the
owner → owner-only sharing/invite/delete controls denied to the editor → member
removed → garden and child-record isolation restored. The verifier keeps both
passwords hidden, never stores credentials, and cleans up its temporary garden.
