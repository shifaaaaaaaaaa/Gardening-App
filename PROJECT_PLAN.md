# Garden Planner — Project Plan

*A web app — later a mobile app — that builds a seed-and-seedling planting schedule for a Toronto garden, tuned to frost dates, almanac guidance, and live weather. Multi-user, reusable every growing year, and designed so building it teaches you full-stack development.*

Prepared for: Rondo · Location: Toronto, Ontario · First target season: 2026
Long-term goal: a polished web app, then a mobile app published to the Apple App Store and Google Play.

---

## 1. The vision, in plain English

You tell the app which vegetables you want to grow. It already knows the two things that matter most for Toronto — when the last frost of spring ends and when the first frost of fall arrives — plus how each vegetable behaves: does it like cold or hate it, how long it takes to mature, can it be planted again and again through the season.

From that, the app does the math for you and produces a personal calendar: *start tomato seeds indoors on this date, move the seedlings outside on that date, sow your carrots directly in the ground on this date, expect your first harvest around here.* It turns those dates into a simple "what to do this week" checklist and lets you export them to your phone's calendar.

Because Toronto's frost dates shift a little every year, and because you'll want to plan a fresh garden each spring, the app is built around the idea of a **season**. In 2026 you create the 2026 season; in 2027 you start a new one. Your vegetable knowledge and your garden beds carry over — only the dates get recalculated.

It also supports **multiple users**, each with their own private garden, because the long-term goal is to publish this to the app stores for other gardeners to use, not just you.

The goal you stated — *maximize the growing season* — is the heart of the app. It does this by recommending the earliest safe start for cold-tolerant crops, by scheduling **succession plantings** (re-sowing fast crops like lettuce every few weeks so a bed never sits empty), and by warning you when a planting is too late to mature before fall frost.

---

## 2. What the app will do (features)

1. **Planting calendar** — for every vegetable you choose, the app computes start-indoors, transplant, and direct-sow dates, plus the expected harvest window, all anchored to Toronto frost dates. You can also adjust any date by hand.
2. **Budget & garden-size curation** — at the start of each season you enter a budget range and your garden size. The app uses these to curate which vegetables it suggests — leaning toward inexpensive, seed-grown, space-efficient crops when budget or space is tight — and keeps a running estimate of your garden's cost against your budget. It recommends and estimates; it never hard-blocks a choice, so you stay in control.
3. **"This Week" to-do list** — an in-app panel surfacing the tasks due now (e.g. "Start pepper seeds indoors", "Harden off the broccoli seedlings").
4. **Calendar export (.ics)** — download all planting tasks as one bundled calendar file you import into Google or Apple Calendar. You choose the reminder time of day; the default is **9:00 AM on weekends and 5:00 PM on weekdays**.
5. **Garden bed layout** — define your physical beds and containers, assign vegetables to them, and get plant-spacing guidance.
6. **Harvest & succession tracking** — see expected harvest windows and let the app schedule repeat sowings of fast crops.
7. **Seed-or-seedling flexibility** — each planting is marked as grown from seed or from a purchased seedling. If it's too late in the season to start a crop from seed, the app says so plainly — and instead of a dead end, offers the seedling route: switch the planting to "seedling" and it reschedules from the transplant date, dropping the seed-starting steps. If even a seedling can't mature before fall frost, it tells you that honestly too. You can also push any start date later by hand, and the app recomputes the harvest window and re-checks the fall-frost deadline.
8. **Companion planting guidance** — the app flags which crops grow well together and which to keep apart, and uses that guidance when you assign vegetables to beds.
9. **Seed inventory & shopping list** — track the seeds you already own so the app counts only what you still need toward your budget, and generates a shopping list of what to buy.
10. **Harvest log & photo journal** — record what you actually harvested and attach photos to each planting, building a personal garden history that tunes future years.
11. **Almanac + weather intelligence** — recommendations blend Toronto frost data, Farmer's-Almanac-style timing rules, and live/forecast weather.
12. **User accounts** — each gardener signs up, logs in, and sees only their own gardens, seasons, beds, and schedule.
13. **Year-over-year reuse** — each year is its own "season"; vegetables and beds persist; starting a new season takes a couple of clicks.
14. **Mobile app (later)** — once the web app is fully developed and tested, it is packaged into iOS and Android apps for the App Store and Google Play.

---

## 3. The gardening concepts the app encodes

