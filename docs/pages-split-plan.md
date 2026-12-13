# Plan: Static frontend on GitHub Pages + separate API server

**Complexity**: Large. About 25 pages move from server-rendered to client-rendered. Auth moves from cookies to Bearer tokens.
**Branch**: `pages-split` (not merged into `main`).

## Summary

One codebase, two build targets:

| Target | Command | Output | Hosts |
|---|---|---|---|
| **pages** (frontend) | `npm run build:pages` | `out/` (static HTML/JS) | GitHub Pages, `https://<user>.github.io/modalink/` |
| **api** (Cloudflare) | `npm run deploy:cf` (OpenNext) | Worker | Cloudflare Workers ([deploy-cloudflare.md](deploy-cloudflare.md)) |
| **server** (full app, Node) | `npm run build && npm start` | Node server | local dev, e2e, any Node host |

The static frontend calls the API through `NEXT_PUBLIC_API_URL`. When that variable is empty, it calls the same origin, so `next start` stays a complete app and the existing e2e suite keeps testing it.

## Patterns to mirror

| Category | Source | Pattern |
|---|---|---|
| API errors | `lib/api.ts` `handle()` / `errorResponse()` | `{error:{code,message_uz}}` + HTTP status |
| Data access | `lib/data/index.ts` `getRepo()` | local JSON store or Supabase (service role), same `Repo` interface |
| Session | `lib/data/session.ts` `getSessionUser()` | the only place that resolves the caller |
| Client data | `lib/editor/use-work.ts` | TanStack Query `useQuery` |
| Tests | `tests/*.test.ts` (vitest, pure logic), `e2e/*.spec.ts` (Playwright against `next start` in DEMO_MODE) | |

## Design decisions

1. **Exclude server files from the static build.** `BUILD_TARGET=pages` sets `output:'export'`, `trailingSlash`, `images.unoptimized`, `basePath`, and `pageExtensions:['tsx']`. Every route handler is `route.ts` and the proxy is `proxy.ts`, so `.ts` files drop out of routing in that build, with no files moved. Pages and layouts are all `.tsx`.
2. **Page data via loaders.** Each page's server-side data code moves into `lib/page-data/*.ts`, one loader per page. A loader returns `{data}`, `{redirect}` or `{notFound}`. A single route, `GET /api/page-data/[name]?…`, runs the loaders. Every `page.tsx` becomes a thin client view that uses `usePageData(name, params)` (TanStack Query) and renders the same components as before. Markup that lived in server pages moves to `components/pages/*`.
3. **Dynamic routes** (`/w/[slug]`, `/d/[handle]`, `/t/[slug]`, `/studio/[workId]`, `/takliflar/[id]`, `/xabarlar/[id]`, `/yarmarka/[slug]`, `/hamjamiyat/*/[…]`, `/learn/[lesson]`, `/[handle]`):
   - `generateStaticParams` emits a single placeholder page, `/w/_/`.
   - Pages serves `404.html` for any unknown URL. Its inline script matches the path against the known route patterns and redirects to the placeholder with `?__p=<real path>`.
   - The placeholder restores the real URL with `history.replaceState`, and `useRouteParam()` reads the param from the real path.
   - This is the standard SPA-on-Pages fallback. URLs stay unchanged, and no `Link` changes are needed. Opening a dynamic URL costs one extra redirect.
4. **Auth: Bearer instead of cookies.** Cross-site cookies are blocked by browsers, so cookie auth can't work between the two domains.
   - **Server:** `getSessionUser()` reads `Authorization: Bearer <token>` first and falls back to the cookie for same-origin.
     - Supabase: `auth.getUser(token)`.
     - Local/DEMO: the HMAC-signed session string, which `/api/auth/local` now also returns in its JSON.
   - **Client:** `apiFetch()` attaches the token.
     - Local mode: from `localStorage`.
     - Supabase: the browser Supabase session's `access_token`.
   - **Email links** land on a new static page, `/auth/confirm`, which verifies in the browser (`verifyOtp` / `exchangeCodeForSession`). The server route `/auth/callback` stays for same-origin use.
