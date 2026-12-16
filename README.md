# PromiseTrace AI

> **Every conversation has a commitment. Track what changes.**

Multilingual NLP & Commitment Intelligence Platform supporting **English**, **Hindi (Devanagari & Latin script)**, and **Hinglish**.

## Architecture
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Three.js, Recharts, Lucide Icons.
- **Backend**: FastAPI + Scikit-Learn (`TfidfVectorizer`, `LogisticRegression`, cosine similarity) + SQLite local dev persistence (`backend/promisetrace.db`).
- **Database Schema & RLS**: 15-table Supabase PostgreSQL schema (`supabase/schema.sql` & `supabase/migrations/20261216000000_init_promisetrace.sql`), including the `feedback` table.
- **Feedback System**: In-app Feedback modal (`POST /api/feedback` + Supabase sync when configured + formatted GitHub Issue links & `.github/ISSUE_TEMPLATE/feedback.yml`).
- **Offline / Static Fallback**: When deployed on static hosting without a Python backend, the frontend switches gracefully to a visibly labelled Demo Mode with deterministic multilingual NLP and `localStorage` persistence.

## Running Locally (`localhost`)

### 1. Start the FastAPI NLP Backend (`http://127.0.0.1:8000`)
```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Start the Vite Frontend (`http://localhost:5173`)
```powershell
$env:NODE_OPTIONS="--tls-max-v1.2"
npm.cmd run dev
```

Or run both together:
```powershell
npm.cmd run dev:full
```

### 3. Run All Tests & Checks
```powershell
python -m pytest -v backend/tests
npm.cmd run lint
npm.cmd run build
```

## GitHub → Supabase CI/CD Setup
The workflow [.github/workflows/ci-supabase.yml](.github/workflows/ci-supabase.yml) runs `pytest`, `tsc --noEmit`, `npm run build`, and Supabase schema validation/push on every push to `main`/`master` without execution errors:

1. Push this repository to GitHub:
   ```powershell
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. Add these **Repository Secrets** in GitHub (`Settings → Secrets and variables → Actions`):
   - `SUPABASE_ACCESS_TOKEN`
   - `SUPABASE_PROJECT_REF`
   - `SUPABASE_DB_PASSWORD`
   - `VITE_SUPABASE_ANON_KEY`
3. Add **Repository Variable**:
   - `VITE_SUPABASE_URL` (your `https://<ref>.supabase.co` URL)
4. Every push to `main` will then automatically test, build, and run `supabase db push`!

## Hosting Anywhere
- **Vercel / Netlify**: Uses `vercel.json` / `netlify.toml` (`npm run build` -> `dist/`).
- **Docker / Render / Railway / Fly.io**: Uses `Dockerfile` and `docker-compose.yml` (builds `dist/` and serves both the SPA and `/api/*` from FastAPI on port `8000`).
