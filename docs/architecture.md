# ModaLink Studio — architecture

Reviewed against spec §4–7 (replica-architect pass, 2026-12-12). Where this file
and the spec differ, the spec wins and the difference is logged in
`docs/decisions.md`.

## Stack (one line of why each)

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16 App Router, TypeScript strict | UI + route handlers in one deployable |
| UI | Tailwind v4 + shadcn-style primitives (Radix where needed) + lucide-react | tokens from §8, consistent 1.75px icons |
| Canvas | react-konva | pen, eraser, brush mask, PNG export |
| Compare | react-compare-slider | ready before/after slider |
| State | Zustand (editor), TanStack Query (server data) | small, enough |
| Validation | zod | API input + Claude JSON output |
| Motion | Framer Motion springs, `MotionConfig reducedMotion="user"` | §8 motion rules |
| Backend | Supabase (Auth, Postgres + pgvector, Storage, Edge Function `embed`) | one service |
| AI | `@fal-ai/client` (images), `@anthropic-ai/sdk` (Claude `claude-sonnet-5-5`) | §4 |
| Images server-side | sharp (already a Next dependency) | composite purple mask for F3 |
| Tests | Vitest (pure logic), Playwright (demo chain, DEMO_MODE) | §5 |

## Runtime modes

Two switches, both read **only on the server**:

| Env | Effect |
| --- | --- |
| `DEMO_MODE=true` | every AI call returns a prepared result from `public/demo/` after 2–3 s; `ai_jobs.status='demo'` |
| Supabase env vars absent | data layer uses the **local store** (`.data/db.json` + `.data/files/`), auth is a single demo designer cookie |

So the full 8-step demo runs offline (spec §10 "internet uzilganda ham") and
before any account exists. Adding Supabase keys switches the same screens to
real auth/DB/storage with no UI change.

## Modules

```
lib/data/types.ts        Profile, Work, Version, AiJob (mirror of SQL)
lib/data/repo.ts         Repo interface (profiles, works, versions, saves, aiJobs, storage, search)
lib/data/local.ts        JSON-file implementation (dev / demo)
lib/data/supabase.ts     Supabase implementation (service role on server, RLS for anon reads)
lib/data/index.ts        getRepo(), getCurrentUser()
lib/ai/fal.ts            runImageEdit(task, prompt, images[]) → timeout 90 s, 1 retry, fallback model
lib/ai/claude.ts         translate(), analyze(), parseSearch()
lib/ai/prompts.ts        §4.2 prompts, English
lib/ai/demo.ts           DEMO_MODE results + delay
lib/ai/run.ts            wraps a task: credits, ai_jobs log, error → {code,message_uz}
lib/schemas/*.ts         zod: API bodies, AnalyzeResult
lib/credits.ts           daily reset + soft limit 20 (pure, tested)
lib/style-summary.ts     §7 style_summary (pure, tested)
lib/search.ts            lexical scorer used locally and as SQL fallback (pure, tested)
components/studio/*      Canvas, RenderPanel, PromptBar, VariantsTab, AdvisorTab, HistoryTab, TagsTab, PublishDialog
```

## Data model

Spec §6 SQL verbatim as `supabase/migrations/0001_init.sql`, plus:
check constraints on `status`, `visibility`, `kind`; `updated_at` trigger;
indexes on every FK; `match_works()`; RLS policies; storage buckets.

RLS summary: `profiles` readable by all, writable by self. `works` readable
when `status='published'` (public or link) or owner; writable by owner.
`versions` readable when parent work readable; writable by owner. `saves`
own rows. `ai_jobs` insert/read own. Katalog queries add
`visibility='public'` so link-only works never list (F8).

Storage: `works` bucket **private**, server hands out signed URLs (7 days);
`avatars` public.

## API (spec §7, unchanged) + additions

| Route | Who | Flow |
| --- | --- | --- |
| POST/GET `/api/works`, GET/PATCH `/api/works/:id` | owner | F01 |
| POST `/api/works/:id/sketch` | owner | F01 |
| POST `/api/works/:id/revert` | owner | F03 (addition: "Qaytarish" as one atomic call) |
| POST `/api/ai/{translate,render,variants,edit,fabric,analyze}` | owner | F01 |
| POST `/api/works/:id/publish` | owner | F01 |
| POST `/api/search` | anyone | F02 |
| POST/DELETE `/api/saves` | signed in | F02 |
| PATCH `/api/versions/:id` | owner | star a variant (addition) |
| GET `/api/files/[...path]` | local mode only | serves `.data/files` with the same access rules |
| POST `/api/profile` | signed in | onboarding |

Error shape everywhere: `{error:{code,message_uz}}` with codes
`unauthorized | validation | ai_timeout | ai_failed | limit_reached | not_found`.

## Parts that bite

- fal URLs are temporary → download immediately, store, then write `versions`.
- F3 without a real mask param: server composites mask at 50% #7D3FC9 onto
  the render (sharp) and sends [render, marked] to nano-banana-2/edit.
- `gte-small` is English-only, ≤512 tokens → embed English tags only; Uzbek
  query → Claude → `keywords_en` first.
- Uploads: PNG/JPG ≤10 MB checked on server (magic bytes, not extension).
- Credits are display-only (soft warning), reset daily by date compare.
- Keys never reach the client: no `NEXT_PUBLIC_` on secrets; build output is
  grepped in CI/test.

## Build order

Spec §9 phases 1–9, vertical slice = phases 4–6 (new work → sketch → render).