5. **CORS** is handled in `proxy.ts` for `/api/*`. It allows only origins listed in `ALLOWED_ORIGINS`, answers `OPTIONS` preflights, and does not send `Allow-Credentials` because tokens aren't cookies. The proxy matcher now also covers `/api/files`.
6. **Media URLs.** The API returns root-relative URLs: `/api/files/…`, and `/demo/…` (from `public/`).
   - `apiFetch()` rewrites them inside JSON responses to `NEXT_PUBLIC_API_URL + path`. That is one central place, so the ~38 `<img>` sites stay unchanged.
   - Draft files can't send a Bearer header from an `<img>` tag. The local store therefore issues HMAC-signed URLs (`?exp=&sig=`), the same idea as Supabase signed URLs.
7. **Header user.** The root layout no longer reads the session. `Header` loads the current user from `/api/page-data/header`.
8. **What stays server-only:** AI calls, the database, file storage, PDF generation, all secrets. The Pages build contains only `NEXT_PUBLIC_*` values.

## Files to change (main ones)

| File | Action |
|---|---|
| `next.config.ts` | UPDATE: two targets |
| `lib/api-client.ts` | CREATE: `API_URL`, `BASE_PATH`, `apiFetch`, `assetUrl`, token store |
| `lib/page-data/*`, `app/api/page-data/[name]/route.ts` | CREATE: loaders |
| `lib/use-page-data.tsx`, `lib/route-param.ts` | CREATE: client hooks |
| `app/**/page.tsx` (25) | UPDATE: client views |
| `components/pages/*` | CREATE: markup moved out of server pages |
| `lib/data/session.ts`, `app/api/auth/local/route.ts`, `components/auth/sign-in-form.tsx` | UPDATE: Bearer |
| `app/auth/confirm/page.tsx` | CREATE |
| `proxy.ts` | UPDATE: CORS |
| `lib/data/local.ts`, `app/api/files/[...path]/route.ts` | UPDATE: signed file URLs |
| `app/not-found.tsx` | UPDATE: SPA fallback script |
| `app/api/health/route.ts` | CREATE |
| `open-next.config.ts`, `wrangler.jsonc`, `docs/deploy-cloudflare.md`, `.github/workflows/deploy-api.yml` | CREATE (Cloudflare Workers) |
| `lib/images.ts` | UPDATE: sharp on Node, Cloudflare Images binding on Workers |
| `.github/workflows/pages.yml` | CREATE |
| client components calling `fetch("/api…")` | UPDATE: `apiFetch` |

## Tasks

1. Add `lib/api-client.ts` and switch every client `fetch('/api…')` to `apiFetch`. Check: `npm run typecheck`.
2. Bearer auth in `session.ts`, the local auth route and the sign-in form; add `/auth/confirm`. Check: e2e sign-in.
3. Page loaders, the page-data route and the client hooks; convert the pages one by one. Check: typecheck plus e2e.
4. Dynamic placeholders and the 404 fallback. Check: run the static build, serve `out/` locally, and open a deep link.
5. CORS, signed file URLs, health route. Check: a split smoke test (static on one port, API on another).
6. Pages workflow, Cloudflare Workers config (OpenNext), docs.
7. Full validation.

## Validation

```bash
npm run typecheck && npm run lint && npm test
npm run build && npm run e2e          # server target, same origin
npm run build:pages                   # static target → out/
```

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Loss of SSR (first paint shows loading skeleton; no per-page `<title>`/OG tags) | certain | acceptable for the MVP; per-page titles are set on the client |
| Deep links take one extra redirect via 404.html | certain | documented; within-app `Link` navigation falls back to a full load |
| Supabase email links must point to the Pages URL | medium | `/auth/confirm` + add the Pages URL to Supabase redirect allow-list (doc) |
| Free API hosts sleep (cold start) | medium | health endpoint; documented |
| Local JSON store on a container loses data on redeploy | medium | use a volume or Supabase in production (doc) |
