# Andoza Studio — hisobot

## 1-bosqich: muharrir qobig'i va studioga kirish joylari (2026-12-17, branch `eskiz-studio`)

### Yangilanish: qora ranglarsiz (2026-12-17)

Egasining fikri bo'yicha ("keskin qora ranglar kerak emas") muharrir qobig'i yorug' iliq ranglarga o'tkazildi: panellar `#FBF9F5`/oq, chiziq `#E6E1D8`, matn `#2B2622`. Tanlangan holatlar endi qora to'ldirma emas — `#EFEBE3` fon + yupqa chegara (kiyim kartalari terrakota tusida). AI bo'lmagan asosiy tugmalar ("Chizishni boshlash", "Portfolioga nashr", "Tanlov uchun ish yaratish") terrakota `#A55F43` (oq matn kontrasti uchun `#B76E50` dan biroz to'q). Studio sahifasidagi qora tanlov banneri terrakota tusiga o'tdi. Qoida `QURISH-TOPSHIRIQ.md` §0.3 da yangilandi, skrinshotlar qayta olindi. Rangi saqlangan joy: telefonning umumiy pastki menyusi (butun ilovaga tegishli, studio emas).

### Nima qilindi

**Bitta muharrir, uchta rejim.** `/studio/[workId]` endi bitta qorong'u studio: **Eskiz · Lekalo · AI ko'rinish**. Rejim URL'da (`?mode=eskiz|lekalo|ai`, `&panel=mato`) va ishda (`works.last_mode`) saqlanadi. Rejim almashganda sahifa qayta yuklanmaydi (URL `replaceState` bilan yoziladi, `PageData` bu kalitlarda qayta so'rov yubormaydi).

