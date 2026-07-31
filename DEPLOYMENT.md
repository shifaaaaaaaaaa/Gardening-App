# Deployment runbook

The repository is prepared for a Vercel frontend and a Render API. No service is
created merely by adding these files; deployment starts only when the repository
is connected in each provider's dashboard.

## Before deploying

1. Finish the live two-account isolation test.
2. Confirm `npm run check` passes and the GitHub `Check` workflow is green.
3. Keep every database password and secret key in provider environment settings,
   never in Git or a `VITE_` variable.

## 1. Create the Render API

In Render, create a Blueprint from this repository. The root `render.yaml`
defines the `green-thumb-api` service, runs idempotent Prisma migrations before
each free-instance start, seeds the catalog after its first successful deploy,
and checks `/api/ready`. Migrations run in the start command because Render's
separate pre-deploy command is available only to paid web services.

Enter these values when Render prompts for variables marked `sync: false`:

- `DATABASE_URL`: Supabase transaction pooler URL on port 6543.
- `DIRECT_URL`: Supabase session pooler URL on port 5432.
- `SUPABASE_URL`: the project URL, such as `https://PROJECT_REF.supabase.co`.
- `APP_ORIGINS`: the exact Vercel frontend origin. A temporary placeholder is
  acceptable until Vercel assigns the production URL.
- `APP_PUBLIC_URL`: the same production frontend origin.

For the first backend-only deploy, use `https://example.invalid` for both
`APP_ORIGINS` and `APP_PUBLIC_URL`. Replace both as soon as Vercel assigns the
real frontend origin.

Never put the Supabase database password or a service-role key in Vercel.

Record the resulting API origin, such as
`https://green-thumb-api.onrender.com`, and confirm both `/api/health` and
`/api/ready` return HTTP 200.

The free Render instance sleeps after 15 minutes without inbound traffic and
can take about a minute to wake. This is acceptable for the deployment test;
move to a paid instance before treating the app as always-on production.

## 2. Create the Vercel frontend

Import this GitHub repository as a Vercel project and set its **Root Directory**
to `frontend`. Vercel will use `frontend/vercel.json` and the Vite build.

Add these Vercel environment variables for Production (and Preview if desired):

- `VITE_API_BASE_URL`: the Render API origin, without a trailing slash.
- `VITE_SUPABASE_URL`: the Supabase project URL.
- `VITE_SUPABASE_PUBLISHABLE_KEY`: the browser-safe publishable key.

Deploy, record the exact frontend origin, and then replace the temporary Render
`APP_ORIGINS` and `APP_PUBLIC_URL` values with that origin.

## 3. Finish Supabase Auth URLs

In Supabase Authentication → URL Configuration:

- Set **Site URL** to the production Vercel origin.
- Add `https://YOUR-VERCEL-DOMAIN/**` to allowed redirect URLs.
- Keep `http://localhost:5173/**` while local development is still needed.

## 4. Production smoke test

1. Sign up, confirm the email if confirmation is enabled, and sign in.
2. Create a garden and season, add a plant, and reload the browser.
3. Open the same account in a second browser and confirm the data is present.
4. Confirm a different account cannot see the first account's data.
5. Create a read-only share link in a private window, then revoke it and confirm
   the same URL returns the not-found screen.
6. Request a password reset and confirm the production recovery link works.

References: [Render Blueprint specification](https://render.com/docs/blueprint-spec),
[Render Node versions](https://render.com/docs/node-version),
[Vercel monorepos](https://vercel.com/docs/monorepos), and
[Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite).