The software is built directly on these ideas, so understanding them is half of understanding the app.

**Frost dates.** The *last spring frost* is the date after which a killing frost is unlikely; the *first fall frost* is when cold returns. The frost-free window between them is your growing season. Toronto's official climate normals (1991–2020) put the average last spring frost around **April 20** and the first fall frost around **late October / early November** — a long season of 190+ days. But many Toronto gardeners plant tender crops only after **mid-May** to be safe, since any single year can frost into early May. The app therefore treats frost dates as **adjustable settings** with sensible defaults, refined by weather data — never as fixed truths.

**Frost tolerance.** Vegetables are roughly *hardy* (peas, spinach, kale — out weeks before last frost), *half-hardy* (carrots, beets, lettuce — tolerate light frost), or *tender* (tomatoes, peppers, beans, squash — die in any frost). This category decides whether a planting date sits before or after the last-frost anchor.

**Days to maturity.** How long from planting to first harvest. Used to compute harvest windows and to refuse a planting too late to finish before fall frost.

**Start indoors vs. direct sow vs. buy a seedling.** Slow, tender crops are started indoors and transplanted as seedlings; hardy, fast, or root crops are sown directly into the ground. But there's a third path: you can *buy* an already-grown seedling from a nursery. A purchased seedling skips the start-indoors and hardening-off steps entirely and jumps straight to the transplant date — which is exactly what rescues a crop when it's too late to start from seed. The app treats this as a per-planting choice (see "seed-or-seedling flexibility" in the features), because it changes which dates and tasks apply.

**Hardening off.** The ~7–10 day window where indoor seedlings gradually acclimate to outdoors before transplanting. The app inserts this as its own task before each transplant date.

**Succession planting.** Re-sowing a crop at intervals so you harvest continuously and a bed is never idle — the main lever for "maximizing the season."

---

## 4. How we'll work together — the teaching approach

You asked for this project to leave you with a **transferable skill**, not just a finished app. That changes *how* we build, so it's a formal part of the plan.

**Every step gets the same three-part explanation.** Before we write or change anything, I'll tell you (1) *what* we're about to do, (2) *why* — the problem it solves, and (3) the **transferable concept** — the general idea behind it that shows up in almost every app, not just this one. For example, when we build the planting-date logic, the transferable concept is "pure functions and why they're easy to test"; that idea applies to any software you ever build.

**We name patterns out loud.** When something we do is a recognized, reusable pattern — a REST API, a database migration, environment variables, component state — I'll name it explicitly and explain it in plain language, so you build a vocabulary. Knowing the *name* of a thing is what lets you search for help and recognize it in other projects.

**Small, working slices.** We never disappear into a half-finished feature for days. Each phase ends with something you can open and use. Seeing the thing work is what makes the lesson stick.

**You drive; I narrate.** Where it's reasonable, you'll type the code and run the commands while I explain — because doing it builds memory that watching doesn't. I'll review, catch mistakes, and explain the fixes.

**We pause to check understanding.** At the end of each phase I'll summarize what was learned and what's transferable, and ask what was unclear before we move on. There are no wrong questions.

**Mistakes are part of the curriculum.** When something breaks — and it will — we treat it as a lesson in *debugging*, which is itself one of the most transferable skills in software. I'll show you how to read an error message rather than just handing you the fix.

**Your tools for writing the code.** You'll work in the VS Code editor, in whatever terminal you prefer. You can absolutely use **Claude Code** — Anthropic's command-line coding assistant — as your AI pair programmer right inside that terminal: it reads and edits your project files and runs commands alongside you, and it suits a project like this well. It also runs in VS Code's built-in terminal, so your editor and your AI helper sit side by side. Whether you build here or in Claude Code, the teaching approach is identical, and Phase 0 covers getting it set up.

The "What you'll learn" map in section 12 ties each phase to the specific skill it teaches.

---

## 5. The technology stack (and why each piece)

You asked me to choose. Here is the stack with the reasoning — and the *why* is the part you'll carry to future projects.

**Language: JavaScript.** One language for the whole app — the part in the browser and the part on the server. We start with plain JavaScript (not TypeScript) to keep the learning curve gentle; TypeScript is a natural later upgrade. *Transferable idea: one language across the stack reduces what you must hold in your head.*

