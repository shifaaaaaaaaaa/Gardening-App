# Garden Planner — Project Plan

*A web app — later a mobile app — that plans and schedules a garden for any gardener: vegetables, herbs and flowers; balcony containers through to homesteads; any hardiness zone. Built to be a best-in-class garden-planning app, reusable every growing year, and designed so building it teaches you full-stack development.*

Prepared for: Rondo · Home garden: Toronto, Ontario · First target season: 2026
Goal: a polished web app, then a mobile app published to the Apple App Store and Google Play.

---

## 1. The vision

A gardener tells the app two things: what they want to grow, and where they garden — the type and scale of their space, and their hardiness zone. From there the app does the planning for them.

It knows hardiness zones and the frost dates that come with them; it knows how every plant in its catalog behaves — when to start it, how it tolerates cold, how long it takes to mature, when it wants pruning or can be propagated from cuttings. It turns that into a **personal visual schedule**: when to start seeds, prepare beds, cultivate, transplant, harvest, prune, and take cuttings. It surfaces a weekly task list, adapts its watering advice to the actual weather, and lets the gardener export everything to their calendar.

The app is built around a **garden** and a **season**, so it works year after year and place after place: a gardener can keep a balcony of containers and a community-garden plot, plan each one for 2026, and start fresh in 2027 with the catalog and layouts carried over. Change the hardiness zone — moving, or just gardening somewhere new — and the whole schedule recalculates.

It supports **multiple users**, because the goal is to publish it for gardeners everywhere. And the design goal is focused excellence: not to do everything, but to be the best *planning* app a gardener can use — broader than a vegetable planner, sharper than the competition.

---

## 2. What the app does — features

