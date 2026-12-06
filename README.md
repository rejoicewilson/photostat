# e-Waves DigiCare

Staff sales and service recording for the Pattambi shop. React + Vite + Material UI frontend; Python FastAPI backend; Supabase Auth/Postgres; Vercel hosting.

## Features

- Staff username/password login, own historical entries with a date filter, creation and same-day edits/deletions in IST.
- Three starting categories; free-text service/item and total amount; one payment method (Cash or UPI).
- One admin; account creation, password resets, deactivation, category management, corrections across all dates.
- Admin daily/weekly/monthly/custom reports by staff/category/payment; downloadable PDF with summaries and individual entries.
- English/Malayalam interface and PDF; Monday–Sunday weeks; responsive layouts.
- Database-enforced permissions and immutable audit history. Deleted entries are excluded from totals but preserved. No automatic deletion.
- Internet required; unfinished new-entry drafts are retained on the current device until successfully saved. No offline queue.

## Setup

1. In the dedicated Supabase project, run `supabase/schema.sql` once using SQL Editor.
2. In Authentication settings, disable **Allow new users to sign up**. Account creation is performed by the backend only. Configure an email provider for reliable admin recovery delivery.
3. Copy `.env.example` to `.env` and populate the Supabase URL, `SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_...`), `SUPABASE_SECRET_KEY` (`sb_secret_...`), and `ADMIN_RECOVERY_EMAIL`. Keep the secret key server-only; never prefix it with `VITE_` or commit it. Legacy `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` remain supported as fallbacks.
4. Set Supabase Auth Site URL to the final app origin and allow `https://YOUR-APP/?recovery=1` as a redirect URL. For local testing also allow `http://localhost:5173/?recovery=1`.
5. Create a Python virtual environment and install requirements:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python tools/bootstrap_admin.py
```

The bootstrap script privately prompts for the admin password. Login username is `admin`; recovery email comes from `ADMIN_RECOVERY_EMAIL`. Staff use synthetic internal email identities; actual staff email addresses are not required.

## Run locally

Use two terminals from the repository root:

```powershell
.\.venv\Scripts\python -m uvicorn api.index:app --reload --port 8000
```

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. Vite forwards `/api` to FastAPI.

## Verification

```powershell
npm run build
.\.venv\Scripts\python -m pytest -q
```

Run `node tests/database.mjs` for PostgreSQL rule checks in PGlite. Browser checks use `npx playwright test` after installing Chromium with `npx playwright install chromium`.

Backend tests cover permission gates, username mapping, invalid amounts, IST boundaries, concurrent edit conflicts, and full report pagination. Live Supabase smoke testing remains necessary after setup: create two staff accounts, verify isolation and next-day restrictions, deactivate an account, and verify audit snapshots. Malayalam PDFs are rendered as images to preserve text shaping; they are not text-searchable. The Malayalam font is bundled locally.

## Vercel

Use the existing `photostat-app` project and connect `rejoicewilson/photostat`.

- Repository root directory: `.`; framework preset: **Other** (explicit builds/routes are supplied by `vercel.json`).
- Frontend build: `npm run build`, output `dist`. Backend entry: `api/index.py`.
- Set server variables `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `ADMIN_RECOVERY_EMAIL`, and `APP_URL` (the final HTTPS app origin).
- Apply database setup and bootstrap the admin before using the live app.
- Disable public signup and test the password recovery link against the deployed origin.

The app performs no database migrations on startup. No credentials are included in source. A passing local build does not verify the remote deployment or live database policies.

## Business rules

Entries always retain their original server-generated timestamp. Staff may modify only their own entries within the current IST calendar date. Admins can correct older entries but cannot create sales. Categories may be renamed/deactivated; reports resolve their current names. Monetary totals use integer paise in the frontend and numeric(12,2) in PostgreSQL. Optimistic version checks prevent one correction overwriting another. Revenue means total collected, not profit; government fees are not separated. No stock, customer records, GST calculations, or daily closing workflow.
