# Weekly Work Plan — Garden Planner Project

*A flexible rhythm for building the app in evening sessions, about an hour at a time, 2–3 days a week — designed to survive busy weeks, quiet weeks, and weeks where nothing happens at all.*

---

## The core idea: a queue, not a calendar

A normal schedule pins work to specific days. Miss the day and the whole plan feels broken, and broken plans get abandoned.

So this plan works differently. The project is cut into a **backlog of bite-sized sessions**, each roughly an hour, listed in order at the bottom. You don't owe any particular day — you owe *the next session in the queue, whenever you next sit down.* A good week, you pull several off the queue. A dead week, the queue simply waits. Nothing is ever "behind," because the queue has no dates on it.

This is the most important idea here: **progress is measured in sessions completed, not days attended.**

---

## The default week

Aim for **2–3 evening sessions per week**, about an hour each. Pick whichever evenings actually look free when the week starts — don't pre-commit to fixed days. On Sunday, glance ahead and mentally tag two or three "likely build nights." They're intentions, not appointments.

---

## Anatomy of a one-hour session

- **First ~5 minutes — land.** Open the project, read the last line of your build log, re-read the one session you're about to do. No code yet.
- **Middle ~50 minutes — build.** Do the one session. Just the one.
- **Last ~5 minutes — log and save.** Note what you did and where you stopped, then commit with Git.

**The golden rule: stop at a clean point.** Never end mid-thought with something half-broken. A project you can always walk away from cleanly is one you'll always come back to.

---

## Flexibility rules — for every kind of week

**A normal week (2–3 sessions).** Take the next 2–3 sessions off the backlog.

**A good week.** Pull ahead — do more if you're enjoying it. Extra sessions are savings in the bank, not pressure to keep sprinting. Stop when it stops being fun.

**A light week.** A single session counts. With only 30 minutes, do a "small chunk" — re-read upcoming sessions, read documentation, tidy the build log.

**A zero week.** Allowed, and genuinely fine. Every session ends with a commit, so the project is frozen safely the moment you step away. No penalty, no catching up — the queue waits.

**Coming back after a gap.** Your first session back is *not* a build session — it's: open the project, read your last few log notes, run the app, re-read the next backlog item, stop. Easy re-entry is what makes gaps harmless.

---

## A ten-minute weekly check-in

Once a week, ask three questions: How many sessions did I do? Am I stuck on anything? (If a session has beaten you twice, ask for help.) What do the next few sessions look like? No streaks, no guilt — just a glance at the queue.

---

## The session backlog

The project, cut into ~1-hour sessions across 12 phases. Check each off as you finish it. Finishing a phase is a real milestone.

### Phase 0 — Foundations & setup ✅ complete
- [x] 0.1 — Install Node.js, VS Code, and Git
- [x] 0.2 — Project repo, GitHub account, and Claude Code
- [x] 0.3 — React frontend skeleton (Vite)
- [x] 0.4 — Express backend skeleton
- [x] 0.5 — Connect the frontend and backend

### Phase 1 — Plant catalog & varieties
- [ ] 1.1 — Draft the vegetable catalog (core growing fields)
- [ ] 1.2 — Draft the herb and flower catalog
- [ ] 1.3 — Add botanical family and applicable task types to each plant
- [ ] 1.4 — Add care tips to every plant
- [ ] 1.5 — Build the varieties dataset (days to maturity, traits)
- [ ] 1.6 — Add cost and space-footprint data
- [ ] 1.7 — Add companion-planting relationships
- [ ] 1.8 — Install Prisma; define the Plant and Variety schema; migrate
- [ ] 1.9 — Write the seed script; load the catalog into the database
- [ ] 1.10 — Backend endpoints for plants and varieties
- [ ] 1.11 — Frontend: browse the plant catalog
- [ ] 1.12 — Frontend: plant detail page (care tips, varieties)
- [ ] 1.13 — Build the plant wishlist
- [ ] 1.14 — Add pollinator value and native-plant data to the catalog
- [ ] 1.15 — Add pest and disease reference data to the catalog
- [ ] 1.16 — Build the pest & disease reference lookup
- [ ] 1.17 — Review, test, commit

### Phase 2 — Gardens, zones & seasons
- [ ] 2.1 — Add hardiness-zone data; zone to default frost dates
- [ ] 2.2 — Schema: Garden and Season tables; migrate
- [ ] 2.3 — Backend endpoints for gardens and seasons
- [ ] 2.4 — Frontend: create a garden (name, scale/context)
- [ ] 2.5 — Frontend: set and change the hardiness zone
- [ ] 2.6 — Frontend: create a season; edit frost dates
- [ ] 2.7 — Add the budget input to season setup
- [ ] 2.8 — Build the seed inventory
- [ ] 2.9 — Support multiple gardens and switching between them
- [ ] 2.10 — Review, test, commit

### Phase 3 — The scheduling engine
- [ ] 3.1 — Plan the engine on paper
- [ ] 3.2 — Core date functions (start, transplant, sow)
- [ ] 3.3 — Harvest-window and fall-frost-deadline logic
- [ ] 3.4 — Seed-vs-seedling branching
- [ ] 3.5 — Manual date overrides
- [ ] 3.6 — Variety-aware days-to-maturity
- [ ] 3.7 — "Too late from seed / seedling rescue" logic
- [ ] 3.8 — Write automated tests (Vitest) for the engine
- [ ] 3.9 — Build the budget-curation step
- [ ] 3.10 — Running cost estimate and shopping list
- [ ] 3.11 — Crop-rotation check logic
- [ ] 3.12 — Wire the engine to the backend; test; commit