1. **Plant catalog** — a comprehensive catalog of vegetables, herbs, and flowers, each with named varieties.
2. **Care tips** — practical, plant-specific growing guidance attached to every plant.
3. **Visual planting schedule** — a timeline showing, for each plant, when to start seeds, prep beds, cultivate, transplant, and harvest.
4. **Planting calendar & dates** — exact dates computed from the garden's zone-based frost dates and each plant's timing; supports growing from seed or from a purchased seedling, and manual date overrides.
5. **Budget & garden-size curation** — enter a budget range and garden scale; the app curates plant suggestions, estimates cost, and builds a shopping list.
6. **Garden designer** — a drag-and-drop layout tool for designing beds and plots to scale, placing plants, with spacing guidance and an optional square-foot-gardening mode.
7. **Multiple gardens & scales** — support for balcony and patio containers, raised beds, allotments, community-garden plots, and homesteads; the app adapts spacing, quantities, and advice to the scale.
8. **Hardiness-zone flexibility** — set or change the zone (e.g. 6a ↔ 4b) and the entire schedule recalculates around it.
9. **Companion planting guidance** — flags which plants grow well together and which to keep apart, used in the garden designer.
10. **Crop rotation tracking** — warns when a plant family would repeat in a bed it grew in recently.
11. **Tasks & reminders** — a "This Week" list covering planting tasks plus pruning, reshaping, and taking cuttings; bundled `.ics` calendar export with chosen reminder times.
12. **Weather intelligence** — current and forecast weather, frost alerts, and weather-aware watering guidance ("hot and sunny — water again"; "heavy rain — skip it").
13. **Tracking & journal** — a harvest log, a pesticide/spray-application log, first-bloom dates, a photo journal, and a season-by-season history.
14. **Seed inventory** — track the seeds already owned so the budget and shopping list count only what's still needed.
15. **Plant wishlist & collection** — save plants to try and build a personal collection.
16. **User accounts** — each gardener signs up and sees only their own gardens and data.
17. **Year-over-year reuse** — each year is a new season; catalog, gardens, and layouts persist.
18. **Fertilizing & feeding schedule** — recurring feed reminders tailored to each plant.
19. **Soil tracking & fertilizer calculator** — log soil tests over time and calculate amendment amounts.
20. **Pest & disease reference library** — a searchable, curated knowledge base of plant problems and treatments (reference text, not photo diagnosis).
21. **Themed garden templates** — pre-built starting plans (pollinator garden, herb garden, salad garden, cut-flower bed).
22. **PDF garden-plan export** — a printable, shareable PDF with the garden diagram, plant list, and shopping list.
23. **Pollinator & native-plant data** — each plant's pollinator and wildlife value, with a native-plant filter.
24. **Offline mode** — full use of the app without an internet connection.
25. **Mobile app (later)** — once the web app is complete and tested, it is packaged for the App Store and Google Play.
26. **Seed-saving guide** — for each plant, shows whether it is a good candidate for saving seed (open-pollinated and heirloom varieties come true from saved seed; F1 hybrids do not), and gives step-by-step guidance on how to harvest, clean, dry, and store the seed for the next year. Saved seed then flows into the seed inventory, closing the loop with the budget and shopping list.
27. **Units & measurement localization** — all measurements are stored internally in one canonical metric system (centimetres, °C) but displayed in the gardener's preferred units: metric (cm, °C) or imperial (inches/feet, °F). The default is inferred from the device's locale and can be changed in settings. The preference applies everywhere measurements appear — plant spacing, bed and garden dimensions, hardiness-zone temperatures, and weather.
28. **Freeform bed shapes** (future enhancement) — beyond rectangular beds, support irregular plot shapes such as L-shaped, triangular, or curved-border beds with shape-drawing tools, so a gardener with an oddly shaped plot can represent it exactly rather than approximating it with several rectangles.
29. **Garden Assistant (scoped AI agent)** — a conversational assistant, built on an open-source vision/chat LLM reached through a swappable provider (OpenRouter free tier by default; local Ollama supported), that does three things: (a) answers general gardening questions, (b) diagnoses likely plant diseases, pests, and disorders from a user-uploaded photo (advisory only — always pointing to a local extension service for confirmation), and (c) is *app-aware* — it knows the app's own features and the gardener's own gardens/seasons/plantings, so it can give personalized answers and point to the right screen. The agent is deliberately **scoped to gardening only** by its system prompt, **rate-limited** (a per-user daily cap plus a global hourly ceiling to protect the free-tier quota), and **integrated** with the existing pest/disease Reference library and the photo journal. A **developer feedback loop** captures every reasonable question the agent can't confidently answer into a review list, so the app can be improved over time. Built as a clean stub that activates the moment an API key is added — no key, no breakage.

