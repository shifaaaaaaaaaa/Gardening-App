# GreenThumb Gardening App

GreenThumb is a full-stack garden planner for crop selection, seasonal schedules,
bed layouts, tasks, journals, seed inventory, weather, backups, and read-only
garden sharing. The React frontend talks to an Express API backed by PostgreSQL
on Supabase; Supabase Auth keeps each gardener's records separate.

## Requirements

- Node.js 22.13 or newer
- A Supabase project

## Local setup

1. Install dependencies:

   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

2. Copy `backend/.env.example` to `backend/.env` and
   `frontend/.env.example` to `frontend/.env.local`.

3. Fill in the local environment files:

   - `backend/.env`: pooled and direct PostgreSQL URLs plus `SUPABASE_URL`.
   - `frontend/.env.local`: project URL and the browser-safe Supabase
     **publishable** key.
   - Never use a Supabase secret/service-role key in a `VITE_` variable.

4. Prepare the database:

   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```

5. Start both services from the repository root:

   ```bash
   npm run dev
   ```

   The frontend runs at `http://localhost:5173` (or `http://127.0.0.1:5173`)
   and the API at `http://localhost:3001`.

## Supabase Auth settings

For local development, set the Supabase Authentication Site URL to
`http://localhost:5173` and allow `http://localhost:5173/**` as a redirect URL.
Add the deployed frontend URL before releasing the app.

## Validation

Run the backend tests, frontend lint, and production build together:

```bash
npm run check
```

GitHub Actions runs the same check on pull requests and pushes to `main`.
Deployment configuration and the exact provider setup order are documented in
[`DEPLOYMENT.md`](./DEPLOYMENT.md).

After creating and confirming two Supabase accounts, run the private interactive
isolation check with `zsh scripts/verify-account-isolation.zsh`. It sends
credentials only through a local pipe, never prints or stores them, creates
temporary gardens, checks both access directions, and removes the test records.

## Secret safety

`backend/.env` and `frontend/.env.local` are ignored by Git. Keep database
passwords and secret/service-role keys only in local or hosting-provider secret
storage. The frontend publishable key is designed to be present in browser code,
but it must still be the correct project-scoped publishable key.

The former SQLite migrations are preserved under
`backend/prisma/migrations-sqlite-archive`; active Supabase migrations live in
`backend/prisma/migrations`.