### Phase 4 — The visual schedule & calendar
- [ ] 4.1 — Design the timeline view
- [ ] 4.2 — Render plant timelines (seed, bed-prep, cultivate, transplant, harvest)
- [ ] 4.3 — Show succession plantings on the timeline
- [ ] 4.4 — Add and select plantings into a season
- [ ] 4.5 — Interactivity: adjust dates, switch seed/seedling
- [ ] 4.6 — Build the themed garden templates (pollinator, herb, salad, cut-flower)
- [ ] 4.7 — Build the apply-a-template flow
- [ ] 4.8 — Review, test, commit

### Phase 5 — Garden designer & beds
- [ ] 5.1 — Schema: GardenBed table; migrate
- [ ] 5.2 — Backend endpoints for beds
- [ ] 5.3 — Choose and set up the drag-and-drop library
- [ ] 5.4 — Build the bed/plot design canvas (to scale)
- [ ] 5.5 — Place plants on beds via drag and drop
- [ ] 5.6 — Add spacing guidance
- [ ] 5.7 — Add square-foot gardening mode
- [ ] 5.8 — Companion-planting hints in the designer
- [ ] 5.9 — Crop-rotation warnings in the designer
- [ ] 5.10 — Review, test, commit

### Phase 6 — Tasks & reminders
- [ ] 6.1 — Generate Task records from plantings
- [ ] 6.2 — Add pruning, reshaping, and taking-cuttings tasks
- [ ] 6.3 — Backend task endpoints and the done flag
- [ ] 6.4 — Build the "This Week" list
- [ ] 6.5 — Bundled .ics export with reminder times
- [ ] 6.6 — Generate fertilizing & feeding-schedule tasks
- [ ] 6.7 — Build the PDF garden-plan export
- [ ] 6.8 — Review, test, commit

### Phase 7 — Tracking & journal
- [ ] 7.1 — Schema: JournalEntry table; migrate
- [ ] 7.2 — Build the harvest log
- [ ] 7.3 — Build the spray/pesticide application log
- [ ] 7.4 — Add first-bloom records
- [ ] 7.5 — Build the photo journal (photo uploads)
- [ ] 7.6 — Build the season-history view
- [ ] 7.7 — Build soil-test tracking (pH and nutrient log)
- [ ] 7.8 — Build the fertilizer calculator
- [ ] 7.9 — Review, test, commit — **usable single-user app reached** 🎉

### Phase 8 — User accounts & login
- [ ] 8.1 — Set up the Supabase project; understand Supabase Auth
- [ ] 8.2 — Build the sign-up and login screens
- [ ] 8.3 — Connect auth to the backend; verified identity per request
- [ ] 8.4 — Scope every record to its owner
- [ ] 8.5 — Test that users can't see each other's data
- [ ] 8.6 — Review, commit

### Phase 9 — Weather intelligence
- [ ] 9.1 — Explore the Open-Meteo API; test calls
- [ ] 9.2 — Backend: fetch and cache weather
- [ ] 9.3 — Show current and forecast conditions
- [ ] 9.4 — Add frost alerts
- [ ] 9.5 — Build weather-aware watering guidance
- [ ] 9.6 — Enrich plants with photos and care info via the Perenual API
- [ ] 9.7 — Handle API failures gracefully; test; commit

### Phase 10 — Polish, design & deploy (web)
- [ ] 10.1 — Apply the earthy-green palette and base styles
- [ ] 10.2 — Polish the main screens
- [ ] 10.3 — Colour contrast and readability pass
- [ ] 10.4 — Switch the database to Supabase Postgres
- [ ] 10.5 — Deploy the backend to Render
- [ ] 10.6 — Deploy the frontend to a static host
- [ ] 10.7 — Test the live site end-to-end
- [ ] 10.8 — Add offline mode: caching and local data
- [ ] 10.9 — Add offline mode: sync when reconnected
- [ ] 10.10 — Fix deployment issues; commit — **the app is online** 🎉

### Phase 11 — Package for the app stores
- [ ] 11.1 — Add Capacitor; build the iOS and Android shells
- [ ] 11.2 — Test on a phone or emulator
- [ ] 11.3 — Create the app icon, name, and splash screen
- [ ] 11.4 — Set up the Apple and Google developer accounts
- [ ] 11.5 — Prepare the store listings (screenshots, description, privacy policy)
- [ ] 11.6 — Submit, and respond to the stores' review

**Total: 108 sessions. Completed so far: 5 (Phase 0).**

---

## What this means in calendar time

At **2–3 sessions a week**, and being honest that some weeks will be zero:

- **A usable single-user app** (through Phase 7 — catalog, gardens, schedule, designer, tasks, tracking, all working for you) is **79 sessions** — roughly **9–12 months** of real calendar time.
- **The complete app, online** (through Phase 10) is **102 sessions** — roughly **11–15 months**.
- **Published to the app stores** (through Phase 11) is all **108 sessions** — roughly **12–16 months**.

This is a bigger project than the original vegetable-planner scope — you roughly doubled it by choosing the world-class path. That's a real commitment, and the queue-not-calendar design is what makes it sustainable: you move at whatever pace your life allows, and the project waits patiently in between. To go faster, simply do more sessions in the good weeks.

---

*This plan pairs with `PROJECT_PLAN.md` (what we're building) and `BUILD_LOG.md` (the running record of each session).*