30. **Smart bed auto-planner** — given a bed, goals, and budget, auto-generates an optimal planting layout that respects spacing, companion relationships, the bed's crop-rotation history, and its actual sun exposure. The headline differentiator: it turns the app's existing catalog/companion/rotation/spacing data into a finished plan, not just guidance.
31. **Yield & harvest forecasting** — estimates expected yield (kg/lb) per crop from spacing and variety, projects a week-by-week harvest calendar across the season, and a value/ROI dashboard ("$ grown vs. spent", cost-per-kg, best performers) that refines against the journal's actual harvest logs over seasons.
32. **Proactive notifications** — push and email alerts derived from the existing task + weather engines: "frost tonight — cover beds", "start tomatoes indoors this week", "water today". Makes the planner reach out rather than wait to be opened; the on-frost alert lists exactly which beds/plants to protect.
33. **Seed-packet OCR scan** — photograph a seed packet to auto-add it to the seed inventory with variety, days-to-maturity, and sow timing pre-filled, reusing the Garden Assistant's vision pipeline.
34. **In-app seed & supply sourcing** — order seeds and gardening supplies from within the app, sourced *only* from independent, GMO-free seed houses (e.g. West Coast Seeds; Safe Seed Pledge signatories such as Baker Creek, High Mowing Organic Seeds, Hudson Valley Seed Co., Adaptive Seeds, Uprising Seeds), chosen for region and ethos — deliberately **not** Amazon or mass-market chains. The shopping list (feature 5) maps each item to a recommended independent supplier. MVP: a curated, vetted supplier directory with shopping-list handoff and affiliate links where vendors offer them. Upgrade path: a true in-app cart via the Shopify Storefront API for the many seed houses that run on Shopify. This closes the loop from plan → shopping list → owned seed (feature 14) and reinforces the app's sustainability-first identity.
35. **Continuous-harvest succession planner** — beyond *showing* succession crops (feature 3), this actively designs a re-sowing schedule that keeps a bed producing all season ("keep me in salad May–October"), spacing the sowings to the plant's interval and stopping before fall frost.
36. **"Grow what you eat" sizing** — enter the household's typical weekly consumption of a crop and the planner computes how many plants/beds to grow for that level of self-sufficiency, feeding the budget and shopping list.
37. **Sun/shade mapping per bed** — log a bed's *actual* observed sun-hours through the day and season (deepening the current sun-exposure label), then recommend or flag plants by each bed's real light.
38. **Variety recommender & disease-resistance data** — recommend the best varieties for the gardener's zone, season length, and space, and record disease-resistance codes (e.g. VFN) on the variety record so the recommender and the pest/disease reference can use them.
39. **Pollination & seed-starting tracker** — hand-pollination reminders for crops that need them (e.g. squash), plus an indoor seed-starting tracker that records germination by tray/cell and germination rates over time.
40. **Dashboard / "Today" home screen** — a landing hub that pulls together today's weather, today's and this week's tasks, active frost/watering alerts, and recent journal activity in one glance, so opening the app answers "what do I do today?".
41. **Growth photo time-lapse** — stitch a plant's or bed's dated journal photos (feature 13) into a scrubbable growth timeline / time-lapse.
42. **Shared gardens & collaboration** — a read-only public garden page to share a plan, plus multi-user collaboration on a single garden (family plots, community-garden teams), building on the per-user accounts of feature 16.
43. **Expanded climate models & hemispheres** — support climate/zone systems beyond USDA — Canada's NRC zones, UK RHS, Australian zones, and AHS *heat* zones — and full Southern-Hemisphere season handling, so the app's frost-anchored engine works correctly anywhere in the world.

*Deliberately out of scope (your decision): photo **plant identification** (naming an unknown plant from a photo) — that belongs to a different category of app and is best treated as a separate project later. Note: photo **disease/pest diagnosis** was originally out of scope too, but was brought in deliberately as feature 29 above via the scoped Garden Assistant.*

---

## 3. The gardening concepts the app encodes

**Hardiness zones and frost dates.** A *hardiness zone* (Toronto is roughly 6b/7a) summarises a location's climate; from it come the two dates that anchor all planning — the average *last spring frost* and *first fall frost*. The frost-free window between them is the growing season. Toronto's normals put last frost near April 20 and first frost in late October, though cautious gardeners wait until mid-May for tender crops. The app derives default frost dates from the chosen zone, lets the gardener adjust them, and refines them with live weather.

**Frost tolerance.** Plants are *hardy*, *half-hardy*, or *tender* — this decides whether they go out before or after the last frost.

**Days to maturity.** Days from planting to first harvest; varies widely *by variety*, so it lives on the variety record.

**Start methods.** A plant may be started indoors and transplanted, sown directly, or bought as an established seedling — and a too-late seed start can often still be rescued by buying a seedling.

**Hardening off.** The ~7–10 day acclimation of indoor seedlings before transplanting — its own scheduled task.

**Succession planting.** Re-sowing fast crops at intervals so a bed is never idle and harvests are continuous.

**Companion planting.** Which plants help or hinder each other as neighbours.

**Crop rotation.** Avoiding planting the same botanical *family* in the same bed year after year, which depletes soil and invites disease — tracked across seasons.

**Garden scale.** A balcony of pots and a homestead field are planned differently — spacing, quantities, and advice all flex with the scale of the space.

---

## 4. How we'll work together — the teaching approach

This project is meant to leave you with a transferable skill, so *how* we build matters.

