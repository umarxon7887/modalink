# Andoza Studio: eskiz, lekalo va mato sinash — qurish topshirig'i

Bu topshiriq Claude Code uchun. Til: interfeys o'zbekcha (lotin), kod va texnik atamalar inglizcha.
Loyiha: `~/replica-studio/modalink` (Next.js 16, React 19, Tailwind 4, zustand, react-konva, local JSON + DEMO_MODE, Supabase rejimi).

## 0. Umumiy qoidalar

1. **Har sessiyada faqat bitta bosqich.** Bosqich tugagach: `tsc`, `eslint`, `vitest`, tegishli `e2e` testlar o'tsin, alohida commit qiling, `docs/eskiz-studio/HISOBOT.md` ga nima qilinganini, nima qolganini va keyingi bosqich nimadan boshlanishini yozing. Keyingi bosqichga o'tmang.
2. Avval o'qing: `docs/plan.md`, `docs/architecture.md`, `docs/decisions.md`, `docs/design-v2/DESIGN-V2.md`, shu fayl. Agar `docs/eskiz-studio/maket/` papkasi bo'lsa (4 ta HTML maket: eskiz rejimi, lekalo rejimi, mato yaratish, mato sinash), ularni ko'rinish yo'riqnomasi sifatida oching; bo'lmasa shu topshiriqdagi tavsiflarga tayaning.
3. Dizayn (2026-12-17 yangilandi — egasi: "keskin qora ranglar kerak emas"): muharrir qobig'i **yorug' va iliq**: yuqori panel, asboblar ustuni, panellar va holat qatori `#FBF9F5` / oq, chiziq `#E6E1D8`, matn `#2B2622`, ikkinchi darajali matn `#5F5B55`, yumshoq soyalar; canvas Ivory, 1 sm to'r. Studioda katta qora yuzalar yo'q. Tanlangan holat (chip, segment, rejim, faol asbob) qora to'ldirma emas: `#EFEBE3` fon + 1.5px ink (~60%) chegara + ink matn; kiyim kartalari: `#F6E9E2` fon + terrakota `#B76E50` chegara. AI bo'lmagan asosiy tugmalar ("Chizishni boshlash", "Portfolioga nashr") terrakota (`--color-studio-cta` #A55F43, hover #8E4F35 — oq matn AA kontrastdan o'tishi uchun #B76E50 dan biroz to'q), oq matn. Shrift Manrope, sarlavhalar Playfair Display. **Binafsha (`--color-violet`) faqat AI tugmalari uchun.** Tanlangan lekalo bo'lagi terrakota. Ikonlar: lucide, stroke 1.75, AI uchun mavjud `Spark` komponenti. Tugmalarda emoji yo'q.
4. Mavjud AI pipeline, kredit tizimi, versiyalar (`VersionDTO`), nashr oynasi va testlar buzilmasin. Eski AI asboblari o'chirilmaydi, "AI ko'rinish" rejimiga ko'chiriladi.
5. DEMO_MODE va local JSON rejimida hammasi kalitsiz ishlashi kerak (AI chaqiruvlari demo javob qaytaradi).
6. Hech qachon `pkill` pattern bilan ishlatmang. Playwright `channel: "chrome"` bilan.

## 1. Asosiy qaror: bitta muharrir

Yangi studio hozirgi `/studio/[workId]` muharriri o'rnini egallaydi. Bitta muharrir, yuqori panelda 3 ta rejim: **Eskiz · Lekalo · AI ko'rinish**, hamda Eskiz ichida **Mato** paneli. Rejim URL'da: `/studio/[workId]?mode=eskiz|lekalo|ai&panel=mato`. Rejim almashganda canvas joyida qoladi, faqat asboblar va o'ng panel almashadi. Ishning oxirgi rejimi saqlanadi (`last_mode`).

## 2. Ma'lumotlar modeli

`works` ga `studio_doc jsonb` va `last_mode text` qo'shiladi (migratsiya + local JSON). `studio_doc`:

```ts
type StudioDoc = {
  v: 1;
  units: "cm";
  paper: { preset: "A3" | "A4" | "infinite"; w_cm: number; h_cm: number; px_per_cm: number };
  garment: GarmentType; template: { figure: "female" | "male" | "child"; view: "front" | "back" | "side"; heads: 9 | 10 } | null;
  layers: Layer[];            // pastdan yuqoriga
  zones: Zone[];              // mato qo'yiladigan sohalar
  pattern: PatternDoc | null; // lekalo
  reference?: { image_url: string; opacity: number } | null; // AI g'oyadan kelgan och rasm
};
type Layer = { id: string; name: string; kind: "raster" | "vector" | "template" | "notes";
  visible: boolean; locked: boolean; opacity: number; blend: "normal" | "multiply" | "overlay" | "screen";
  clip_to?: string; strokes: Stroke[]; paths?: VectorPath[]; raster_url?: string };
type Stroke = { brush: BrushId; color: string; size: number; opacity: number; points: [x: number, y: number, pressure: number, tilt?: number][]; erase?: boolean };
type Zone = { id: string; name: "Yubka" | "Ko'krak" | "Yeng" | "Yoqa" | string; path: string; fabric_id: string | null; repeat_scale: number; angle: 0 | 90 | 45; keep_shading: boolean };
```

Yangi jadval `fabrics`: `id, owner_id (null = kutubxona), name, photos text[] (1–4), tile_url, colors jsonb ([{hex, share}]), repeat_cm jsonb ({w, h}), props jsonb ({sheen, stiffness, transparency, stretch} 0–1), meta jsonb ({composition, gsm, width_cm, source}), created_at`. RLS: egasi o'qiydi/yozadi, kutubxona hammaga o'qish.

Avtosaqlash: `studio_doc` o'zgarsa 3 soniya debounce bilan `PATCH /api/works/[id]`. Katta rasterlar storage'ga, docda faqat URL.

## 3. Bosqichlar

### 1-bosqich. Muharrir qobig'i va studioga kirish joylari

- Yangi qobiq: yuqori panel (orqaga, loyiha nomi + versiya, "Saqlandi", rejim almashtirgich, bekor/qaytarish, masshtab, Ulashish, Eksport, Portfolioga nashr), chap asboblar ustuni (rejimga qarab), canvas, o'ng suzuvchi panellar (yig'iladi), pastki holat qatori, Zen rejimi (`Tab`/`F`).
- **AI ko'rinish** rejimi: hozirgi `RenderPanel`, `PromptBar`, `MaskCanvas`, `VariantsTab`, `AdvisorTab`, `HistoryTab`, `TagsTab` shu rejimga ko'chiriladi va ishlashda davom etadi.
- **Eskiz** rejimi bu bosqichda hozirgi `SketchCanvas` bilan ishlaydi (2-bosqichda almashtiriladi). **Lekalo** rejimi bo'sh holat: "Lekalo tez orada".
- Kirish joylari:

