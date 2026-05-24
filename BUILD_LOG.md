# Garden Planner — Build Log

A running record of every working session: what was done, decisions made, commands run, and where we stopped. New sessions are added to the bottom as the project progresses. This is the "session log" referred to in `WEEKLY_WORK_PLAN.md`.

---

## Project files

Everything created for this project lives in this folder:

- `PROJECT_PLAN.md` — the full project plan: vision, features, tech stack, data model, phases.
- `WEEKLY_WORK_PLAN.md` — the session-based work schedule and the 74-session backlog.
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

*Future sessions (1.1 onward) will be appended here as they happen.*
