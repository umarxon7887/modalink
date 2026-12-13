# ModaLink — Design v2 migration brief (for Claude Code on the device)

Owner approved the "premium" HTML prototype and wants the **real app** (`~/replica-studio/modalink`, Next 16 + Supabase/local JSON + DEMO_MODE) fully re-skinned and re-laid-out to match it, using the 200+ AI images in `modalink-rasmlar/`. End result: the live app, with real DB + auth, looks and feels like the prototype. AI providers stay mocked/abstract as today (do not add real keys, do not call paid APIs).

UI copy language: **Uzbek (Latin)**. Code/comments: English.

## 0. Source material (all inside the repo)

- `docs/design-v2/prototype/*.html` + `ml.css` + `app.js` + `data.js` — the approved prototype. Open `docs/design-v2/prototype/02-katalog.html` etc. in a browser. `png/*.png` = 1440×1024 screenshots of every screen.
- Screen ↔ route map (prototype file → app route):
  | Prototype | App route |
  |---|---|
  | 00-dizayn-tizimi | `/design` (living style guide) |
  | 01-kirish | `/kirish` + `(marketing)/` landing |
  | 02-katalog | `/katalog` |
  | 03-ish-sahifasi | `/w/[slug]` |
  | 04-profil | `/d/[handle]`, `/[handle]`, `/profil/*` |
  | 05-studio / 06-muharrir | `/studio`, `/studio/[workId]` |
  | 07-hamjamiyat-lenta | `/hamjamiyat` |
  | 08-goya-xonasi | `/hamjamiyat/xonalar/[slug]` |
  | 09-tanlov | `/hamjamiyat/tanlovlar/[id]` (+ list) |
  | 10-taklif | `/takliflar/yangi` |
  | 11-javoblar (kanban) | `/takliflar/[id]` |
  | 12-kompaniya | `/t/[slug]` (+ `/tashkilot/yangi` form in same style) |
  | 13-yarmarka | `/yarmarka`, `/yarmarka/[slug]` |
  | (none) | `/xabarlar`, `/xabarlar/[id]`, `/learn/*`, `/auth/*`, `not-found` → design in the same style |

## 1. Design tokens (replace the old Apple-blue tokens everywhere)

Tailwind 4 `@theme` in `app/globals.css`:

```
--color-obsidian:#171717; --color-obsidian-2:#232323; --color-ivory:#F7F5F0; --color-ivory-2:#EFEBE3; --color-white:#FFFFFF;
--color-violet:#7654C4; --color-violet-2:#5E41A8; --color-violet-soft:#EEE8FA;   /* primary action AND AI */
--color-terracotta:#B76E50; --color-terracotta-soft:#F6E9E2;                        /* accent, deadlines */
--color-sage:#527763; --color-sage-soft:#E5EEE8;                                    /* "Ishga tayyor", success */
--color-ink:#171717; --color-grey-1:#5F5B55; --color-grey-2:#8A857D; --color-line:#E6E1D8;
radius: card 18px, button 12px, pill 20px. Borders 1px line, no heavy shadows.
```
- Fonts: **Playfair Display** (500/600 + italic 500) for headings, **Manrope** (400–800) for UI/body. Use `next/font/google`. Italic violet accent word in big titles: `Ipak yo'li <em>nafasi</em>`.
- Min text 12px. Eyebrow labels 11.5px, 700, +16% tracking, uppercase.
- **Colour rule change:** the old "blue = primary" rule is retired. Primary buttons = violet gradient (`#8466D3→#6A4BBB`), secondary = dark obsidian or white outline, terracotta for "Taklif yuborish"-type business accents. AI outputs are always marked with the ✳ spark icon + soft-violet box (`.aibox`).
- Remove every "Pro rejaga o'tish" promo; the sidebar bottom has the "AI yordamchi" card instead.

## 2. App shell

