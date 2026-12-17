# Bosh sahifa (kirgandan keyin)

`/` mehmonga landing (hero, "Qanday ishlaydi?"), kirgan foydalanuvchiga esa dashboard ko'rsatadi. Ikkalasi hech qachon birga chiqmaydi.

## Kod
- `app/(marketing)/page.tsx` → `HomeGate`: sessiya aniqlanguncha bo'sh, mehmon → `Landing`, a'zo → `HomePage`.
- `components/pages/home.tsx` → `DesignerView` va `BusinessView`.
- `lib/home.ts` → `designerHome(profile)` va `businessHome(profile)`, `GET /api/page-data/home` (`lib/page-data/loaders.ts`).
- Migratsiya **kerak emas**: hamma narsa mavjud jadvallardan olinadi (works, versions, offer_matches, applications, work_views, saves, follows, conversations, events).
- Test: `e2e/98-bosh-sahifa.spec.ts` (mehmon landing, dizayner va biznes dashboard). Skrinshotlar: `BOSH_SCREENS=1 npx playwright test e2e/00-full-demo.spec.ts e2e/98-bosh-sahifa.spec.ts`.

## Dizayner
| Blok | Manba |
|------|-------|
| Salomlashuv + Ish yuklash / Yangi eskiz / AI bilan g'oya | mos takliflar soni, 7 kunlik ko'rishlar |
| Davom ettiring (3 ta qoralama) + AI render limiti | `works.status = draft`, `last_mode` yoki joriy versiya turi; `credits` |
| Profil kuchi (%) | rasm, shahar+mutaxassislik, 6+ ish, ishga tayyor, ta'lim, bog'lanish |
| Siz uchun takliflar | `offer_matches` (ochiq, hali javob berilmagan), "Nega mos" = `why_uz` |
| Arizalarim | `applications` voronkasi va oxirgi 3 tasi |
| Portfolio · 7 kun | `work_views` kunlik, `saves`, kuzatuvchilar; biznes kuzatuvchilar logotiplari |
| Faol tanlov + jonli xona | eng yaqin yopiladigan ochiq tanlov, eng faol xona |
| Xabarlar + yarmarka | `conversationsFor`, eng yaqin `events` |

## Biznes
| Blok | Manba |
|------|-------|
| 4 raqam | faol takliflar, yangi javoblar, suhbat bosqichi, tanlanganlar |
| Faol takliflaringiz | har taklif bo'yicha bosqichlar chizig'i + budjetsiz taklifga AI maslahati |
| Siz uchun dizaynerlar | faol takliflar `offer_matches`, hali javob bermaganlar |
| Yangi javoblar | `stage = new`, dizayner + 3 ta ish |
| Yarmarka va tanlovlar | eng yaqin yarmarka (ro'yxatdami), kompaniya tanlovlari |

Tashkiloti yo'q biznes uchun "Tashkilot qo'shish" holati chiqadi.

## Rang
Binafsha faqat AI uchun. Asosiy tugmalar qora. Ilgari qora bo'lgan katta kartalar och binafsha (`#F1EBFC → #FBF9F5`).