**Frontend: React (with Vite).** The *frontend* is everything you see in the browser. React is the most widely used UI library — the most tutorials and answers when you're stuck. Vite runs the app on your computer and reloads instantly when you change a file. *Transferable idea: building UIs from small, reusable "components."*

**Mobile: Capacitor (later).** Capacitor is the bridge that takes the finished React web app and wraps it into real iOS and Android apps you can submit to the app stores — **without rewriting the app**. This is why building a clean web app first is not a detour: the web app *is* the mobile app's core. *Transferable idea: "write once, deploy to many places."*

**Styling: plain CSS.** We write straightforward CSS so you can see exactly how the look is produced, using an earthy green palette (section 14). *Transferable idea: separating how a thing works from how it looks.*

**Backend: Node.js + Express.** The *backend* runs on a server, holds the data, and does the date math. Node runs JavaScript outside the browser; Express is a small, beginner-friendly framework for defining the *API* — the set of URLs the frontend calls. *Transferable idea: the client/server split, and the REST API as the contract between them.*

**Database + Auth: Supabase (Postgres) with Prisma.** A database stores your data permanently. Supabase gives us a free, real **Postgres** database *and* a built-in **authentication** system (sign-up, login, password handling) in one service — and since the app now needs user accounts, getting both from one place keeps things simple. We use **Prisma** on top of the database: you describe your data once in a readable schema file, and Prisma generates safe functions to read and write it. Locally we develop against simple SQLite; Prisma makes the switch to Supabase's Postgres nearly a one-line change. *Transferable idea: data modeling, and never building your own password system when a trustworthy one exists.*

**Weather data: Open-Meteo API.** Free for non-commercial use, no signup, no API key. It offers forecasts and historical data to refine frost-date recommendations. *Transferable idea: consuming a third-party API, and designing so an outage degrades gracefully.*

**Calendar export: the `ics` library.** A small, free, open-source package that turns our tasks into the standard `.ics` calendar format.

**Version control: Git + GitHub.** Git records your code's history so you can experiment fearlessly and undo mistakes; GitHub stores it online — free for private projects. *Transferable idea: version control is non-negotiable on every real project.*

**Hosting (later): free tiers** — a free static host for the React frontend, Render's free tier for the Node backend, Supabase's free tier for the database and auth. Full breakdown and trade-offs in section 13.

---

## 6. How the pieces fit together (architecture)

```
   ┌─────────────────────────┐         ┌──────────────────────────┐
   │  Browser / mobile app   │  HTTP   │  Server (Node + Express)  │
   │  React UI               │ ──────▶ │  - the REST API           │
   │  - calendar, beds,      │ ◀────── │  - the scheduling engine  │
   │    this-week list, login│  JSON   │  - calls Open-Meteo       │
   └─────────────────────────┘         └────────────┬─────────────┘
            │                                       │ Prisma
            │ login / sign-up                       │
            ▼                          ┌────────────▼─────────────┐
   ┌─────────────────────┐             │  Supabase                │
   │  Supabase Auth      │◀───────────▶│  Postgres database       │
   │  (accounts, login)  │             │  (your data, per user)   │
   └─────────────────────┘             └──────────────────────────┘

   External: Open-Meteo weather API  ◀── called by the server
```

The flow: the React app asks the server for data; the server reads and writes the database through Prisma and runs the **scheduling engine** that computes planting dates; the server calls Open-Meteo when needed. Sign-up and login go through Supabase Auth, which gives each request a verified identity so the server only ever returns *that user's* data. The frontend never talks to the database directly — keeping that boundary clean makes the app easier to test, secure, and change. The same architecture serves both the website and, later, the Capacitor mobile app — only the "shell" around the React UI differs.

The **scheduling engine** is the most interesting code in the project: a set of *pure functions* (functions that take inputs and return outputs with no side effects) that, given a vegetable's traits and a season's frost dates, return all the relevant dates. Pure functions are easy to test exhaustively — which is exactly why we structure it this way.

---

## 7. The data model (what we store)

Eight core record types. This is the database schema in plain terms.

**User.** A gardener: email, securely stored credentials (handled by Supabase Auth, never by our own code), display name. Every other record below belongs to a user, so each person sees only their own garden.