- Left **dark sidebar** 248px, sticky full-height: logo `ModaLink✳` (Playfair, spark icon violet, slowly rotating), tagline `DESIGN · CONNECT · CREATE`, nav: Bosh sahifa, Katalog, Studio (AI chip), Hamjamiyat, Biznes, Yarmarka · separator · Xabarlar (unread badge), Bildirishnomalar (badge), Profil. Active item = `#2C2A27` bg + violet icon. Bottom: AI yordamchi card + current user (avatar, name, role). Business accounts see the org logo/name.
- Top bar: global search input (placeholder "Dizayner, ish yoki uslubni so'z bilan yozing…", violet "✳ AI qidiruv" chip, submits to `/katalog?q=`), messages + bell (with dot) icon buttons, avatar menu (Profil, Sozlamalar, Chiqish).
- Unauthenticated pages (`/kirish`, landing, auth) have no sidebar — see 01-kirish.
- Use lucide-react icons with stroke 1.7 to match.
- Responsive: ≥1280 as prototype; 768–1279 collapse sidebar to icons; <768 bottom tab bar. Prototype is desktop-only, extend in the same style.

## 3. Images

Copy `modalink-rasmlar/` → `public/media/` (keep sub-folders). Convert to WebP via `sharp` script (`scripts/optimize-media.ts`, max 1600px, q80) and use `next/image` with proper `sizes`.

- `faces/d01..d40.jpg` — designer avatars. `works/dNN-1..5.jpg` — that designer's 5 works (1 = hero look, 2 = courtyard look, 3 = detail, 4 = sketch, 5 = lookbook).
- `hero/*` — banners: katalog, profil-banner, studio, tanlov, kompaniya, yarmarka, taklif, kirish-dizayner, kirish-biznes, kirish-ipak.
- `process/1..6` (work page process strip), `studio/eskiz, render, variant1..4` (Studio editor demo / DEMO_MODE outputs), `moodboard/1..6` (room), `lenta/post1..3` (feed), `materials/ipak, atlas, paxta`, `brands/ikat-atelier.png`, `team/1..3` (company team).

## 4. Seed data (real DB, not mocks)

