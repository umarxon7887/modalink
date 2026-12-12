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
   - `DEMO_MODE=false`
2. Supabase: SQL Editor'da `supabase/migrations/0001_init.sql` ni ishga tushiring.
   Auth → Providers: Email (magic link) va Google'ni yoqing; Redirect URL: `http://localhost:3000/auth/callback`.
3. Embedding funksiyasi: `supabase functions deploy embed` (Supabase CLI).
4. `npm run seed` — seed ma'lumotlar Supabase'ga yoziladi.

## Tekshiruvlar

```bash
npm test              # Vitest: kredit, palitra, zod sxema, style_summary, qidiruv
npm run e2e           # Playwright: to'liq demo zanjiri DEMO_MODE bilan (Google Chrome kerak)
npm run build && npm run check:keys   # brauzer bundle'ida kalit nomlari yo'qligini tekshiradi
```

## Demo uchun

`public/demo/sketch.png` va `public/demo/render.png` — demo ssenariysidagi eskiz va uning
DEMO_MODE natijasi. Haqiqiy qo'lda chizilgan eskiz va uning haqiqiy renderi bilan almashtiring
(bir xil nom, PNG). Qolgan demo natijalar (variantlar, cho'tka, mato) kod bilan chiziladi.