Every step gets a three-part explanation: *what* we're doing, *why*, and the **transferable concept** behind it that applies beyond this app. We name patterns out loud — REST APIs, database migrations, component state — so you build real vocabulary. We work in small, working slices: each session ends with something you can open and use. Where it's reasonable, you type the code and run the commands while I explain; I review and we fix mistakes together, treating debugging as a core skill rather than an interruption. At the end of each session I log what was done and what was learned. Section 12 maps each phase to the skill it teaches.

You'll work in the VS Code editor, and you can use Claude Code — Anthropic's command-line assistant — as an AI pair programmer in your terminal.

---

## 5. The technology stack

**Language: JavaScript** — one language across the whole app; we start with plain JavaScript, with TypeScript as a later upgrade.

**Frontend: React (with Vite)** — the most widely documented UI library; Vite runs the app locally with instant reload.

**Mobile: Capacitor (later)** — wraps the finished React web app into iOS and Android apps with no rewrite.

**Garden designer: a drag-and-drop library** — the visual layout tool will use a well-supported React drag-and-drop library (chosen when we reach Phase 5).

**Styling: plain CSS** — in the earthy-green palette of section 14.

**Backend: Node.js + Express** — JavaScript on the server; Express defines the REST API.

**Database & auth: Supabase (Postgres) with Prisma** — Supabase gives a free Postgres database, authentication, and file storage (for journal photos) in one service; Prisma models the data and keeps the local-to-hosted database switch painless. We develop locally against SQLite.

**Weather: Open-Meteo API** — free for non-commercial use, no key; powers frost alerts and weather-aware watering.

**Plant enrichment: Perenual API** — free tier; supplies photos and general care information to enrich the curated catalog. Optional garnish, not the backbone.

**Calendar export: the `ics` library.** **Version control: Git + GitHub.** **Hosting (later): free tiers** — static host for the frontend, Render for the backend, Supabase for data.

---

## 6. How the pieces fit together (architecture)

```
   Browser / mobile app  ──HTTP──▶  Server (Node + Express)  ──Prisma──▶  Supabase
   React UI              ◀──JSON──  - REST API                            Postgres + Auth
   - schedule, designer,            - the scheduling engine                + file storage
     calendar, journal              - calls Open-Meteo & Perenual
```

The React app calls the server's REST API; the server runs the **scheduling engine**, reads and writes the database through Prisma, and calls Open-Meteo and Perenual. Sign-in goes through Supabase Auth so each request has a verified identity. The same architecture serves the website and, later, the Capacitor mobile app.

The scheduling engine is the heart of the project: pure functions that, given a plant, a variety, and a garden's zone-based frost dates, return every relevant date. Pure functions are easy to test exhaustively — which is why the engine is built this way.

---

## 7. The data model

Thirteen core record types.

**User** — a gardener: email, credentials (handled by Supabase Auth), display name.

**Plant (the catalog)** — one record per plant *type*. Category (vegetable / herb / flower), botanical family (for rotation), frost tolerance, start method, weeks-to-start-indoors and transplant/direct-sow timing relative to last frost, plant spacing, space footprint, sun needs, succession suitability and interval, approximate cost, equipment needs (trellis, cage), companion plants, which task types apply (e.g. pruning, cuttings), care tips, feeding needs, common pests and diseases, pollinator and wildlife value, whether it is native to the region, and notes.

**Variety** — a specific cultivar of a Plant ("Sungold" under Tomato). Inherits the plant's behaviour but carries its own days-to-maturity and variety-specific traits (e.g. determinate/indeterminate, fruit size, colour).

**Garden** — a place the user gardens: name, scale/context (balcony, patio containers, raised beds, allotment, community-garden plot, homestead), hardiness zone, and location. A user may have several.

