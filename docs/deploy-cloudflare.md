# Deploy: API on Cloudflare Workers + frontend on GitHub Pages

The app is split in two (design: [pages-split-plan.md](pages-split-plan.md)):

| Part | What | Where |
|---|---|---|
| **Frontend** | static HTML/JS (`npm run build:pages` → `out/`) | GitHub Pages: `https://<user>.github.io/modalink/` |
| **API** | the Next.js route handlers (`/api/*`), built with [OpenNext for Cloudflare](https://opennext.js.org/cloudflare) | Cloudflare Workers: `https://modalink-api.<account>.workers.dev` |

The frontend calls the API through `NEXT_PUBLIC_API_URL`. It sends `Authorization: Bearer <token>` (the Supabase access token), never cookies.

## What a Workers deployment needs

| Requirement | Why |
|---|---|
| **Supabase** (database + Storage) | Workers have no persistent disk. The local JSON store (`.data/`) does not work there: writes vanish after each request. |
| **Workers Paid plan** (US$5/month), recommended | The free plan allows 10 ms CPU per request, and Next.js alone often uses more. It also caps the bundle at 3 MB gzip; ours is about 2.6 MB. |
| **Cloudflare Images binding** (`IMAGES`, already in `wrangler.jsonc`) | Replaces `sharp`, which is a native module and cannot load on Workers. It handles upload resizing, the logo crop, the brush-mask overlay and dominant colour (`lib/images.ts`). The free tier includes 5,000 unique transformations per month. |

## 1. One-time setup

```bash
npm ci
npx wrangler login                 # opens the browser, sign in to Cloudflare
```

### Settings

Public settings are build-time values. Next.js inlines `NEXT_PUBLIC_*` during the build, so they must be in the environment
(or `.env.local`) when you run `npm run build:cf`:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<project>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon / publishable key (public) |

Plain variables live in `wrangler.jsonc` → `vars` and are already set:

| Variable | Value |
|---|---|
| `ALLOWED_ORIGINS` | `https://umarxon7887.github.io`: the Pages origin, without a path. Comma-separate several. |
| `DEMO_MODE` | `false`. Set it to `true` only for text-only demos (see limits below). |

Secrets are stored encrypted by Cloudflare. Never put them in `wrangler.jsonc` or git:

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY   # server-only Supabase key
npx wrangler secret put ANTHROPIC_API_KEY           # Claude: analysis, briefs, matching
npx wrangler secret put FAL_KEY                     # image renders / variants / edits
```

For `npx wrangler dev`, put the same secrets in `.dev.vars` (git-ignored), one `NAME=value` per line.

## 2. Build and deploy

```bash
npm run build:cf        # next build + OpenNext → .open-next/
npm run deploy:cf       # build + upload the Worker
```

Wrangler prints the Worker URL, for example `https://modalink-api.<account>.workers.dev`.

To test locally in the real Workers runtime first:

```bash
npm run preview:cf      # http://localhost:8787
```

### Check it

```bash
curl https://modalink-api.<account>.workers.dev/api/health
# {"ok":true,"store":"supabase","demo":false}

curl -i -X OPTIONS https://modalink-api.<account>.workers.dev/api/page-data/katalog \
  -H "Origin: https://umarxon7887.github.io" -H "Access-Control-Request-Method: GET"
# must include: access-control-allow-origin: https://umarxon7887.github.io
```

`"store":"local"` means the Supabase variables were missing at build time. Rebuild with them set.

## 3. Deploy from GitHub Actions (optional)

`.github/workflows/deploy-api.yml` deploys the Worker on every push to `main` that changes server code, or on a manual run.
Set these in GitHub → Settings → Secrets and variables → Actions:

- Secrets: `CLOUDFLARE_API_TOKEN` (Cloudflare dashboard → My Profile → API Tokens → "Edit Cloudflare Workers" template), `CLOUDFLARE_ACCOUNT_ID`
- Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

The Worker secrets (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `FAL_KEY`) stay in Cloudflare (step 1). The job never sees them.
The job is skipped while `CLOUDFLARE_API_TOKEN` is not set.

## 4. Frontend on GitHub Pages

1. In GitHub, go to repo → **Settings → Secrets and variables → Actions → Variables** and add:
   - `NEXT_PUBLIC_API_URL` = the Worker URL, with no trailing slash
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (same values as the Worker)
2. Go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Go to **Actions → "Deploy frontend to GitHub Pages" → Run workflow**, or push to `main`.
4. In Supabase, go to **Authentication → URL Configuration**:
   - Site URL: `https://umarxon7887.github.io/modalink/`
   - Redirect URLs: add `https://umarxon7887.github.io/modalink/auth/confirm/`
   - If your email template links to `/auth/callback`, change it to `/auth/confirm/`.

## Workers compatibility of the API routes

| Area | Routes | On Workers | Fix / workaround |
|---|---|---|---|
| Image processing (`sharp`) | `works/[id]/sketch`, `ai/brief` (image), `ai/fabric`, `ai/edit`, `onboarding/works`, `orgs/[id]/logo` | ✅ with the `IMAGES` binding | `lib/images.ts` picks sharp on Node and Cloudflare Images on Workers. Resize, crop, JPEG and colour were tested in `wrangler dev`. |
| Brush-edit purple overlay | `ai/edit` | ⚠️ verify after the first deploy | Uses Images `draw()`. The local simulator ignores `draw`, so it could not be tested locally. If the overlay is not applied, the route returns an error instead of sending an unmarked image. |
| Portfolio PDF (`@react-pdf/renderer`) | `portfolio/[handle]` | ❌ the library reads font data from disk | The route returns 501. With `NEXT_PUBLIC_SERVER_PDF=0` (the Pages workflow default), the "PDF portfolio" button prints the print-styled profile page (browser → Save as PDF). |
| Local JSON store, `/api/files` (`node:fs`) | all routes in local mode | ❌ no persistent disk | Use Supabase (signed Storage URLs). `/api/files` is unused in Supabase mode. |
| DEMO_MODE pictures (SVG → PNG) | `ai/render`, `ai/variants`, `ai/edit`, `ai/fabric`, room mixer | ❌ no SVG rasteriser | These return a clear error. Use real AI (`FAL_KEY`), or run DEMO_MODE on a Node server. Text demos (briefs, search, matching) still work. |
| Long AI calls (fal, Claude: 10–60 s) | `ai/*` | ✅ | Workers do not count time spent waiting on `fetch` as CPU. There is no wall-clock limit while the client stays connected. |
| Rate limits (`lib/rate-limit.ts`, in memory) | `search`, `portfolio`, AI limits | ⚠️ per isolate | Each Worker isolate counts separately, so limits are looser. The AI daily limit is stored in the database and still holds. |
| `proxy.ts` (CORS, Supabase cookie refresh) | all | ✅ (OpenNext marks Node middleware experimental) | CORS was tested in `wrangler dev`. |
| `export const maxDuration` | `portfolio` | ignored | — |
