# Weightless

A private place to write down what weighs on you, burn it, and set it down. Four practices: **Release** (breathe, write, burn or shred, reflect), **Gratitude**, **Grounding** and **Support**.

- **Frontend:** React 18 + TypeScript + Vite in `frontend/`, animated with Motion (layout, presence) and Anime.js (counters, staggers, SVG)
- **Backend:** Flask JSON API in `backend/`
- **Database:** Supabase (Postgres), schema in `supabase-schema.sql`
- **No AI.** Reframes and echo fragments are hand-written (`backend/app/content.py`).

## Privacy

What you write in Release never leaves the browser and is never stored. The server records only the word count, your mood before and after, and a pre-written echo fragment. Gratitude entries (three short lines) are stored; remove the `gratitude_entry` insert in `backend/app/api.py` if you would rather not keep them.

## Project layout

```
backend/              Flask API
  app/                create_app, routes (api.py), config, errors, curated content
    store/            Supabase store, in-memory store, shared interface
  tests/              pytest
  wsgi.py             entry point
frontend/             Vite + React + TypeScript
  src/screens/        Home, Release (+ steps), Gratitude, Grounding, Support, Echoes
  src/components/     top bar, bottom tabs, heat gauge, option list, notice
  src/lib/            audio, particle burn, animation helpers, safe storage
  src/styles/         tokens, base, theme (dark ember / light bisque), shell, screens
supabase-schema.sql   Full database schema, paste into the Supabase SQL editor
.env.example          Environment variables (copy to .env)
```

## Setup

### 1. Create the Supabase project and database

1. Sign in at https://supabase.com and create a project (*New project*). Pick a region and set a database password.
2. Open **SQL Editor > New query**, paste all of `supabase-schema.sql`, and press **Run**. It is safe to run again.

### 2. Get your Supabase values

You need two values for `.env`. Both are in the Supabase dashboard for your project.

| `.env` variable | Where to find it |
| --- | --- |
| `SUPABASE_URL` | **Project Settings > API** (the *Project URL* field), or the **Connect** button at the top of the dashboard. It looks like `https://abcdefghijklmnop.supabase.co`. |
| `SUPABASE_SERVICE_KEY` | **Project Settings > API Keys**. Use the **`service_role`** key (a long string starting with `eyJ`), which on newer dashboards sits under the *Legacy API keys* tab. Click *Reveal* and copy it. |

Notes:

- The dashboard layout changes now and then. If you cannot find a field, look under **Project Settings** for *API* or *API Keys*.
- If your dashboard only offers a new **secret** key (starts with `sb_secret_`), it also works, but you may first need to upgrade the client: `pip install -U supabase`, then update the pin in `backend/requirements.txt`.
- **Never use the `anon` / publishable key here, and never put the service key in the frontend or commit it.** The service key bypasses Row Level Security, so it stays on the server. The schema turns RLS on with no public policies, so the anon key cannot read or write anything.

### 3. Configure the environment

```bash
cp .env.example .env        # Windows: copy .env.example .env
```

Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`, and set a real `SECRET_KEY`. With both Supabase values empty, the API runs on an in-memory store that resets on restart, which is fine for trying the UI.

### 4. Run the backend

```bash
cd backend
python -m venv .venv && .venv\Scripts\activate    # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
python wsgi.py                                      # http://127.0.0.1:5000
pytest
```

Check the connection: open http://127.0.0.1:5000/api/health. `"store": "supabase"` means it is connected. `"store": "memory"` means the `.env` values were not picked up.

### 5. Run the frontend (development)

```bash
cd frontend
npm install
npm run dev                                         # http://localhost:5173, proxies /api to Flask
```

## Production

```bash
cd frontend && npm run build        # writes the app to public/
cd ../backend && gunicorn wsgi:app  # Flask serves the API and the built app
```

Set `FLASK_ENV=production`, a real `SECRET_KEY`, and the Supabase values in the host's environment settings.

### Deploy on Vercel

The repo is set up for it: `pyproject.toml` names the Flask entrypoint (`backend.wsgi:app`) and lists the Python dependencies. The built React app is **committed in `public/`**, so the deploy does not depend on Vercel running a frontend build. Flask serves `/api/*`.

**After any frontend change, run `cd frontend && npm run build` and commit `public/`**, otherwise the deployed site stays on the old UI.

1. Import the repo in Vercel and leave the root directory as the repo root.
2. Add these environment variables: `FLASK_ENV=production`, `SECRET_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`.
3. Deploy. Then open `/api/health`: it must say `"store": "supabase"`. Serverless functions have no persistent memory, so without Supabase nothing would be saved.

If you change dependencies, update both `backend/requirements.txt` and `pyproject.toml`.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| `/api/health` says `memory` | `.env` is missing, empty, or not in the project root |
| `Invalid API key` or 401 from Supabase | Wrong key. Use the `service_role` key, not `anon` |
| `permission denied for table ...` (code 42501) | The `grant ... to service_role` lines at the bottom of `supabase-schema.sql` have not been run. Run the whole file again |
| `relation "public.release" does not exist` | `supabase-schema.sql` has not been run on this project |
| `function add_words ... does not exist` | The schema ran partway. Run the whole file again |
| Frontend shows no data | The Flask server is not running on port 5000 |

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Which store is active |
| GET | `/api/stats` | Global words released |
| POST | `/api/release` | `{ word_count, mood_before }`, returns `release_id` and new total |
| POST | `/api/release/<id>/after` | `{ mood_after }` |
| GET | `/api/reframe?mood=` | A hand-written reframe |
| GET | `/api/echoes` | Latest 50 echo fragments |
| POST | `/api/gratitude` | `{ item_1, item_2, item_3 }` |
| POST | `/api/grounding` | `{ technique, duration_seconds }` |
| POST | `/api/support-checkin` | `{ personal_safety: safe \| concerning \| crisis }` |

If you or someone you know is in crisis, call or text 988 (US) or find a local line at https://findahelpline.com.