**Season** — one per garden per year: the year, last- and first-frost dates (derived from the garden's zone, adjustable), budget range, notes.

**GardenBed** — beds, containers, or areas within a garden: dimensions and position (for the drag-and-drop designer), sun exposure, notes.

**Planting** — the central record: which plant and variety, which garden, season, and bed; source (seed or purchased seedling); the computed dates; manual overrides; status; succession round; notes.

**Task** — derived from plantings: start seeds, harden off, transplant, direct-sow, prune, reshape, take cuttings, first harvest. Each has a date, label, link to its planting, and a done flag. Powers the "This Week" list and calendar export.

**JournalEntry** — a dated record under a planting or garden: type (harvest, spray/pesticide application, first bloom, watering, photo, note), date, details, and an optional photo. Builds the harvest log, spray log, bloom records, and photo journal.

**SeedInventory** — seeds the user already owns: plant/variety, quantity, year acquired. Subtracted from what a season needs.

**WishlistItem** — a plant the user wants to try; together these form a personal collection.

**SoilLog** — a dated soil record for a garden or bed: pH, nutrient readings, and amendments applied. Feeds the fertilizer calculator.

**GardenTemplate** — a pre-built starting plan (pollinator garden, herb garden, salad garden, cut-flower bed): a curated set of plants a user can apply to a garden as a starting point.

Crop rotation needs no new record — it's a check over past Plantings (which family grew in which bed, which year).

---

## 8. Where the planting dates come from

Three layers. **Zone & frost dates:** the garden's hardiness zone seeds default last- and first-frost dates, which the gardener can override and which anchor every calculation. **Almanac-style timing rules:** each plant stores its timing *relative to the last frost* ("start 6 weeks before last frost"), which the engine turns into real dates. **Live weather:** Open-Meteo refines and flags recommendations — a warm spring nudges dates earlier, a forecast cold snap flags a risky transplant, recent rain or heat adjusts watering advice. Frost and almanac rules are the backbone; weather only refines, so an outage never breaks the schedule. The app always shows *why* it picked a date.

---

## 9. The build plan — phases

Phase 0 is complete. The remaining phases each end with something usable and teach a specific skill.

**Phase 0 — Foundations & setup.** ✅ Complete. Toolchain, Git/GitHub, React frontend, Express backend, the two connected.

**Phase 1 — Plant catalog & varieties.** Build the comprehensive curated dataset (vegetables, herbs, flowers) with varieties, care tips, and families; set up the database with Prisma; seed it; build catalog-browsing pages and the plant wishlist.

**Phase 2 — Gardens, zones & seasons.** Hardiness-zone support with zone-derived frost dates; multiple gardens, each with a scale/context; per-garden seasons; budget input; seed inventory.

**Phase 3 — The scheduling engine.** The pure-function engine: planting dates for seed and seedling, manual overrides, the "too late from seed" logic, budget curation, shopping list, and crop-rotation checks — with thorough automated tests.

**Phase 4 — The visual schedule & calendar.** The timeline view — start seeds, prep beds, cultivate, transplant, harvest — plus succession plantings shown across the season.

**Phase 5 — Garden designer & beds.** The drag-and-drop layout tool: design beds and plots to scale, place plants, with spacing guidance, square-foot mode, companion-planting hints, and rotation warnings.

**Phase 6 — Tasks & reminders.** Generate all task types (planting, pruning, reshaping, cuttings); the "This Week" list; bundled `.ics` export.

**Phase 7 — Tracking & journal.** Harvest log, spray/pesticide log, first-bloom records, photo journal, and the season-history view.

**Phase 8 — User accounts & login.** Sign-up, login, and per-user data scoping via Supabase Auth.

**Phase 9 — Weather intelligence.** Open-Meteo integration; current and forecast conditions; frost alerts; weather-aware watering guidance; Perenual enrichment for photos and care info.

**Phase 10 — Immersive design system & UX.** The look-and-feel overhaul of section 14: a theming layer (dark + light, auto-following the system, with a toggle), the earthy-ethereal "moonlit night-garden" palette, glassmorphism components, a GPU-accelerated WebGL ambient background, and spring-physics motion/micro-interactions — held to the performance, accessibility, and offline guardrails. (This replaces the old "apply the earthy-green design" step and grows it substantially.)

**Phase 11 — Planning intelligence.** The smart bed auto-planner (feature 30), the continuous-harvest succession planner (35), "grow what you eat" sizing (36), and per-bed sun/shade mapping (37).

**Phase 12 — Outcomes & insight.** Yield + harvest-by-week forecasting and the value/ROI dashboard (31), the "Today" home dashboard (40), and the growth photo time-lapse (41).

**Phase 13 — Proactive & knowledge.** Push/email notifications (32), the variety recommender with disease-resistance data (38), the pollination & seed-starting tracker (39), and seed-packet OCR import (33).

**Phase 14 — Sourcing & reach.** In-app sourcing from independent GMO-free seed houses (34), expanded climate models and Southern-Hemisphere support (43), and shared gardens with multi-user collaboration (42).

**Phase 15 — Deploy (web).** Make the API base URL configurable, switch the database to Supabase Postgres, deploy the backend to Render and the frontend to Vercel, and verify the live site end-to-end. (This is the deployment half of the original Phase 10.)

**Phase 16 — Package for the app stores.** Wrap with Capacitor, set up developer accounts, submit to the App Store and Google Play.

A usable single-user app arrives around the end of Phase 7; Phase 8 makes it multi-user; Phase 9 (done) made it weather-smart. By decision (June 2026) the full best-in-class feature set (features 30–43) and the immersive design overhaul are now built **before** deployment, so Phases 10–14 precede going online (Phase 15) and publishing (Phase 16).

**Scope honesty.** This is a major, deliberate expansion. The original plan was ~108 one-hour sessions; Phases 10–14 plus the immersive UX roughly add another large block on top — realistically many additional months at the 2–3-sessions-a-week pace. That is a fine choice for a best-in-class goal, but it should be a conscious one: each of these phases (especially the auto-planner, forecasting, notifications, and the WebGL/motion overhaul) is a substantial feature in its own right. The weekly work plan will be re-expanded into one-hour sessions to match.

---

## 10. Testing strategy

Testing is built in from the start. The scheduling engine — pure functions — is covered by automated tests (Vitest): correct dates for seed and seedling starts, hardy crops dated before last frost, too-late plantings flagged, zone changes recalculating correctly, rotation conflicts detected. A "golden" cross-check compares output against published almanac guidance for known plants. Edge cases get explicit tests: zone switches, manual overrides, succession past first frost, over-planted beds, and — once accounts exist — that no user can see another's data. A written manual checklist runs before each phase is called done. The real test is using it for your 2026 garden. Before deploying and before publishing, an independent review pass covers the engine, the data, and the account-security boundary.

---

## 11. Reuse — every year, every garden

The **Garden** and **Season** records make reuse automatic. The plant catalog, gardens, and bed layouts persist; each spring you start a new season per garden and the dates recalculate. Past seasons stay viewable. Because the hardiness zone lives on the garden, moving or gardening somewhere new is just a zone change — the whole schedule adapts, no code changes ever.

---

## 12. What you'll learn — the skill map

Phase 0 — the developer toolchain and Git. Phase 1 — databases and data modeling. Phase 2 — relationships between records, forms, and derived configuration. Phase 3 — clear logic, pure functions, testing, and filtering/ranking against constraints. Phase 4 — building data-rich interactive views. Phase 5 — complex interactive UI (drag and drop). Phase 6 — deriving data and generating file formats. Phase 7 — file uploads and media. Phase 8 — authentication and authorization. Phase 9 — integrating third-party APIs and handling failure. Phase 10 — design systems and deployment. Phase 11 — mobile packaging and the app-store release process. By the end you'll have built — and understood — a complete, published full-stack application.

---

## 13. Cost — keeping it free

The software is all free, open-source (React, Node, Express, Vite, Prisma, Capacitor, the drag-and-drop and `ics` libraries, Git, VS Code). GitHub is free, including private repos. Open-Meteo (weather) and Perenual (plant enrichment) both have free tiers sufficient for this app. Supabase's free plan covers the database, authentication, and photo storage. Hosting uses free tiers — a static host for the frontend, Render for the backend; the honest trade-offs (a Render cold-start delay, a Supabase pause after inactivity) are minor for personal use. The only unavoidable costs come at Phase 11, set by the app stores: the Apple Developer Program (~US$99/year) and a one-time Google Play registration (US$25). Everything before publishing costs $0.

---

## 14. Design direction — earthy, organic, green

A natural-green palette — deep leafy green for primary actions, soft sage for panels — warmed with earth tones (terracotta, clay, bark brown) on a warm off-white "paper" background. Clean, friendly typography; generous spacing; rounded corners, soft shadows, simple line-style plant icons. Text contrast is checked deliberately, since earthy palettes are easy to make beautiful but easy to make hard to read.

**Elevated direction (settled).** The look is *earthy but ethereal and other-worldly* — a "moonlit night-garden": deep loam/forest-charcoal backgrounds with bioluminescent accents (moss-glow green, moonlit sage, dewy aqua), **glassmorphism** (frosted translucent panels and buttons with luminous 1px borders), and **both a dark and a light theme that auto-follow the system setting**, with a manual toggle (mirroring the existing Units toggle). The UX target is **cinematic and immersive — "Unreal-Engine-like" within web limits**: a GPU-accelerated WebGL ambient background (soft aurora / drifting particles / depth), subtle parallax and 3D tilt on cards, spring-physics motion and micro-interactions (a motion library such as Framer Motion), and layered lighting/shadow for real depth. *Honest constraints:* this is a 2D web/mobile app, not a real-time game engine, so "Unreal-like" means cinematic depth, lighting, and motion — not literal 3D-world rendering. Every effect is held to three guardrails: **performance** (must stay smooth on a mid-range phone), **accessibility** (`prefers-reduced-motion` is honored; contrast is checked), and the **offline goal** (no blocking on network assets or web fonts). The whole aesthetic is built for the audience below.

---

## 15. Decisions — settled and open

**Settled:** a best-in-class garden *planner*; all plant types (vegetables, herbs, flowers); all garden scales (balcony to homestead); hardiness-zone flexibility; the full feature set in section 2 (now features 1–43); curated catalog with API enrichment; multi-user; an eventual App Store / Play Store release; free-tier-first. Photo **disease/pest diagnosis** is now in scope via the scoped Garden Assistant (feature 29); photo **plant identification** remains deliberately excluded for now.

*Decisions added June 2026:*
- **Target audience & brand.** Built for the *crunchy, Patagonia-type* gardener: sustainability-first, organic and regenerative, heirloom/open-pollinated and native-leaning, GMO-free, and pointedly anti-mass-market. This shapes the voice, the defaults (organic treatments, native and pollinator emphasis, seed-saving), and the curated independent sourcing of feature 34.
- **Design & UX.** The elevated direction in section 14: earthy-but-ethereal "moonlit night-garden", glassmorphism, dark + light themes auto-following the system, and a cinematic, immersive, "Unreal-Engine-like" (within web limits) motion/depth treatment — under firm performance, accessibility, and offline guardrails.
- **Full feature set before deployment.** Features 30–43 and the immersive design overhaul are all built before going online (see the revised phase roadmap in section 9).
- **Deployment stack.** Frontend to **Vercel**; backend to **Render**; database and auth on **Supabase (Postgres)** — all free-tier. The API base URL is now build-time configurable, and the active database/migration history is PostgreSQL.

**Open — none block progress:**

- *Catalog scope in practice.* "Comprehensive" will mean roughly 70+ plants with varieties; we'll build it in organized batches by plant family.
- *Garden-designer library.* Chosen at Phase 5 from well-supported React drag-and-drop options.
- *App name and branding.* Candidates are in `NAME_IDEAS.md`; needed before Phase 11.
- *Photo ID & diagnosis.* Excluded now; a clean later project if ever wanted.
- *Design references.* Share looks you like whenever.

---

*This plan pairs with `WEEKLY_WORK_PLAN.md` (the session schedule), `BUILD_LOG.md` (the running record), `FEATURE_MENU.md` (the feature survey and choices), and `NAME_IDEAS.md`. Next step: the weekly plan and progress tracker are being rebuilt to match this expanded twelve-phase structure.*
