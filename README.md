# ModaLink Studio

Hackathon MVP of the ModaLink designer studio: sketch → AI render → colour variants → brush edit →
AI advisor and tags → portfolio → Katalog search. UI in Uzbek (Latin); code and prompts in English.
Spec: `modalink-studio-spec.md` (single source of truth). Docs: `docs/`.

## Ishga tushirish (lokal, kalitlarsiz)

```bash
npm install
npm run demo-assets   # public/demo/ rasmlari (allaqachon commit qilingan)
npm run seed          # 8 dizayner + 24 ish (.data/ ichida)
npm run dev           # http://localhost:3000
```

`.env.local` bo'lmasa yoki Supabase kalitlari bo'sh bo'lsa, ilova **lokal demo omborida** ishlaydi
(kirish: istalgan email, tasdiqsiz). `DEMO_MODE=true` bo'lsa barcha AI chaqiruvlari internetsiz,
2–3 soniyada tayyor natija qaytaradi.

## Haqiqiy kalitlar bilan

1. `.env.example` ni `.env.local` ga nusxalang va o'zingiz to'ldiring (kalitlarni hech kimga yubormang):
   - `ANTHROPIC_API_KEY` — console.anthropic.com
   - `FAL_KEY` — fal.ai/dashboard/keys
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` — Supabase loyihasi → Settings → API
   - `LOCAL_SESSION_SECRET` — istalgan uzun tasodifiy satr (lokal sessiya cookie imzosi)
   - `DEMO_MODE=false`
2. Supabase: SQL Editor'da `supabase/migrations/0001_init.sql` … `0007_grants.sql` ni tartib bilan ishga tushiring
   (0002 RLS kuchaytirish, 0003 tashkilot/takliflar, 0004 xabarlar/hamjamiyat, 0005 yarmarka, 0006 ko'rishlar, 0007 API ruxsatlari).
   Auth → Providers: Email (magic link) va Google'ni yoqing; Redirect URL: `http://localhost:3000/auth/callback`.
3. Embedding funksiyasi: `supabase functions deploy embed` (Supabase CLI).
4. `npm run seed` — Studio + platforma seed (5 biznes, 6 taklif, 9 javob, tanlov, xonalar, yarmarka) Supabase'ga yoziladi.
5. Haqiqiy kalitlar bilan smoke test: bitta brief → moslar → javob → solishtirish zanjirini qo'lda o'tkazing.

## Tekshiruvlar

```bash
npm test              # Vitest: kredit, palitra, zod sxema, style_summary, qidiruv
npm run e2e           # Playwright: 21 ta test, jumladan 5 daqiqalik to'liq platforma demosi va xavfsizlik (Chrome kerak)
npm run build && npm run check:keys   # brauzer bundle'ida kalit nomlari yo'qligini tekshiradi
node --env-file=.env.local scripts/smoke-supabase.mjs   # haqiqiy Supabase loyihasida 26 ta smoke tekshiruv (ilova :3312 da ishlab turishi kerak)
```

## Demo uchun

`public/demo/sketch.png` va `public/demo/render.png` — demo ssenariysidagi eskiz va uning
DEMO_MODE natijasi. Haqiqiy qo'lda chizilgan eskiz va uning haqiqiy renderi bilan almashtiring
(bir xil nom, PNG). Qolgan demo natijalar (variantlar, cho'tka, mato) kod bilan chiziladi.