**Vegetable (the catalog).** The reusable knowledge base. Each record: name, type (fruiting / leafy / root / legume / brassica…), frost tolerance (hardy / half-hardy / tender), whether started indoors or direct-sown, weeks-to-start-indoors before last frost, weeks-to-transplant relative to last frost, direct-sow timing relative to last frost, days to maturity, plant spacing (cm), a rough **space footprint** (compact / moderate / sprawling), sun needs, whether it suits succession planting and at what interval, **approximate cost** (typical seed-packet price and typical seedling price), whether it needs extra equipment such as a trellis or cage, its **companion crops** (which vegetables it grows well beside, and which to keep apart from), and notes. The cost and footprint fields power the budget-and-size curation; the companion lists power the planting guidance. The starter catalog (section 15) is shared; users can add their own varieties.

**Season.** One per user per year: the year, last-spring-frost date, first-fall-frost date, the gardener's **budget range** and **garden size** for that year (used to curate crop suggestions), and notes. Everything date-related is computed against the active season. Garden size here is a quick high-level input (a category or approximate area) entered at season setup for fast curation; detailed bed dimensions are still captured separately in GardenBed.

**GardenBed.** A user's physical growing spots: name, dimensions (length × width, or "container"), sun exposure, notes. Beds persist across seasons.

**Planting.** The central record tying it together: which season, which vegetable, which bed, variety name (e.g. "Sungold tomato"), a **source** (grown from seed, or a purchased seedling), the *computed* dates (start indoors, transplant, direct sow, harvest start, harvest end), any *manual date overrides* the user has applied, status (planned / started / transplanted / harvested), succession round, and a notes field for recording what actually happened. The `source` field is what lets the same vegetable be scheduled two different ways — note that it is distinct from `status`: *source* is how you're obtaining the plant, *status* is where it currently is in its life.

**Task.** Derived from plantings — the actionable items ("start seeds", "harden off", "transplant", "direct sow", "first harvest"). Each has a date, a label, a link to its planting, and a *done* flag. Tasks power the "This Week" list and the calendar export.

**SeedInventory.** A user's seed stash: which vegetable or variety, roughly how much seed is on hand, and the year acquired. The app subtracts what you already own from what a season's plantings require, so both the budget estimate and the shopping list reflect only what you still need to buy.

**HarvestEntry.** A dated record under a planting: what was picked, roughly how much, and notes — optionally with a photo attached. Over the seasons these build the harvest log and photo journal that show what your garden actually produced, which in turn helps tune the catalog for future years.

---

## 8. Where the planting dates come from (data sources)

Three layers, combined.

**Layer 1 — Frost dates (the anchor).** Toronto's average last spring frost (~April 20) and first fall frost (~late Oct/early Nov) seed each new season automatically; you can override them. These two dates anchor every calculation.

**Layer 2 — Almanac-style timing rules (per vegetable).** The Farmer's-Almanac approach expresses timing *relative to the last frost* — "start tomatoes indoors 6–8 weeks before last frost", "sow peas 4–6 weeks before last frost". We encode those offsets in each Vegetable record; the engine turns them into real calendar dates for your season.

**Layer 3 — Live & forecast weather (the refinement).** Open-Meteo tells us what the weather is actually doing. A warm spring can nudge tender-crop dates earlier; a forecast cold snap can flag a transplant as risky. Weather *adjusts* the recommendation — frost dates and almanac rules remain the backbone — so a weather outage never breaks the core schedule.

The app always shows *why* it picked a date ("6 weeks before your mid-May last frost"), so you can apply your own judgment. It's a planning assistant, not an oracle.

---

## 9. The build plan — phases and milestones

We build in thin, working slices. Each phase ends with something real you can use, and teaches a specific transferable skill.

**Phase 0 — Foundations & setup.** Install Node.js, the VS Code editor, Git, and — if you'd like an AI pair programmer in your terminal — Claude Code. Create the project skeleton (React frontend + Express backend). Get a "hello" message passing from server to browser. Make your first Git commit and push to GitHub. *Milestone: the two halves talk, and your code is backed up. Teaches: the developer toolchain and version control.*

**Phase 1 — The vegetable catalog.** Build the starter Toronto vegetable dataset (section 15) — including each crop's approximate seed and seedling cost, its space footprint, and its companion-planting relationships, so later phases can curate and advise. Set up the database with Prisma, define the schema (including the User table, even though login comes later), seed the catalog, and build a page listing every vegetable. *Milestone: you can browse the knowledge base. Teaches: databases and data modeling.*

