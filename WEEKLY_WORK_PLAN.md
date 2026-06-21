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

The project, cut into ~1-hour sessions across **17 phases (0–16)**. Check each off as you finish it. Finishing a phase is a real milestone. *(Reconciled June 2026 to the expanded sixteen-phase roadmap in `PROJECT_PLAN.md`. Phase 8 — accounts — was deliberately deferred; the build continued at Phase 10, so its sessions are still open in the middle.)*

### Phase 0 — Foundations & setup ✅ complete
- [x] 0.1 — Install Node.js, VS Code, and Git
- [x] 0.2 — Project repo, GitHub account, and Claude Code
- [x] 0.3 — React frontend skeleton (Vite)
- [x] 0.4 — Express backend skeleton
- [x] 0.5 — Connect the frontend and backend

### Phase 1 — Plant catalog & varieties ✅ complete
*(1.4 care tips and 1.15–1.16 pest/disease were sourced from cooperative-extension publications rather than the Perenual API, so they shipped here, not later.)*
- [x] 1.1 — Draft the vegetable catalog (core growing fields)
- [x] 1.2 — Draft the herb and flower catalog
- [x] 1.3 — Add botanical family and applicable task types to each plant
- [x] 1.4 — Add care tips to every plant
- [x] 1.5 — Build the varieties dataset (days to maturity, traits)
- [x] 1.6 — Add cost and space-footprint data
- [x] 1.7 — Add companion-planting relationships
- [x] 1.8 — Install Prisma; define the Plant and Variety schema; migrate
- [x] 1.9 — Write the seed script; load the catalog into the database
- [x] 1.10 — Backend endpoints for plants and varieties
- [x] 1.11 — Frontend: browse the plant catalog
- [x] 1.12 — Frontend: plant detail page (care tips, varieties)
- [x] 1.13 — Build the plant wishlist
- [x] 1.14 — Add pollinator value and native-plant data to the catalog
- [x] 1.15 — Add pest and disease reference data to the catalog
- [x] 1.16 — Build the pest & disease reference lookup
- [x] 1.17 — Review, test, commit

### Phase 2 — Gardens, zones & seasons ✅ complete
- [x] 2.1 — Add hardiness-zone data; zone to default frost dates
- [x] 2.2 — Schema: Garden and Season tables; migrate
- [x] 2.3 — Backend endpoints for gardens and seasons
- [x] 2.4 — Frontend: create a garden (name, scale/context)
- [x] 2.5 — Frontend: set and change the hardiness zone
- [x] 2.6 — Frontend: create a season; edit frost dates
- [x] 2.7 — Add the budget input to season setup
- [x] 2.8 — Build the seed inventory
- [x] 2.9 — Support multiple gardens and switching between them
- [x] 2.10 — Review, test, commit

### Phase 3 — The scheduling engine ✅ complete
- [x] 3.1 — Plan the engine on paper
- [x] 3.2 — Core date functions (start, transplant, sow)
- [x] 3.3 — Harvest-window and fall-frost-deadline logic
- [x] 3.4 — Seed-vs-seedling branching
- [x] 3.5 — Manual date overrides
- [x] 3.6 — Variety-aware days-to-maturity
- [x] 3.7 — "Too late from seed / seedling rescue" logic
- [x] 3.8 — Write automated tests (Vitest) for the engine
- [x] 3.9 — Build the budget-curation step
- [x] 3.10 — Running cost estimate and shopping list
- [x] 3.11 — Crop-rotation check logic
- [x] 3.12 — Wire the engine to the backend; test; commit

### Phase 4 — The visual schedule & calendar ✅ complete
- [x] 4.1 — Design the timeline view
- [x] 4.2 — Render plant timelines (seed, bed-prep, cultivate, transplant, harvest)
- [x] 4.3 — Show succession plantings on the timeline
- [x] 4.4 — Add and select plantings into a season
- [x] 4.5 — Interactivity: adjust dates, switch seed/seedling
- [x] 4.6 — Build the themed garden templates (pollinator, herb, salad, cut-flower)
- [x] 4.7 — Build the apply-a-template flow
- [x] 4.8 — Review, test, commit