| Joy | Tugma | Natija |
| --- | --- | --- |
| Studio sahifasi | "Chizishni boshlash" (oldin "Yangi ish") | `NewProjectDialog`: kiyim turi, figura shabloni (ayol/erkak/bola, old/orqa), varaq (A3/A4/cheksiz) → yangi ish → `?mode=eskiz` |
| Studio sahifasi | 4 ta vosita kartasi: Eskiz chizish, Lekalo, Mato sinash, AI render (hozirgi 4 ta karta o'rniga) | Yangi ish, mos `mode`/`panel` bilan |
| AI g'oya (`/studio/goya`) | Tanlangan variantda "Qo'lda chizishda davom etish" | Yangi ish, `reference` = g'oya rasmi, 30% shaffof |
| Tanlov, biznes taklifi | "Studio'da yaratib topshirish" (`for_offer`) | Hozirgidek, yangi muharrirda |
| Mening ishlarim, Profil | Ish kartasi | `last_mode` bilan ochiladi |
| Chap menyu, Bosh sahifa | "Studio" | O'zgarmaydi |
| Telefon pastki menyusi | "+" | `NewProjectDialog` |

- Qabul: barcha mavjud e2e testlar (Studio tarixi, nashr, render) yangilangan selektorlar bilan o'tadi; har kirish joyi uchun bitta e2e test.

#### Planshet (1-bosqichda qobiq, 2-bosqichda imo-ishoralar)

Studio planshetga ham mos bo'lishi kerak: iPad / Android planshet, 768–1366 px, tik va yotiq holat, barmoq va stilus.

1-bosqichda (qobiq):
- Asboblar ustuni chap qo'l yoki o'ng qo'l tomonda — sozlama "Asboblar o'ng tomonda" ("…" menyusida), standart: chap. O'ng panellar har doim qarama-qarshi tomonda.
- Barcha bosiladigan joylar kamida 44 px.
- 1180 px dan tor ekranda o'ng panellar yig'iladigan slide-over drawer bo'ladi ("Panellar" tugmasi bilan ochiladi).
- Yuqori panel siqiladi: rejim almashtirgich doim ko'rinadi, ikkinchi darajali tugmalar (bekor/qaytarish, masshtab, Ulashish, Eksport) "…" menyusiga o'tadi; "Portfolioga nashr" ko'rinib turadi.
- Canvas chetida ikkita vertikal slayder: qalam o'lchami va shaffoflik.
- Faqat hover bilan ochiladigan boshqaruv yo'q.
- Zen rejimi suzuvchi tugma orqali ham (klaviatura yo'q bo'lganda).
- Canvas sohasida `touch-action: none` — sahifa pinch-zoom va scroll qilmaydi, imo-ishoralar keyin canvasga tegishli bo'ladi.
- Qabul: Playwright planshet tekshiruvi (1024×1366 va 1366×1024), har rejimning planshet skrinshotlari.

2-bosqichda (imo-ishoralar): 2 barmoq bilan tegish — bekor qilish, 3 barmoq — qaytarish, pinch/aylantirish (masshtab va burish), uzoq bosish — tomizgich, Apple Pencil/stilus ulanganda faqat stilus chizadi (palm rejection).

### 2-bosqich. Eskiz dvigateli

- Chiziq: `perfect-freehand` (Pointer Events: `pressure`, `tiltX/tiltY`), silliqlash 0–100%, bosim → qalinlik, egilish → shakl.
- Cho'tkalar: Eskiz qalami, Fineliner, Marker (Copic), Akvarel; Chok punktiri (dash). O'chirg'ich, To'ldirish (yopiq soha, flood fill 1024 raster mask), Simmetriya (vertikal o'q), Tomizgich, Matn/izoh va o'lcham chizig'i (sm ko'rsatadi).
- Qatlamlar paneli: qo'shish, papka, tartib (drag), ko'rinish, qulf, shaffoflik, aralashtirish (Multiply/Overlay/Screen), kesuvchi niqob. Yangi loyiha qatlamlari: Figura (shablon, qulflangan, eksportga tushmaydi) · Kontur · Rang · Detallar.
- Figura shablonlari SVG: `lib/demo-art/croquis/*` (ayol/erkak/bola × old/orqa, 9 bosh). Old va orqa ko'rinish varaqlari.
- Canvas: pan/zoom (g'ildirak, pinch, 2 barmoq), chizg'ichlar va 1 sm to'r, stilus ulanganda barmoq chizmaydi (palm rejection), radial menyu (stilus tugmasi yoki uzoq bosish) — 6 asbob.
- Bekor/qaytarish: buyruqlar steki, 100 qadam. Avtosaqlash. Eksport: PNG (shablonsiz), SVG (vektor qatlamlar).
- Unumdorlik: har doc qatlam = bitta Konva `Layer`, tugagan chiziqlar keshlanadi (`cache()`), 5 000 nuqtadan keyin ham 60 fps.
- Qabul: vitest (doc reducer, undo/redo, simmetriya), e2e (chizish → qatlam → reload → saqlangan).

### 3-bosqich. Mato sinash

- **Mato paneli** (Eskiz rejimida): "Qo'lda | AI bilan" almashtirgich; tablar Kutubxona / Mening matolarim; mato kartalari; "Yangi mato (3–4 ta rasm)".
- **Kutubxona**: 12 ta seed mato (adras, atlas, ikat, chit, denim, zig'ir, trikotaj, ipak krep...) — `public/media/fabrics/*.webp` takrorlanuvchi teksturalar, demo uchun generatsiya qilinadi.
- **NewFabricDialog**: 4 ta rasm uyasi (umumiy, yaqindan, buklangan, yorug'likka qarab; 3 tasi majburiy), 1-rasmda kesish ramkasi, masshtab uchun tanga/chizg'ich belgisi (ixtiyoriy). `POST /api/fabrics` → AI tahlil:
  - tekstura: fal `nano-banana-2/edit`, rasmlar referens, prompt: "seamless tileable flat texture of this exact fabric, top-down, even lighting, no folds, same weave and print scale";
  - ranglar: mavjud `lib/palettes` ekstraksiyasi;
  - xususiyatlar va rapport: Claude vision JSON (`sheen, stiffness, transparency, stretch` 0–1, `repeat_cm`).
  - Dizayner qo'lda to'g'rilaydi: masshtab, burchak, oq balans, nom, tarkib, zichlik, en. "Faqat saqlash" va "Saqlash va eskizga qo'llash".
- **Qo'lda qo'llash**: zonalar Kontur qatlamidagi yopiq sohalardan avtomatik (flood fill) yoki lasso bilan; matoni zonaga tortib tashlash; Konva fill pattern haqiqiy masshtabda (`px_per_cm × repeat_cm`), yo'nalish 0/90/45°, "Eskiz soyalarini saqlash" = Kontur/Soya qatlamlari Multiply bilan ustida; har zona alohida mato.
- **AI bilan gavdalantirish**: kompozit eskiz + mato rasmlari (4 tagacha) → fal edit, prompt siluet, chok joylari va detallarni saqlashni talab qiladi; ko'rinish: Tekis / Manekenda / Model. 1 kredit, mavjud kredit chegarasi bilan. Natija versiya sifatida saqlanadi.
- **Solishtirish**: 4 tagacha variant (qo'lda yoki AI), yulduzcha, "Asosiy qilish".
- Qabul: DEMO_MODE'da kalitsiz demo tahlil; e2e: mato yaratish → zonaga qo'llash → AI gavdalantirish (demo) → variant solishtirish.

### 4-bosqich. Lekalo rejimi

- Ekran: chapda texnik eskiz (Eskiz qatlamlaridan, o'lcham chiziqlari bilan), o'ngda lekalo varag'i (sm/mm to'r), o'ng panel tablari: Bo'laklar · Xususiyat · Razmer.
- `PatternDoc`: `pieces: { id, num, name, path_cm (SVG path), seam_cm, hem_cm, grain: {x1,y1,x2,y2}, notches, fold?, cut: {count, pair}, fabric: "main"|"lining"|"interfacing" }[]`, `size: number`, `size_range: number[]`.
- Bazaviy lekalolar JSON: `lib/pattern/base/` — klassik jaket (7 bo'lak), ko'ylak asosi, yubka asosi, shim asosi, yenglar, yoqalar (stoyka, shalka), cho'ntaklar. Yangi loyihada kiyim turiga qarab qo'yiladi.
- Asboblar: tanlash/nuqta tahriri, to'g'ri va egri chiziq, kesik belgi, chok haqi (poligon offset, qirra bo'yicha), vitachka, ip yo'nalishi, buklama, o'lchash, oyna.
- Xususiyatlar: kenglik, balandlik, maydon (hisoblanadi), chok haqi, etak, mato, bichish soni. Mos chok uzunliklari tekshiruvi (yeng boshi va o'miz, yon choklar) — ogohlantirish.
- Razmer qatori 44–56: MVP'da chiziqli grading jadvali, barcha razmerlar ustma-ust kontur.
- Eskiz ↔ lekalo bog'lanishi: eskizdagi zona bosilsa mos bo'lak ajraladi va aksincha.
- Eksport: PDF 1:1 (A4 bo'laklarga, yopishtirish belgilari) `pdf-lib` bilan; SVG.
- Qabul: vitest (offset, maydon, chok uzunligi, grading), e2e (bazaviy jaket → chok haqi o'zgartirish → PDF).

### 5-bosqich. Telefon, time-lapse va yakun

- Telefon: pastda 5 asbob, panellar bottom sheet, Lekalo faqat ko'rish va izoh.
- Time-lapse: chiziqlar jurnali qayta o'ynatiladi → `MediaRecorder` webm, 15–60 soniya.
- Nashr oynasi: hikoya bosqichlari eskiz → texnik eskiz → lekalo → mato variantlari → render.
- 1440px skrinshotlar, `docs/eskiz-studio/HISOBOT.md` yakuniy hisobot.
