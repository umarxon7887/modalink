# Build plan (spec §9), tied to acceptance criteria (spec §10)

Legend: AC = §10 functional criterion, QC = quality criterion.

## Phase 1 — Architecture & plan
- [x] recon.md, features.csv, architecture.md, plan.md, decisions.md

## Phase 2 — Skeleton
- [ ] Tokens (§8) in `app/globals.css` (`@theme`), contrast check (QC colours)
- [ ] Primitives: Button, IconButton, Chip, Badge, Card, SegmentedControl, Slider, Skeleton, Dialog, Toast, Avatar
- [ ] Header (logo, nav, credit counter, avatar), stub pages for every route
- [ ] `/design` page with every primitive (design check)
- Done when: navigation works across all routes; `npm run build` passes.

## Phase 3 — Data & auth
- [ ] `supabase/migrations/0001_init.sql` (§6 + RLS + buckets + match_works)
- [ ] Repo interface; local + Supabase implementations
- [ ] Auth: magic link + Google (Supabase), demo cookie (local)
- [ ] Profile form (ism, handle, shahar, o'quv yurti, bitirish yili)
- [ ] Seed: 8 designers, 24 published works (`npm run seed`)
- Done when: AC1 sign up → profile → `/studio`.

## Phase 4 — Studio home (§3.1)
- [ ] Hero, tool cards, My works grid + empty state, Learn row, lessons
- [ ] "Yangi ish" → POST /api/works → `/studio/[id]`
- Done when: AC2 first half.

## Phase 5 — Editor canvas (§3.2)
- [ ] Two-panel layout, top bar (rename, status), left tools, bottom prompt bar, right 4 tabs
- [ ] Konva: upload, pen, eraser, templates, undo/redo, PNG export → `/sketch`
- [ ] History tab, autosave (PATCH, debounce 1 s)
- Done when: AC2 (refresh keeps work).

## Phase 6 — F1 render
- [ ] fal.ts (timeout, retry, fallback), translate, `/api/ai/render`, storage
- [ ] Skeleton + staged text, compare slider, DEMO_MODE, ai_jobs, credits
- Done when: AC3, AC10 (errors in Uzbek).

## Phase 7 — F2–F4 + Qaytarish
- [ ] Variants tab (palettes, HEX, 2x2, ★, "Asosiy qilish")
- [ ] Brush mask (#7D3FC9 50%), size slider, Tozalash, `/api/ai/edit` (sharp composite)
- [ ] Fabric chips + print upload, `/api/ai/fabric`
- [ ] Revert + "AI · N-variant" labels
- Done when: AC4, AC5, AC6.

## Phase 8 — F5–F8
- [ ] `/api/ai/analyze` (Claude structured output + zod), Advisor + Tags tabs
- [ ] Publish dialog, `/publish` (slug, embedding, style_summary), success modal
- [ ] `/w/[slug]` story page, `/d/[handle]` profile
- Done when: AC7, AC8, AC9.

## Phase 9 — Katalog & polish
- [ ] `/katalog` masonry, filters, AI search, save
- [ ] Motion, reduced motion, a11y labels, keyboard (Cmd/Ctrl+Z, B, Enter), mobile view-only editor
- [ ] Playwright demo chain with DEMO_MODE; key-leak check on `.next/`
- Done when: AC10 search, QC1–QC5.