### Phase 5 — Garden designer & beds ✅ complete
- [x] 5.1 — Schema: GardenBed table; migrate
- [x] 5.2 — Backend endpoints for beds
- [x] 5.3 — Choose and set up the drag-and-drop library
- [x] 5.4 — Build the bed/plot design canvas (to scale)
- [x] 5.5 — Place plants on beds via drag and drop
- [x] 5.6 — Add spacing guidance
- [x] 5.7 — Add square-foot gardening mode
- [x] 5.8 — Companion-planting hints in the designer
- [x] 5.9 — Crop-rotation warnings in the designer
- [x] 5.10 — Review, test, commit

### Phase 6 — Tasks & reminders ✅ complete
- [x] 6.1 — Generate Task records from plantings
- [x] 6.2 — Add pruning, reshaping, and taking-cuttings tasks
- [x] 6.3 — Backend task endpoints and the done flag
- [x] 6.4 — Build the "This Week" list
- [x] 6.5 — Bundled .ics export with reminder times
- [x] 6.6 — Generate fertilizing & feeding-schedule tasks
- [x] 6.7 — Build the PDF garden-plan export
- [x] 6.8 — Review, test, commit

### Phase 7 — Tracking & journal ✅ complete
- [x] 7.1 — Schema: JournalEntry table; migrate
- [x] 7.2 — Build the harvest log
- [x] 7.3 — Build the spray/pesticide application log
- [x] 7.4 — Add first-bloom records
- [x] 7.5 — Build the photo journal (photo uploads)
- [x] 7.6 — Build the season-history view
- [x] 7.7 — Build soil-test tracking (pH and nutrient log)
- [x] 7.8 — Build the fertilizer calculator (+ three more: soil volume, pH adjuster, spacing→quantity)
- [x] 7.9 — Review, test, commit — **usable single-user app reached** 🎉

### Phase 8 — User accounts & login ⏸ deferred (needs a Supabase project)
- [ ] 8.1 — Set up the Supabase project; understand Supabase Auth
- [ ] 8.2 — Build the sign-up and login screens
- [ ] 8.3 — Connect auth to the backend; verified identity per request
- [ ] 8.4 — Scope every record to its owner
- [ ] 8.5 — Test that users can't see each other's data
- [ ] 8.6 — Review, commit

### Phase 9 — Weather intelligence ✅ complete (working sessions)
*(Plus a bonus **Garden Assistant** scoped-AI feature, stubbed like Perenual — activates when an OpenRouter key is added.)*
- [x] 9.1 — Explore the Open-Meteo API; test calls
- [x] 9.2 — Backend: fetch and cache weather
- [x] 9.3 — Show current and forecast conditions
- [x] 9.4 — Add frost alerts
- [x] 9.5 — Build weather-aware watering guidance
- [ ] 9.6 — Enrich plants with photos and care info via the Perenual API *(stubbed — awaiting a free key)*
- [x] 9.7 — Revisit Garden Tools — weather-aware calculators (watering, growing-degree days); handle API failures; test; commit

### Phase 10 — Immersive design system & UX ✅ complete
- [x] 10.1 — Theme layer: dark/light, system-following, with a toggle
- [x] 10.2 — WebGL ambient background (aurora) + reduced-motion / no-WebGL fallback
- [x] 10.3 — Ambient drift, botanical Gardenscape border, floating particles
- [x] 10.4 — Green Thumb identity: logo, favicon, glass buttons
- [x] 10.5 — Rebuild home: search, category filters, glass plant-card grid
- [x] 10.6 — framer-motion view transitions
- [x] 10.7 — Roll theming across all ten views; contrast pass
- [x] 10.8 — Reversible deletes (Undo toast)

### Phase 11 — Planning intelligence ✅ complete
- [x] 11.1 — Smart bed auto-planner (feature 30)
- [x] 11.2 — Detect hardiness zone by address (Open-Meteo archive)
- [x] 11.3 — Continuous-harvest succession schedule (feature 35)
- [x] 11.4 — "Grow what you eat" sizing (feature 36)
- [x] 11.5 — Per-bed sun mapping (feature 37)
- [x] 11.6 — Slim the nav; floating Assistant FAB

