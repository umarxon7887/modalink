# Build plan (spec §9), tied to acceptance criteria (spec §10)

Legend: AC = §10 functional criterion, QC = quality criterion.

## Phase 1 — Architecture & plan
- [x] recon.md, features.csv, architecture.md, plan.md, decisions.md

## Phase 2 — Skeleton
- [x] Tokens (§8) in `app/globals.css` (`@theme`), contrast check (QC colours)
- [x] Primitives: Button, IconButton, Chip, Badge, Card, SegmentedControl, Slider, Skeleton, Dialog, Toast, Avatar
- [x] Header (logo, nav, credit counter, avatar), stub pages for every route
- [x] `/design` page with every primitive (design check)
- Done when: navigation works across all routes; `npm run build` passes.

## Phase 3 — Data & auth
- [x] `supabase/migrations/0001_init.sql` (§6 + RLS + buckets + match_works)
- [x] Repo interface; local + Supabase implementations
- [x] Auth: magic link + Google (Supabase), demo cookie (local)
- [x] Profile form (ism, handle, shahar, o'quv yurti, bitirish yili)
- [x] Seed: 8 designers, 24 published works (`npm run seed`)
- Done when: AC1 sign up → profile → `/studio`.

## Phase 4 — Studio home (§3.1)
- [x] Hero, tool cards, My works grid + empty state, Learn row, lessons
- [x] "Yangi ish" → POST /api/works → `/studio/[id]`
- Done when: AC2 first half.

## Phase 5 — Editor canvas (§3.2)
- [x] Two-panel layout, top bar (rename, status), left tools, bottom prompt bar, right 4 tabs
- [x] Konva: upload, pen, eraser, templates, undo/redo, PNG export → `/sketch`
- [x] History tab, autosave (PATCH, debounce 1 s)
- Done when: AC2 (refresh keeps work).

## Phase 6 — F1 render
- [x] fal.ts (timeout, retry, fallback), translate, `/api/ai/render`, storage
- [x] Skeleton + staged text, compare slider, DEMO_MODE, ai_jobs, credits
- Done when: AC3, AC10 (errors in Uzbek).

## Phase 7 — F2–F4 + Qaytarish
- [x] Variants tab (palettes, HEX, 2x2, ★, "Asosiy qilish")
- [x] Brush mask (#7D3FC9 50%), size slider, Tozalash, `/api/ai/edit` (sharp composite)
- [x] Fabric chips + print upload, `/api/ai/fabric`
- [x] Revert + "AI · N-variant" labels
- Done when: AC4, AC5, AC6.

## Phase 8 — F5–F8
- [x] `/api/ai/analyze` (Claude structured output + zod), Advisor + Tags tabs
- [x] Publish dialog, `/publish` (slug, embedding, style_summary), success modal
- [x] `/w/[slug]` story page, `/d/[handle]` profile
- Done when: AC7, AC8, AC9.

## Phase 9 — Katalog & polish
- [x] `/katalog` masonry, filters, AI search, save
- [x] Motion, reduced motion, a11y labels, keyboard (Cmd/Ctrl+Z, B, Enter), mobile view-only editor
- [x] Playwright demo chain with DEMO_MODE; key-leak check on `.next/`
- Done when: AC10 search, QC1–QC5.

# Platform build plan (modalink-platform-spec.md §9)

## Stage 0 — Studio hardening
- [x] AI daily limit enforced; search IP limit + cache
- [x] 0002_rls_hardening.sql
- [x] Local auth: prod 404, HMAC cookie, file ownership
- [x] Saves rule, sharp pixel limit, variant count, eslint ignores, raw HEX → tokens
- [x] Button colour rule (decisions #15)
- [ ] Real-key smoke test (needs the owner's keys — decisions #17)

## Stage 1 — Roles and organization
- [x] 0003 migration (orgs + offers schema written in one file; decisions #18)
- [x] Repo: organizations, members, news (local + Supabase)
- [x] /kirish role cards (step 1) → email (step 2) → /profil/yangi (step 3); business → /tashkilot/yangi
- [x] orgAutofill (Claude structured + demo), SSRF-safe site fetch
- [x] /t/[slug] org page (header, stats, news); header nav Katalog · Studio · Hamjamiyat · Takliflar · Yarmarka + role badge

## Stage 2 — Offer creation (AI brief)
- [x] Offer repo (local + Supabase), schemas (Brief, OfferTags, questions)
- [x] structureBrief / refineBrief (Claude structured + zod; deterministic demo parser, unit-tested)
- [x] /takliflar/yangi: type tabs, request box (image, voice where supported), brief card, clarifying-question chips, contest fields, draft / publish
- [x] /takliflar (business list), /takliflar/[id], org page open offers, OfferCard, MatchBadge/WhyFit/AiSummaryBar

## Stage 3 — Matching and "nega mos"
- [x] lib/matching.ts (0.6/0.25/0.15 formula, 55–100 %, adj clamp, open_to ranking) + unit tests
- [x] Repo.workSims (pgvector match_works or lexical), offer_matches, match_designers RPC (0003)
- [x] explainMatches (Claude batch, structured; demo builds specific reasons from each designer's works), 10-min query_hash cache
- [x] preview-matches (debounced, no save), publish → embedding + top-12 offer_matches + notifications
- [x] Katalog: understood chips (removable), MatchBadge + hover/focus "nega mos", Ishlar/Dizaynerlar, Mato/Tajriba/ready filters, sort (Yangi/Mashhur/AI: menga mos), curated blocks

## Stage 4 — Responses
- [x] applications repo (local + Supabase), ApplicationInput, STAGES
- [x] summarizeResponses / pickBestWorks (Claude + demo), buildResponses (scores from offer_matches or computed + reasons)
- [x] Designer: /takliflar tabs Menga mos · Hammasi · Mening javoblarim; reply dialog with AI-preselected works
- [x] Business: /takliflar/[id] Solishtirish (subgrid-aligned cards), Kanban (@dnd-kit pointer + keyboard + "Keyingi bosqichga" button), Ro'yxat (sortable)
- [x] Stage change → notification; "Tanlandi" → offer in_progress (chat opens in stage 5)

## Stage 5 — Messages and notifications
- [x] 0004_social.sql (follows, conversations, members, messages, posts, likes, comments, poll votes, notifications; select-only RLS; messages in supabase_realtime)
- [x] Repo: conversations, members, messages, unread counts; chat service (openDirect, requireMember, sendMessage + notifications)
- [x] APIs: conversations, messages (before/after paging), read, notifications (+ read)
- [x] ChatView / MessageBubble / WorkAttachment / ConversationList; /xabarlar, /xabarlar/[id]; polling 3 s, Supabase Realtime trigger
- [x] NotificationBell + messages link with unread totals; "Bog'lanish" dialog with "AI bilan aniqlashtirish" brief card
- [x] "Tanlandi" → direct chat with a system message

## Stage 6 — Profile extension
- [x] follows (repo + API, follower_count), PATCH /api/profile (services, favourite work + quote, education, open_to)
- [x] /d/[handle]: cover, open-to badges, winner badge slot, stats, Kuzatish / Bog'lanish, personal link + PDF (print CSS), tabs, left column (AI summary, favourite work, services, education), owner editor sheet
- [x] /{handle} personal link redirect; org page Kuzatish + Xabar yozish

## Stage 7 — Community
- [x] lib/contest.ts (60/40 formula, vote rules) + tests; posts/likes/comments/polls/votes/judge repo
- [x] Feed (/hamjamiyat): filters, composer (works, "Hamkor izlayapman"), PostCard/PollPost, likes, one-level comments, share, "Yozish"; right column AI collaborator suggestions, rooms, contest banner; Moda yangiliklari
- [x] Studio Variants "Hamjamiyatdan so'rash" → poll post (images copied to a public path)
- [x] Idea rooms: list, room = ChatView + join, pinned moodboard + palette, shared Studio project (collaborators), rules
- [x] Contests: list + page (hero, InfoPills, task, 60/40 bars, judges, tabs, VoteButton ≤3/not own, judge 1–10, finalize → final_score, winner badge, notifications); /studio?for_offer → publish auto-submits
- [x] Platform seed: 5 orgs, 6 offers + 9 responses, contest with 8 entries/votes, 4 rooms, 10 posts; 9th seed designer

## Stage 8 — Fair
- [x] 0005_events.sql (events, participants, 10-minute slots; partial unique index one-slot-per-business)
- [x] lib/fair.ts rules + backtracking planner (tests); events repo with atomic "book if free"
- [x] /yarmarka, /yarmarka/[slug]: hero + InfoPills, register as designer / business stand (12 slots), stats, businesses grid, AI "shu 3 biznes" with reasons and SlotPicker, "Uchrashuvlarni band qilish", my meetings, program
- [x] Booking notifications to designer and business; seed event with 5 businesses × 12 slots

## Stage 9 — Seed, security, full demo
- [x] Seed tuned for the 5-minute demo (Atlas offer, 9 responses, contest voters, fair)
- [x] e2e/security.spec.ts (draft file access, role guards, vote limits, local login guard) + tests/ssrf.test.ts
- [x] e2e/00-full-demo.spec.ts: Studio → brief → matches + "nega mos" → reply → compare → select → chat → vote → fair booking
- [x] primary-hover token darkened for AA; components.md, README updated
- [ ] Real-key smoke test (needs owner's keys — decisions #17)

## Stage 10 — Second-priority items and earlier cuts
- [x] AI Mixer in idea rooms: two published works → fal nano-banana-2/edit (demo: procedural blend), AI chat message with "Studio'da ochish" / "Yana variant"
- [x] "AI narx taklif qiladi" for services: market baseline (other services + responses) + Claude, clamped to the baseline
- [x] Katalog "Rang" filter (12 colour families from tag hex)
- [x] Work views (0006_views.sql, one per viewer per day, salted hash) → "Haftaning dizayneri" = saves + views
- [x] Organization logo upload (256 px PNG, stable /api/orgs/[id]/logo URL)
- [x] Onboarding step 3 "3 ta ishingizni yuklang": up to 3 photos → analysed, published, style summary filled
- [x] Server-side PDF portfolio (@react-pdf/renderer) at /api/portfolio/[handle]
- [x] e2e/extras.spec.ts (5 tests) + vitest for blend, price baseline, colour families