**Phase 2 — Seasons, garden profile & frost dates.** Create the Season concept; the app makes a 2026 season with default Toronto frost dates and lets you edit them. At season setup the gardener also enters a **budget range** and their **garden size** — the inputs the curation step uses — and can log a **seed inventory** of packets they already own. *Milestone: a 2026 season you control, with your budget, space, and seed stash recorded. Teaches: forms and saving data through an API.*

**Phase 3 — The scheduling engine & calendar.** Build the pure-function engine that computes all planting dates, and the calendar/timeline view that shows them. The engine handles the three cases that matter here: a crop grown from seed, a crop bought as a seedling (seed-starting steps dropped, scheduled from the transplant date), and a user-adjusted date — with the "too late from seed, but a seedling still works / a seedling won't work either" logic built in. This phase also adds the **crop-curation step**: given the season's budget range and garden size, the app recommends a fitting set of vegetables, keeps a running cost estimate against the budget — counting only seeds you don't already own — and generates a **shopping list** of what to buy. *Milestone: pick vegetables, see a real dated 2026 schedule that fits your budget and space, and watch it react when you change a date or switch to a seedling. Teaches: writing clear branching logic, testing every branch, and filtering/ranking data against constraints.*

**Phase 4 — Garden beds & spacing.** Add beds and containers, assign plantings to beds, show spacing guidance, and surface **companion-planting hints** — flagging good neighbours and pairs to keep apart as you place crops. *Milestone: your schedule mapped to your real garden. Teaches: relationships between data records.*

**Phase 5 — Tasks, succession & calendar export.** Generate tasks from plantings; build the "This Week" checklist; add succession scheduling; add bundled `.ics` export with your weekday/weekend reminder times; and add the **harvest log** so you can record what each planting actually produced. *Milestone: a working weekly to-do list, a downloadable garden calendar, and a place to log your harvest. Teaches: deriving data and producing file formats.*

**Phase 6 — User accounts & login.** Add sign-up, login, and logout via Supabase Auth; scope every record to its owner so each gardener sees only their own data. *Milestone: multiple people can use the app privately. Teaches: authentication and authorization — who you are vs. what you may see.*

**Phase 7 — Weather integration.** Connect Open-Meteo; show current/forecast conditions; let weather refine and flag recommendations. *Milestone: the schedule responds to actual 2026 weather. Teaches: consuming a third-party API and handling failure gracefully.*