### Phase 12 — Outcomes & insight ✅ complete
- [x] 12.1 — "Today" dashboard home (feature 40)
- [x] 12.2 — Harvest yield + value forecast (feature 31)
- [x] 12.3 — Growth photo time-lapse (feature 41)

### Phase 13 — Proactive & knowledge ✅ complete (working sessions)
- [x] 13.1 — Proactive frost / sow / water alerts (feature 32) — in-app notification bell
- [ ] 13.2 — Push + email delivery wiring *(foreground browser notifications shipped; background push (VAPID service worker) + email are the next step)*
- [x] 13.3 — Variety recommender by zone, season length, space (feature 38)
- [x] 13.4 — Disease-resistance data on varieties (feature 38)
- [x] 13.5 — Pollination tracker: hand-pollination reminders (feature 39)
- [x] 13.6 — Indoor seed-starting tracker: germination by tray/cell (feature 39)
- [x] 13.7 — Seed-packet OCR import (feature 33)
- [ ] 13.8 — Review, test, commit *(pending 13.2)*

### Phase 14 — Sourcing & reach ✅ complete (working sessions)
- [x] 14.1 — Curated independent seed-house supplier directory (feature 34)
- [x] 14.2 — Shopping-list handoff (feature 34) *(affiliate links added where vendors offer them; none fabricated)*
- [x] 14.3 — Expanded climate models: NRC, RHS, Australia, AHS heat zones (feature 43)
- [x] 14.4 — Southern-Hemisphere season handling (feature 43)
- [x] 14.5 — Shared read-only public garden page (feature 42)
- [ ] 14.6 — Multi-user collaboration on a garden (feature 42) *(gated on Phase 8 accounts)*
- [ ] 14.7 — Review, test, commit — **feature-complete** 🎉 *(pending 14.6)*

### Phase 15 — Deploy (web) ⬜
- [ ] 15.1 — Make the API base URL a build-time env var
- [ ] 15.2 — Switch the database to Supabase Postgres
- [ ] 15.3 — Deploy the backend to Render
- [ ] 15.4 — Deploy the frontend to Vercel
- [ ] 15.5 — Test the live site end-to-end
- [ ] 15.6 — Offline mode: caching and local data
- [ ] 15.7 — Offline mode: sync when reconnected
- [ ] 15.8 — Fix deployment issues; commit — **the app is online** 🎉

### Phase 16 — Package for the app stores ⬜
- [ ] 16.1 — Add Capacitor; build the iOS and Android shells
- [ ] 16.2 — Test on a phone or emulator
- [ ] 16.3 — Create the app icon, name, and splash screen
- [ ] 16.4 — Set up the Apple and Google developer accounts
- [ ] 16.5 — Prepare the store listings (screenshots, description, privacy policy)
- [ ] 16.6 — Submit, and respond to the stores' review — **published** 🎉

**Total: 139 sessions. Completed: 114.** Remaining: 25 — of which 6 are the deferred Phase 8 (accounts). Every feature Claude proposed (30–43) is now built except feature 42's multi-user collaboration (gated on accounts) and feature 32's background-push/email delivery. The active frontier is **Phase 8 (accounts)**, which unblocks the last collaboration piece, then **Phase 15 (deploy)**.

---

## What this means in calendar time

At **2–3 sessions a week**, and being honest that some weeks will be zero:

- **A usable single-user app** (through Phase 7) — ✅ **reached.**
- **Feature-complete** (the full best-in-class set, features 30–43) — ✅ **reached** in single-user form; the only feature work left is feature 42's multi-user collaboration and feature 32's background-push/email, both of which want accounts/infra first.
- **The app online** (through Phase 15): **133 sessions** — the next real milestone.
- **Published to the app stores** (through Phase 16): all **139 sessions**.

The remaining 25 sessions are the final stretch: accounts, deployment, and packaging. The queue-not-calendar design is what makes it sustainable: you move at whatever pace your life allows, and the project waits patiently in between. To go faster, simply do more sessions in the good weeks. *(Phase 8 — accounts — is genuinely optional until you want multi-user; it's required before publishing, not before deploying a single-user preview.)*

---

*This plan pairs with `PROJECT_PLAN.md` (what we're building) and `BUILD_LOG.md` (the running record of each session).*
