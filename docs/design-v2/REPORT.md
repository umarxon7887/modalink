# ModaLink Design v2 — hisobot

Branch: `design-v2` · sana: 2026-12-14

## Natija
Tasdiqlangan HTML prototip (`prototype/`) va 280 ta AI rasm asosida butun ilova yangi dizaynga o'tkazildi.
Auth, baza, API va RLS o'zgarmadi — faqat qayta bezatildi. AI demo rejimda qoladi, haqiqiy kalit qo'shilmagan.

- **Tokenlar:** Obsidian / Ivory / AI Violet / Terracotta / Sage; Playfair Display (sarlavha, bitta so'z italic violet) + Manrope.
- **App qobig'i:** qorong'i 248px sidebar, `ModaLink✳` logotipi, qidiruvli yuqori bar, AI yordamchi kartasi.
- **Rasmlar:** `public/media/` (WebP) → `next/image`.
- **Seed:** 40 dizayner × 5 ish, Ikat Atelier + 3 tashkilot, takliflar va 17 ariza, tanlov, g'oya xonalari, lenta, yarmarka.

## Qanday ishga tushirish
```bash
npm install
npm run seed      # idempotent (scripts/seed-v2.mts)
npm run dev       # DEMO_MODE=true bo'lsa AI pulsiz demo javob qaytaradi
```
Demo loginlar (local rejimda email bilan kirish, xat yuborilmaydi):
- `malika@demo.modalink.uz` — dizayner (Malika Rahimova)
- `ikat@demo.modalink.uz` — biznes (Ikat Atelier)

## Ekranlar (`screens/`, 1440px)
| # | Ekran | Route | Prototip |
|---|---|---|---|
| 00 | Landing | `/` | — (shu uslubda) |
| 01 | Kirish / rol tanlash | `/kirish` | 01-kirish |
| 02 | Katalog | `/katalog` | 02-katalog |
| 03 | Ish sahifasi | `/w/[slug]` | 03-ish-sahifasi |
| 04 | Dizayner profili | `/d/[handle]` | 04-profil |
| 05 | Studio bosh sahifa | `/studio` | 05-studio |
| 06 | Studio muharrir | `/studio/[workId]` | 06-muharrir |
| 07 | Hamjamiyat lenta | `/hamjamiyat` | 07-hamjamiyat-lenta |
| 08–09 | G'oya xonalari / xona | `/hamjamiyat/xonalar(/[slug])` | 08-goya-xonasi |
| 10–11 | Tanlovlar / tanlov | `/hamjamiyat/tanlovlar(/[id])` | 09-tanlov |
| 12–13 | Takliflar (dizayner / biznes) | `/takliflar` | — |
| 14 | Taklif yaratish | `/takliflar/yangi` | 10-taklif |
| 15 | Javoblar (solishtirish / kanban / ro'yxat) | `/takliflar/[id]` | 11-javoblar |
| 16 | Yarmarka tadbiri | `/yarmarka/[slug]` | 13-yarmarka |
| 18–19 | Xabarlar | `/xabarlar(/[id])` | — |
| 20–21 | Onboarding: ishlar / profil | `/profil/ishlar`, `/profil/yangi` | — |
| 22 | Dars | `/learn/[lesson]` | — |
| 23 | Dizayn tizimi | `/design` | 00-dizayn-tizimi |
| 24 | Kompaniya | `/t/[slug]` | 12-kompaniya |
| 25 | Tashkilot yaratish | `/tashkilot/yangi` | — |

`/yarmarka` tadbir bitta bo'lsa to'g'ridan-to'g'ri shu tadbirga yo'naltiradi (ataylab qilingan).

## Tekshiruv
| Tekshiruv | Natija |
|---|---|
| `tsc --noEmit` | ✅ xatosiz |
| `vitest run` | ✅ 44/44 |
| `next build` (e2e ichida) | ✅ |
| `playwright test` (21 ssenariy, axe WCAG 2 AA bilan) | ✅ 21/21 |

### Tekshiruv paytida tuzatilganlar
- **Studio muharrir:** variantlar ro'yxati uzayganda butun sahifa cho'zilib, kanvas ekrandan chiqib ketardi va mo'yqalam bilan chizib bo'lmasdi.
  Endi muharrir katta ekranda viewport balandligiga mahkamlangan, yon panel o'z ichida aylanadi.
- **Studio muharrir:** `B` / `P` / `E` tezkor tugmalari harfni avtofokuslangan maydonga yozib qo'yardi — tuzatildi.
- **A11y:** g'oya xonasi chati (`tabIndex`), past kontrastli hisoblagichlar (`grey-2` → `grey-1`), ish sahifasidagi
  noto'g'ri `<dl>` tuzilmasi (`ul/li` ga o'tkazildi).
- **E2E:** testlar yangi dizayn matnlari va tablariga moslandi; biznes ro'yxatdan o'tishidagi poyga (race) bartaraf qilindi.

## Ma'lum, bu vazifaga kirmaydigan masalalar
- `eslint`: React Compiler qoidalari bo'yicha 14 ta xato va 1 ta ogohlantirish (`page-data.tsx` ref'lari, `katalog.tsx` / `topbar.tsx`
  effect ichidagi setState). Ular dizayn ishidan oldin ham bor edi; build'ni to'xtatmaydi.
- 12-dekabr xavfsizlik ko'rigidan: AI xarajatiga qattiq limit yo'q, RLS keng ochiq, local-auth cookie imzolanmagan.
- `main..design-v2` diapazonida dizayndan oldingi 2 ta deploy commit'i ham bor (`7c0ed0b`, `231412d`) — merge'da hisobga oling.