- **Qobiq** (`components/studio/editor/`): yuqori panel — orqaga, ish nomi + versiya (`v2`), "Saqlandi", rejim almashtirgich, bekor/qaytarish, masshtab (−/100%/+), Ulashish, Eksport (PNG), Portfolioga nashr; chap asboblar ustuni (rejimga qarab); ivory canvas 1 sm to'r bilan; o'ng suzuvchi panellar (yig'iladi); pastki holat qatori (rejim, varaq, kiyim, asbob, masshtab); Zen rejimi (`Tab`, `F`, `Esc` va suzuvchi tugma).
- **AI ko'rinish**: eski muharrirdagi `RenderPanel`, `PromptBar`, `MaskCanvas`, Variantlar / AI maslahatchi / Tarix / Teglar tablari, "Oldin / keyin", "Qaytarish" va kredit hisoblagich shu rejimga ko'chirildi va ishlaydi (demo zanjiri e2e'da o'tadi).
- **Eskiz**: hozircha mavjud `SketchCanvas` (qalam, o'chirg'ich, siluet shablonlari, yuklash), qalam o'lchami va shaffoflik slayderlari, "Qatlamlar" (hujjatdagi 4 qatlam, faqat ko'rish) va "Mato" paneli (3-bosqichgacha bo'sh holat). Tanlangan figura shabloni o'rnida hozircha kiyim siluyeti ko'rsatiladi.
- **Lekalo**: bo'sh holat "Lekalo tez orada", asboblar ustunida kelajakdagi asboblar o'chirilgan holda.
- Binafsha rang qobiq ichida faqat AI uchun (AI ko'rinish tugmasi, cho'tka/maska, Render). Ikonlar lucide, stroke 1.75.
- (Dastlab qobiq qorong'u edi; yuqoridagi yangilanishga qarang.)

**Ma'lumotlar.** `works.studio_doc jsonb` va `works.last_mode text` — `supabase/migrations/0008_studio_doc.sql`, local JSON store, `Work` turi, zod sxemalari (`StudioDocInput`, `CreateWorkInput`, `PatchWorkInput`). Yangi ish yaratilganda `newStudioDoc()` (`lib/studio/doc.ts`): varaq (A3/A4/cheksiz, sm), kiyim, figura shabloni, qatlamlar Figura (qulflangan) · Kontur · Rang · Detallar. `reference` (g'oya rasmi) faqat serverda o'rnatiladi — foydalanuvchiga tegishli versiyadan; mijoz yuborgan `reference` qabul qilinmaydi, rasm yo'li tashqariga chiqmaydi (har o'qishda imzolangan URL). Katalog kartalariga `studio_doc` yuborilmaydi.

Supabase rejimida 0008 hali qo'llanmagan loyihada ilova buzilmaydi: ustunlar bir marta tekshiriladi, yo'q bo'lsa o'qish/yozish ularsiz ishlaydi (konsolda ogohlantirish).

**Kirish joylari.**

| Joy | Natija |
| --- | --- |
| Studio: "Chizishni boshlash" | `NewProjectDialog` (nom, kiyim turi, figura: shablonsiz/ayol/erkak/bola × old/orqa, varaq A3/A4/cheksiz) → `?mode=eskiz` |
| Studio: 4 ta karta | Eskiz chizish → `eskiz`, Lekalo → `lekalo`, Mato sinash → `eskiz&panel=mato`, AI render → `ai` |
| AI g'oya: "Qo'lda chizishda davom etish" | Yangi ish, g'oya rasmi 30% shaffof fon sifatida, `?mode=eskiz` ("Studioda tahrirlash" endi `?mode=ai` ochadi) |
| Tanlov "Loyiha topshirish" → "Tanlov uchun ish yaratish" | Hozirgidek, yangi muharrirda; nashr oynasida "Nashrdan keyin tanlovga topshirish" belgilangan |
| Mening ishlarim / So'nggi loyihalar | `last_mode` bilan ochiladi (eski ishlar: render bo'lsa AI ko'rinish) |
| Telefon pastki menyusi "+" | `NewProjectDialog` |

**Planshet** (768–1366 px, tik va yotiq): asboblar ustuni chapda yoki o'ngda ("…" → "Asboblar o'ng tomonda", localStorage'da saqlanadi; panellar qarama-qarshi tomonga o'tadi), bosiladigan joylar ≥ 44 px, 1180 px dan torda o'ng panellar slide-over drawer ("Panellar" tugmasi), yuqori panel siqiladi (rejim almashtirgich va nashr qoladi, qolganlari "…" menyusida), canvas chetida 2 vertikal slayder (o'lcham, shaffoflik), hover'ga bog'liq boshqaruv yo'q, Zen suzuvchi tugma bilan, canvasda `touch-action: none`. Qoidalar `QURISH-TOPSHIRIQ.md` dagi "Planshet" bo'limida. Telefonda (<768) muharrir hozircha faqat ko'rish rejimida (5-bosqich).

### Tekshiruvlar

- `tsc` — xatosiz.
- `eslint` — 12 ta xato, hammasi oldindan bor edi (`components/page-data.tsx` React Compiler `refs`, `scripts/seed-v2.mts`); yangi xato yo'q.
- `vitest` — 12 fayl, 51 test o'tdi (yangi: `tests/studio-doc.test.ts`).
- `e2e` (prod build, DEMO_MODE, Chrome) — 25 o'tdi, 1 o'tkazildi (skrinshot spec), **2 ta yiqildi — ikkalasi ham Katalogda** va bu branchga aloqasi yo'q: `extras` "Rang" tugmasini qidiradi (oldingi commit `b1ac9a4` Katalogni qayta yasab, rang filtrini "Filtrlar" ichiga ko'chirgan), `platform` stage 3 "nega mos" sabablari takrorlanmasligini tekshiradi (12 tadan 11 noyob). Ularni Katalog bo'yicha alohida tuzatish kerak.
- Yangi `e2e/01-eskiz-studio.spec.ts`: har kirish joyi uchun bitta test + planshet testi (1024×1366 va 1366×1024: drawer, 44 px, `touch-action`, asboblar o'ngda, Zen tugmasi, axe a11y). Eski testlar yangi selektorlarga o'tkazildi ("Eskizdan render" → "AI render", `?tool=render` → `?mode=ai`).

### Skrinshotlar (`docs/eskiz-studio/screens/`)

1440 px: `studio-home-1440`, `yangi-loyiha-1440`, `eskiz-1440`, `eskiz-mato-1440`, `ai-korinish-1440`, `lekalo-1440`.
Planshet: `planshet-tik-{eskiz,lekalo,ai}` (1024×1366), `planshet-yotiq-{eskiz,lekalo,ai}` (1366×1024), `planshet-tik-panel-drawer`.
Qayta olish: `ESKIZ_SCREENS=1 npx playwright test e2e/99-eskiz-screens.spec.ts --trace off`.

### Nima qoldi / e'tibor

- **Supabase**: `0008_studio_doc.sql` haqiqiy Supabase loyihasiga hali qo'llanmagan (ruxsatsiz tashqi o'zgarish qilmadim). Qo'llanmaguncha Supabase rejimida `studio_doc`/`last_mode` saqlanmaydi (ish ochiladi, faqat rejim va g'oya fon rasmi eslab qolinmaydi).
- Qatlamlar paneli faqat ko'rsatadi; chizish hali qatlamlarga yozilmaydi (chiziqlar eski PNG eskiz versiyasiga saqlanadi).
- Figura shablonlari (croquis SVG) yo'q — o'rnida kiyim siluyeti.
- Qobiqdagi o'ng panellar oq (mavjud AI tablarini o'zgartirmaslik uchun); kerak bo'lsa 2-bosqichda qorong'u variant.
- Mato paneli va Lekalo — bo'sh holatlar (3- va 4-bosqich).

