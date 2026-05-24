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

*Future sessions (0.3 onward) will be appended here as they happen.*
