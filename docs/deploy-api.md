# Deploy: API server + GitHub Pages frontend

The app is split in two (design: [pages-split-plan.md](pages-split-plan.md)):

| Part | What | Where |
|---|---|---|
| **Frontend** | static HTML/JS (`npm run build:pages` → `out/`) | GitHub Pages: `https://<user>.github.io/modalink/` |
| **API server** | the Next.js route handlers (`/api/*`) + AI, database, files | any Node 22 host or Docker |

The frontend calls the API through `NEXT_PUBLIC_API_URL` and sends `Authorization: Bearer <token>`, not cookies.
The API server also still serves the complete app on its own domain.

## 1. API server

### Environment variables

| Variable | Required | Meaning |
|---|---|---|
| `ALLOWED_ORIGINS` | **yes** | Frontend origin(s), comma-separated, no path: `https://umarxon7887.github.io` |
| `PORT` | no | default 3000 |
| `DEMO_MODE` | no | `true` = AI answers come from prepared demo results (no AI keys needed, offline-safe) |
| `LOCAL_SESSION_SECRET` | yes without Supabase, unless `DEMO_MODE=true` | ≥16 random chars; signs sessions and file URLs |
| `LOCAL_DATA_DIR` | no | local JSON store + files (Docker image: `/data`, mount a volume) |
| `ANTHROPIC_API_KEY` | for real AI | Claude (analysis, briefs, matching) |
| `FAL_KEY` | for real AI | image renders/variants |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | for Supabase | **build-time**: Next.js inlines `NEXT_PUBLIC_*` during `next build` |
| `SUPABASE_SERVICE_ROLE_KEY` | for Supabase | server only, never in the frontend |

Without Supabase variables the server uses the local JSON store (`LOCAL_DATA_DIR`). That store needs a persistent
disk (a Docker volume). On hosts with an ephemeral filesystem, use Supabase or the data is lost on every redeploy.

### Run with Node

```bash
npm ci
npm run build
ALLOWED_ORIGINS=https://umarxon7887.github.io DEMO_MODE=true npm start
```

### Run with Docker

```bash
docker build -t modalink-api .
docker run -d -p 3000:3000 -v modalink-data:/data \
  -e ALLOWED_ORIGINS=https://umarxon7887.github.io -e DEMO_MODE=true modalink-api
```

With Supabase, pass the public values at build time: `docker build --build-arg NEXT_PUBLIC_SUPABASE_URL=… --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=… -t modalink-api .`
Pass the secrets (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `FAL_KEY`) at run time with `-e` or `--env-file`, never in the image.

Hosts that build a Dockerfile from the GitHub repo work the same way: Render, Railway, Fly.io, or a VPS.
Free tiers usually sleep, so the first request after a pause takes 20–60 s.

### Health check

`GET /api/health` → `200 {"ok":true,"store":"local"|"supabase","demo":true|false}`

```bash
curl https://api.example.com/api/health
```

Check CORS from the frontend origin:

```bash
curl -i -X OPTIONS https://api.example.com/api/page-data/katalog -H "Origin: https://umarxon7887.github.io" -H "Access-Control-Request-Method: GET"
```

The response must include `access-control-allow-origin: https://umarxon7887.github.io`.

## 2. Frontend on GitHub Pages

The workflow is `.github/workflows/pages.yml`. It builds on every push to `main`, or on a manual run.

1. Deploy the API first and note its URL, for example `https://modalink-api.onrender.com`.
2. In GitHub, go to the repo → **Settings → Secrets and variables → Actions → Variables** → **New repository variable**:
   - `NEXT_PUBLIC_API_URL` = the API URL, with no trailing slash (required)
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`: only for Supabase mode. These are public keys.
   - `PAGES_BASE_PATH`: only for a custom domain. Set it to `/`. By default the base path is `/<repo name>`.
3. Go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Go to **Actions → "Deploy frontend to GitHub Pages" → Run workflow**, or push to `main`.
5. On the API server, set `ALLOWED_ORIGINS=https://<user>.github.io`.
6. Supabase mode only. Under Authentication → URL Configuration, add the redirect URL
   `https://<user>.github.io/modalink/auth/confirm/`. If your email template links to `/auth/callback`, change it to `/auth/confirm/`.

### Static-hosting limits

- Pages render in the browser: the first view shows a loading skeleton, and pages have no per-page SEO/Open Graph tags.
- Dynamic URLs (`/w/<slug>`, `/d/<handle>`, …) are not files on Pages. `404.html` redirects once to a placeholder page,
  which then puts the real URL back in the address bar (`app/not-found.tsx`). Links to these pages inside the app
  do a full page load.
- Without the API server, the frontend shows "Server bilan aloqa yo'q" on every data page.