Extend the existing seed script (Supabase + local JSON modes) so the app feels alive:
- **40 designers** = `docs/design-v2/prototype/data.js` → `ML.designers` (name, city, spec, style, school, year, ready, verified, tags, rating). Avatar = `faces/dNN`. Handles: transliterated lowercase (`malika-rahimova`).
- **200 works**: each designer gets 5 works from `works/dNN-1..5`, titles/tags/kind from `ML.works` style (generate if needed), realistic views/likes/created_at spread over the last 60 days, AI style tags, published to Katalog.
- Orgs: **Ikat Atelier** (logo brands/ikat-atelier.png, hero/kompaniya, team/1..3), Atlas Moda, SilkRoad Apparel, Nafis Studio — all fictional.
- Offers (incl. "Yozgi atlas — kapsula to'plam", 50–120 mln so'm), ~17 applications spread across kanban columns, 1 competition ("Yangi avlod atlas tanlovi", 128 entries using existing works, judge 60% / public 40%), 1 idea room ("Zamonaviy atlas" kapsula with moodboard/1..6 and chat messages), feed posts (lenta/post1..3 + works), 1 fair event ("Yosh dizaynerlar yarmarkasi", 24–25 yanvar 2027, Toshkent) with stands.
- Demo logins: designer `malika@demo.modalink.uz`, business `ikat@demo.modalink.uz` (whatever the current auth flow supports), documented in README.
- Money in so'm, years 2025–2027, all names fictional. Seed must be idempotent.

## 5. Screen requirements (beyond pixel match)

- **Katalog**: AI natural-language search box (typewriter placeholder), popular query chips (tag filters), filter dropdowns, "Faqat ishga tayyorlar" toggle, Loyihalar/Dizaynerlar segmented switch, sort tabs (Tavsiya etilgan / Yangi / Trenddagilar / Ko'p ko'rilgan), 4-col work cards (image 4:5-ish, "✳ Nega mos: 96%" pill, like heart, kind pill, designer row, italic Playfair title, tags, views/likes/time-ago), skeleton loading, infinite scroll or "Ko'proq yuklash". Kurator banner uses hero/katalog.
- **Ish sahifasi**: gallery with thumbs, tags, title with italic accent, process strip, designer card (stats, Ishga tayyor, Profilni ko'rish), dark "Hamkorlik qilmoqchimisiz?" CTA, Konsept / Materiallar / ✳ AI tahlili cards, then "{name}ning boshqa ishlari" and "✳ O'xshash ishlar".
- **Profil**: banner (hero/profil-banner), photo, name + ✓, meta, pills, stats row, actions (save, Xabar yozish, Hamkorlik taklifi), tabs, ✳ AI uslub xulosasi, Xizmatlar (with so'm prices), Ko'nikmalar, bento "Tanlangan ishlar", then all works grid + similar designers. Owner view shows edit affordances.
- **Studio / Muharrir**: as 05/06; 4-step stepper (Eskiz → AI render → Variantlar → Nashr), sketch vs render canvases, prompt box, settings panel (uslub, mato, palette, sifat, nisbat), variant strip, monthly AI quota bar. In DEMO_MODE use `studio/*` images as outputs.
- **Hamjamiyat**: composer, posts with image grids, likes/comments, ✳ AI hamkor tavsiyasi, poll, trending tags. G'oya xonasi: 3-column (info/tasks/participants · moodboard + sketches + ✳ AI Mixer · group chat with AI message).
- **Biznes**: Taklif = 3 steps (g'oya → ✳ AI brif → mos dizaynerlar with "✳ Nega mos" reason + mini-portfolio). Javoblar = 5-col kanban (drag & drop if feasible), floating ✳ "AI solishtirish tayyor" bar. Kompaniya = dark hero, stats, recent collaborations, open offers, team, ✳ AI xulosa.
- **Yarmarka**: hero with countdown, stands grid, ✳ AI marshrut, program timeline, stats, partner brands.
- **Empty / loading / error states** for every list, in the same style (soft ivory illustration area, Playfair title, one action).

## 6. Motion (owner explicitly wants it alive, not "pasted cards")

Copy the motion layer from `prototype/ml.css` (section `/* motion */`) as a shared CSS module or Tailwind utilities:
staggered rise-in of page sections and grid items; card hover lift + image slow zoom; violet gradient button hover; shimmer sweep on `.aibox`; rotating spark icons; pulsing green "ready" dot; progress bars grow; stat numbers count up on view; skeleton shimmer while loading; toast for realtime notifications (bottom-right, dark); hero Ken-Burns. Respect `prefers-reduced-motion`. No layout shift.

## 7. Process & guardrails

1. Create branch `design-v2`. Commit in small steps (tokens/shell → images+seed → each screen group).
2. Keep all existing data flows, API routes, auth and RLS logic; this is a UI/UX + seed job. Don't break tests: run typecheck, vitest, build, and e2e after each group; update snapshots/selectors only where the UI legitimately changed.
3. Don't touch `.env*`, don't add real AI keys, don't call paid APIs; AI stays mocked via DEMO_MODE.
4. Where the prototype is silent, extend in the same style (tokens, components, motion). Prefer shared components: `Sidebar`, `Topbar`, `WorkCard`, `DesignerCard`, `AIBox`, `Pill`, `StatTile`, `SectionHeader`, `HeroBanner`, `Skeleton`, `Toast`.
5. At the end: run the app locally (`npm run dev` in local JSON mode), take screenshots of every route at 1440×1024 into `docs/design-v2/screens/`, and write `docs/design-v2/REPORT.md` (what changed, how to run, demo logins, known gaps).