**Phase 8 — Polish, design & deploy (web).** Apply the earthy-green design, fix rough edges, switch the database to Supabase Postgres, add the **photo journal** (attaching photos to plantings, stored free in Supabase's file storage) and a **season-history view**, and deploy to free hosting so you can use it from any browser. *Milestone: the app is online, free, and in real use. Teaches: design systems and deployment.*

**Phase 9 — Package for the app stores.** Wrap the finished web app with Capacitor into iOS and Android apps; set up the Apple and Google developer accounts; submit to the App Store and Google Play. *Milestone: a published mobile app. Teaches: mobile packaging and the app-store release process.*

A reasonable **"minimum useful app"** is the end of Phase 5 — calendar, beds, tasks, and export all work for you as a single user, running locally. Phases 6–9 turn it into a multi-user, online, published product.

---

## 10. Testing strategy

You said we'd test thoroughly and use this for your real garden, so testing is built in from the start.

**Automated tests for the engine.** The scheduling engine is pure functions, so we test it with **Vitest** (a simple test runner): "given this vegetable and these frost dates, the start-indoors date must be X." We check that a tomato started 6 weeks before frost lands correctly, that a hardy crop's date falls *before* the last frost, and that a too-late planting is flagged.

**A "golden" cross-check.** For a handful of well-known crops we compare the app's output against published almanac guidance and trusted Toronto planting guides, confirming they agree within a few days.

**Edge cases.** Frost-date overrides, manual planting-date overrides, switching a planting from seed to seedling (and confirming the seed-starting tasks disappear), the "too late even for a seedling" case, succession rounds maturing after first frost, over-planted beds, the season rollover, and — once accounts exist — confirming one user can never see another's data.

**Manual test checklist.** A written list of click-throughs we run before calling each phase done.

**The real test — your garden.** The ultimate check is using it for 2026. The notes field on plantings lets you record what really happened, and we use that to tune the catalog for 2027.

**Independent review.** Before deploying (Phase 8) and before publishing (Phase 9), I'll run a separate review pass over the scheduling engine, the data, and especially the account/security boundary.

---

## 11. Making it reusable every year

Designed in from day one, via the **Season** record. Your **vegetable catalog** and **garden beds** are stored independently of any year, so they persist automatically. Each spring you click "Start new season"; the app creates (say) a 2027 season pre-filled with Toronto's default frost dates, optionally copies your beds and last year's vegetable choices, and recalculates every date. Past seasons stay viewable, so you can see what you planted and how it went. An unusually early or late year is handled just by editing the two frost dates — no code changes, ever.

---

## 12. What you'll learn — the skill map

Each phase is chosen to teach a skill that transfers far beyond this app:

- **Phase 0** — the developer toolchain; Git version control.
- **Phase 1** — how data is modeled and stored in a database.
- **Phase 2** — how a frontend and backend communicate over a REST API; forms.
- **Phase 3** — writing clear logic and testing it; pure functions; filtering and ranking data against constraints.
- **Phase 4** — relationships between data records.
- **Phase 5** — deriving data and generating file formats.
- **Phase 6** — authentication and authorization (a skill nearly every app needs).
- **Phase 7** — integrating a third-party API and handling failure.
- **Phase 8** — design systems and deploying a real app to the internet.
- **Phase 9** — mobile packaging and the app-store release process.

By the end you'll have built — and understood — a complete, published full-stack application, and you'll have the vocabulary and patterns to build the next one largely on your own.

---

## 13. Cost — keeping it free (and the few real costs)

Your goal is to spend as close to zero as possible. A personal-scale app can run almost entirely on free tiers — but there are two genuine costs tied specifically to *publishing a mobile app*, and you should know them now.

**Free with no catch — the software.** React, Node, Express, Vite, Prisma, Capacitor, the `ics` library, Git, and VS Code are all free, open-source software with no tiers and no limits. This is the bulk of the project.

**Free with no catch — GitHub.** Storing your code, including a private repository, is free.

**Free for our use — Open-Meteo weather.** Free for non-commercial use, no signup, no API key — generous well beyond one gardener's needs. And because weather only *refines* recommendations, even an outage leaves the core schedule working.

**Free — database & auth (Supabase).** Supabase's free plan needs no credit card and gives a 500 MB Postgres database and authentication for up to 50,000 monthly active users — vastly more than this app will use. One honest trade-off: a free Supabase project **pauses after a week of no activity** and must be resumed with a click. For a garden app used regularly in season that's a non-issue; in the off-season it simply naps.

**Free — hosting the web app.** The React frontend goes on a free static host (Cloudflare Pages, Netlify, or Vercel — genuinely free, no expiry). The Node backend goes on **Render's free tier**, with one honest trade-off: a free Render service "spins down" after 15 minutes idle, so the first request after a quiet spell takes ~30 seconds to wake. For a personal app, an occasional slow first load is a fine price for $0.

**The two real costs — publishing to the app stores (Phase 9).** These are unavoidable and set by Apple and Google, not by anything in our stack:

- **Apple Developer Program — about US$99 per year.** Required to publish on the App Store, and it recurs annually.
- **Google Play Developer account — a one-time US$25.** Pay once, publish forever.

There is no free path onto the Apple App Store; the $99/year is the cost of being on iPhones. Google's $25 is trivial. Everything *before* Phase 9 — building, testing, and running the app as a website for yourself — costs **$0**. So you can take the project all the way to a fully working, online, multi-user web app before spending a cent, and only take on the store fees when you actually decide to publish.

**A note on free tiers.** Providers change their terms, so before Phases 8 and 9 we'll re-verify every tier above. The design also keeps you free to move: Prisma abstracts the database and the frontend is just static files, so swapping any one host later is low-risk.

---

## 14. Design direction — earthy, organic, green

You want a **green, organic, earthy** feel, so we'll settle the look early and apply it from Phase 2 onward rather than leaving it to the end.

The palette centres on natural greens — a deep leafy green for primary actions and headers, a soft sage or moss for backgrounds and panels — warmed with earth tones: terracotta, clay, and a bark brown for accents, on a warm off-white "paper" background rather than stark white. Type will be clean and friendly but unfussy; generous spacing keeps it calm rather than busy. Touches like rounded corners, soft shadows, and simple line-style plant icons reinforce the organic feel without clutter. Crucially, we'll check that text stays easily readable against these tones (colour contrast) — an earthy palette is easy to make beautiful but easy to make hard to read, so that's a deliberate test. If you have apps, seed-catalogue pages, or images whose look you like, share them and we'll match the direction more precisely.

---

## 15. Starter crop list — Toronto, beginner-friendly

This grounds Phase 1. The list favours vegetables whose **seeds and seedlings are easy to get in Toronto** — the catalog is modelled on the offerings of **Urban Harvest**, a Toronto-based certified-organic seed company (operating since 1997), and these are all stocked by Toronto garden centres and shops such as Grow It All. It's a starting point: you'll edit it freely.

| Vegetable | Usual method | Frost tolerance | Notes |
|---|---|---|---|
| Tomato | Start indoors / buy seedling | Tender | The classic; often easiest bought as a seedling. |
| Sweet pepper | Start indoors / buy seedling | Tender | Slow to start — needs an early indoor start. |
| Lettuce | Direct sow | Half-hardy | Fast; ideal for succession sowing. |
| Kale | Start indoors or direct sow | Hardy | Very forgiving; tolerates cold well. |
| Spinach | Direct sow | Hardy | Cool-season; sow early spring and again in fall. |
| Swiss chard | Direct sow | Half-hardy | One sowing harvests for months. |
| Peas | Direct sow | Hardy | Goes in weeks before last frost. |
| Bush beans | Direct sow | Tender | Wait until soil is warm; quick and productive. |
| Carrots | Direct sow | Half-hardy | Root crop; doesn't transplant well. |
| Beets | Direct sow | Half-hardy | Greens and roots both edible. |
| Radishes | Direct sow | Half-hardy | Very fast — great for succession and quick wins. |
| Cucumber | Direct sow / buy seedling | Tender | Warmth-loving; can trellis to save space. |
| Zucchini | Direct sow / buy seedling | Tender | One or two plants is plenty. |
| Green onions | Direct sow | Hardy | Easy; tuck into gaps between other crops. |
| Basil | Start indoors / buy seedling | Tender | Pairs well with tomatoes; very frost-sensitive. |
| Garlic | Plant cloves in fall | Hardy | Planted in October to harvest the *following* summer — a nice demonstration of the multi-season design. |

---

## 16. Decisions — settled and remaining

**Settled with you:** full-stack build, the full feature set in section 2, almanac + weather data, a small starting plot, in-app to-do list plus bundled `.ics` export, free-tier-first, multiple user accounts, an eventual App Store / Play Store release, calendar reminders defaulting to 9 AM weekends / 5 PM weekdays, an earthy-green design, a Toronto-sourced starter crop list, budget-and-garden-size crop curation, and the option to build using Claude Code.

**Still open — none of these block starting:**

- *Budget ranges.* The plan proposes four bands — Under $25 / $25–75 / $75–150 / $150+ (CAD) — for the season budget input. Adjust the bands to taste.
- *Garden-size input.* The plan proposes a simple choice at season setup — e.g. Containers only / Small (1–2 beds) / Medium (3–5 beds) / Large (6+ beds) — fast enough for curation, with exact bed dimensions added later. Tell me if you'd rather enter an area in square feet.
- *How firm the curation is.* The plan has the app *recommend and estimate* without ever blocking a choice. Say the word if you'd prefer stronger filtering.
- *Your personal crop edits.* Section 15 is a sensible default; tell me which crops to add or drop for your actual 2026 garden whenever you like.
- *App name and branding.* We'll want a name and a simple logo before Phase 9 (the app-store release) — candidate names are saved in `NAME_IDEAS.md`. No rush.
- *Design references.* If you find apps or pages whose look you like, share them and we'll match the earthy direction more precisely.
- *Crop rotation tracking (not included).* We discussed a feature that warns when you'd plant the same vegetable family in a bed it grew in recently; you chose to leave it out for now. It builds cleanly on the multi-season design, so it's an easy add later if you change your mind.
- *Public launch details.* If/when you publish, app-store listings need screenshots, a description, and a privacy policy — straightforward, handled in Phase 9.

---

*Next step: if this plan looks right, we begin with Phase 0 — installing the tools and standing up the project skeleton — and I'll teach as we go, the three-part way described in section 4. If you'd like to change scope, reorder phases, or go deeper anywhere, tell me and I'll revise the plan first.*