### 2-bosqich qayerdan boshlanadi

`components/studio/editor/sketch-canvas.tsx` ni `perfect-freehand` asosidagi yangi canvas bilan almashtirish: `studio_doc.layers[].strokes` ga yozish (reducer + undo/redo steki), `Layer` → Konva `Layer`, croquis SVG'lar `lib/demo-art/croquis/*`, qatlamlar panelini tahrirlanadigan qilish (`shell/mode-panels.tsx` → `LayersPanel`), `studio_doc` avtosaqlash (`PATCH /api/works/[id]`, 3 s debounce — API va zod sxemasi tayyor), planshet imo-ishoralari (2/3 barmoq, pinch/aylantirish, uzoq bosish, stilus + palm rejection) — `canvas-area` allaqachon `touch-action: none`. Chekka slayderlar (`useEditor.penSize/penOpacity`) yangi cho'tkalarga ulanadi.

## Qo'shimcha: AI g'oyada o'z ishini promptga biriktirish (2026-12-17)

`/studio/goya` bosh sahifasida "Mening ishlarim" va "Saqlangan g'oyalar" tablarida karta bosilsa, ish so'rov qutisiga biriktiriladi (miniatyura + nom + ×, 3 tagacha). Kartaning burchagidagi strelka ishni studioda ochadi. Rasmi yo'q ishlar ("Rasm yo'q") biriktirilmaydi — "Avval studioda eskiz chizing". Biriktirma bo'lsa placeholder "Bu ishga qanday o'zgartirish kiritamiz? …", izoh "Natija ishingizga yangi versiya sifatida saqlanadi".

- Yuborilganda mavjud g'oya workspace'i ochiladi (chapda suhbat, o'ngda variantlar); foydalanuvchi xabarida biriktirilgan ish(lar) ko'rinadi. AI ishning joriy rasmini referens qilib oladi (`POST /api/ai/ideas` — `attach: [{workId}]`; haqiqiy rejimda fal edit modeli, siluet saqlanadi; DEMO_MODE'da demo variantlar). Kredit — boshqa AI generatsiyalar kabi, variant boshiga 1.
- Har variantda "Ishga saqlash" (`POST /api/works/[id]/adopt` — variant shu ishga yangi `edit` versiya bo'lib qo'shiladi va joriy bo'ladi, ish tarixida ko'rinadi; faqat shu ishdan yaratilgan variant qabul qilinadi) va "Studioda ochish". Keyingi xabarlar biriktirma kontekstini saqlaydi (`params.attached`).
- Tablarning faol holati va variant asboblar paneli endi qora emas (yumshoq och fon, yupqa chegara); "Qo'lda chizishda davom etish" terrakota.
- Testlar: `tests/attachments.test.ts` (qo'shish/olib tashlash, rasmsiz ish, 3 ta chegara, matn almashishi), e2e `01-eskiz-studio.spec.ts` — ish biriktirish → yuborish → variantni ishga versiya qilib saqlash → studio tarixida ko'rinadi.
