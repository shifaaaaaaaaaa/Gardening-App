# Weekly Work Plan — Garden Planner Project

*A flexible rhythm for building the app in evening sessions, about an hour at a time, 2–3 days a week — designed to survive busy weeks, quiet weeks, and weeks where nothing happens at all.*

---

## The core idea: a queue, not a calendar

A normal schedule pins work to specific days — "Tuesday 7 PM, do X." The problem is obvious: miss Tuesday and the whole plan feels broken, and broken plans get abandoned.

So this plan works differently. The project is cut into a **backlog of bite-sized sessions**, each roughly an hour, listed in order at the bottom of this document. You don't owe any particular day. You owe *the next session in the queue, whenever you next sit down.* A good week, you pull several off the queue. A dead week, the queue simply waits — nothing is "behind," because the queue has no dates on it.

This is the single most important idea here: **progress is measured in sessions completed, not days attended.** It's also, not by accident, how real software teams track work.

---

## The default week

Aim for **2–3 evening sessions per week**, about an hour each. That's it. Pick whichever evenings actually look free when the week starts — don't pre-commit to fixed days.

A simple way to hold yourself to it without rigidity: on Sunday (or whenever your week begins), glance at the days ahead and mentally tag two or three evenings as "likely build nights." They're intentions, not appointments. If one falls through, another evening absorbs it. If none do, see the "quiet week" rule below.

At 2–3 sessions a week you finish a usable app in a few months and the whole thing comfortably within the year — see the timeline near the end.

---

## Anatomy of a one-hour session

An hour goes further when it has a shape. Use this one:

- **First ~5 minutes — land.** Open the project, read the last line of your session log (below), and re-read the one session you're about to do from the backlog. No code yet. This is just remembering where you are.
- **Middle ~50 minutes — build.** Do the one session. Just the one. If you finish early, either stop or peek at the next one — your choice.
- **Last ~5 minutes — log and save.** Write one or two sentences in your session log: what you did, and crucially *where you stopped and what's next.* Then save your work with Git (a "commit"). This is the habit that lets a quiet stretch never cost you anything.

Keep the session log as a plain section at the top of this file, or a separate note — whatever you'll actually keep up. It exists for one reason: so that returning after a gap takes thirty seconds, not half an evening.

**The golden rule: stop at a clean point.** Never end a session mid-thought with something half-broken. If the hour is nearly up and you're in the middle of something, spend the last few minutes getting back to a working state and writing down the half-finished idea. A project you can always walk away from cleanly is a project you'll always come back to.

---

## Flexibility rules — for every kind of week

**A normal week (2–3 sessions).** Take the next 2–3 sessions off the backlog. Done.

**A good week (you have extra time or energy).** Pull ahead — do 4, 5, even 6 sessions if you're enjoying it. Two cautions, though. First, don't burn out the appetite: if a session stops being fun, stop for the night even if the hour isn't up. Second, getting ahead doesn't mean you can skip *next* week — it just means next week's quiet stretch is already covered. Think of extra sessions as savings in the bank, not pressure to keep sprinting.

**A light week (one session, or only half an hour).** A single session still counts. If you only have 30 minutes, do a "small chunk" instead of a build session: re-read the upcoming backlog items, read a bit of documentation for what's coming, tidy your session log, or just review what you built last time. Momentum is partly mechanical — touching the project at all keeps it warm.

**A zero week (no time at all).** This is allowed. It is genuinely fine. Because every session ends with a Git commit and a log note, the project is frozen in a safe, working state the moment you step away — for a week, a month, the middle of summer when the actual garden needs you. Nothing decays. There is no penalty and no catching up to do. The queue waits.

**Coming back after a gap — the re-entry ritual.** Returning is where projects die, so make it a non-event. Your first session back is *not* a build session. It's: open the project, read your last few log notes, run the app to see it still works, re-read the next backlog item, and stop. That whole session can be just "remember where I was." The next time you sit down, you build. Re-entry being easy is what makes gaps harmless.

---

## A ten-minute weekly check-in

Once a week — fold it into the start of a session, don't make it a separate chore — ask yourself three questions: *How many sessions did I do?* (just noticing, not judging) *Am I stuck on anything?* (if a session has defeated you twice, that's the signal to ask for help rather than grind) *What does the next handful of sessions look like?* (a quick glance down the backlog).

That's the whole accountability system. No streaks to break, no guilt — just a gentle weekly look at the queue.

---

## The session backlog

The project, cut into ~1-hour sessions, in order. Check each off as you finish it. Take the next 2–3 each week. Each group is one phase from the main project plan; finishing a group is a real milestone worth a pause to enjoy.

### Phase 0 — Foundations & setup
- [ ] 0.1 — Install Node.js, VS Code, and Git; confirm each one runs
- [ ] 0.2 — Set up Claude Code (optional); create the project folder; make the first Git repo and push to GitHub
- [ ] 0.3 — Create the React frontend skeleton with Vite; get it running in the browser
- [ ] 0.4 — Create the Express backend skeleton; get it running
- [ ] 0.5 — Connect the two: a "hello" message from server to browser; commit

### Phase 1 — The vegetable catalog
- [ ] 1.1 — Draft the starter vegetable dataset (the 16 crops and their fields)
- [ ] 1.2 — Add cost and space-footprint data to each crop
- [ ] 1.3 — Install Prisma; understand what the schema file is for
- [ ] 1.4 — Define the Vegetable and User tables; run the first database migration
- [ ] 1.5 — Write the seed script; load the catalog into the database
- [ ] 1.6 — Add companion-planting relationships (good/avoid pairs) to the catalog
- [ ] 1.7 — Build a backend endpoint that returns all vegetables
- [ ] 1.8 — Build a frontend page that lists every vegetable; commit

### Phase 2 — Seasons, garden profile & frost dates
- [ ] 2.1 — Add the Season table to the schema; migrate
- [ ] 2.2 — Build backend endpoints to create and read a season
- [ ] 2.3 — Build the "create 2026 season" form with default Toronto frost dates
- [ ] 2.4 — Let the user edit the frost dates
- [ ] 2.5 — Add the budget-range and garden-size inputs to season setup
- [ ] 2.6 — Build the seed inventory: log seed packets you already own
- [ ] 2.7 — Review, test, commit

### Phase 3 — Scheduling engine, calendar & curation
- [ ] 3.1 — Plan the engine on paper: its inputs, outputs, and the date math
- [ ] 3.2 — Write the core date functions (start-indoors, transplant, direct-sow)
- [ ] 3.3 — Add harvest-window and fall-frost-deadline logic
- [ ] 3.4 — Add the seed-vs-seedling branching
- [ ] 3.5 — Add manual date-override handling
- [ ] 3.6 — Write automated tests (Vitest) for the engine
- [ ] 3.7 — Add the "too late from seed / seedling rescue" logic; test it
- [ ] 3.8 — Build the curation step (filter and rank crops by budget and size)
- [ ] 3.9 — Add the running cost estimate
- [ ] 3.10 — Generate the shopping list (planned crops minus seeds you own)
- [ ] 3.11 — Build the calendar / timeline view in the frontend
- [ ] 3.12 — Wire it together, test end-to-end, commit

### Phase 4 — Garden beds & spacing
- [ ] 4.1 — Add the GardenBed table; migrate
- [ ] 4.2 — Build backend endpoints for beds
- [ ] 4.3 — Build the add/edit-beds UI
- [ ] 4.4 — Let plantings be assigned to beds
- [ ] 4.5 — Add spacing guidance (how many plants fit a bed)
- [ ] 4.6 — Surface companion-planting hints when assigning crops to beds
- [ ] 4.7 — Test, commit

### Phase 5 — Tasks, succession & calendar export
- [ ] 5.1 — Generate Task records from plantings
- [ ] 5.2 — Build task endpoints and the "done" flag
- [ ] 5.3 — Build the "This Week" to-do list
- [ ] 5.4 — Write the succession-planting logic
- [ ] 5.5 — Show succession plantings in the UI
- [ ] 5.6 — Build the bundled .ics export with reminder-time settings
- [ ] 5.7 — Build the harvest log: record date & quantity harvested per planting
- [ ] 5.8 — Test, commit — **minimum useful app reached** 🎉

### Phase 6 — User accounts & login
- [ ] 6.1 — Set up the Supabase project; understand Supabase Auth
- [ ] 6.2 — Build the sign-up and login screens
- [ ] 6.3 — Connect auth to the backend so each request has a verified identity
- [ ] 6.4 — Scope every record to its owner
- [ ] 6.5 — Test that one user can never see another's data
- [ ] 6.6 — Review, commit

### Phase 7 — Weather integration
- [ ] 7.1 — Explore the Open-Meteo API; make a test call
- [ ] 7.2 — Build backend code to fetch and cache weather
- [ ] 7.3 — Show current and forecast conditions in the UI
- [ ] 7.4 — Let weather refine and flag the recommendations
- [ ] 7.5 — Handle an API failure gracefully; test; commit

### Phase 8 — Polish, design & deploy (web)
- [ ] 8.1 — Apply the earthy-green palette and base styles
- [ ] 8.2 — Polish the main screens
- [ ] 8.3 — Check colour contrast and readability
- [ ] 8.4 — Switch the database to Supabase Postgres
- [ ] 8.5 — Build the photo journal: attach photos to plantings (Supabase storage)
- [ ] 8.6 — Build the season-history / journal view
- [ ] 8.7 — Deploy the backend to Render
- [ ] 8.8 — Deploy the frontend to a static host
- [ ] 8.9 — Test the live site end-to-end
- [ ] 8.10 — Fix deployment issues; commit — **the app is online** 🎉

### Phase 9 — Package for the app stores
- [ ] 9.1 — Add Capacitor; build the iOS and Android shells
- [ ] 9.2 — Test on a phone or emulator
- [ ] 9.3 — Create the app icon, name, and splash screen
- [ ] 9.4 — Set up the Apple and Google developer accounts
- [ ] 9.5 — Prepare the store listings (screenshots, description, privacy policy)
- [ ] 9.6 — Submit, and respond to the stores' review

**Total: 74 sessions.**

---

## What this means in calendar time

At **2–3 sessions a week**, and being honest that some weeks will be zero:

- **The minimum useful app** (through Phase 5 — calendar, beds, tasks, export, harvest log, all working for you) is **47 sessions**. That's roughly **5–6 months** of real calendar time, off-weeks included.
- **The complete app, online** (through Phase 8) is **68 sessions** — roughly **7–10 months**.
- **Published to the app stores** (through Phase 9) is all **74 sessions** — roughly **9–11 months**.

A note worth saying plainly: the 2026 growing season is already underway, so this app won't be what plans your 2026 garden from scratch. That's fine and was always likely. What you *can* do is test it against the back half of 2026 — late-season and succession plantings — and have it fully, comfortably ready to plan your **2027** garden from the first seed. The build itself is the goal this year; the harvest it plans is next year's.

If you'd like to go faster, the lever is simply doing more sessions in the good weeks — the queue doesn't care how fast you empty it, only that you keep taking from the top.

---

*This plan pairs with `PROJECT_PLAN.md`, which describes what we're building and why. This document is only about the rhythm of building it. Adjust any of it freely — the one part to keep is the habit of ending every session at a clean, committed, logged stopping point.*
