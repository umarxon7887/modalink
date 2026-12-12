import type { AnalyzeResult } from "@/lib/schemas/analyze";
import { colorName, FABRICS, GARMENT_OPTIONS, STYLE_CHIPS } from "@/lib/tags-dict";
import type { Look } from "./garment";

const SEASON_UZ: Record<string, string> = { summer: "yoz", spring: "bahor", autumn: "kuz", winter: "qish" };
const OCC_UZ: Record<string, string> = { casual: "kundalik", office: "ofis", festive: "bayram", evening: "kechki", wedding: "to'y" };

export interface DemoMeta {
  style?: string; // English style key, e.g. "minimalist"
  season?: string[];
  occasion?: string[];
  title_uz?: string;
}

/**
 * Deterministic "AI analysis" for DEMO_MODE and seed data, derived from the procedural look.
 * Shape matches spec §4.2 exactly, so the same UI and zod schema serve demo and real Claude output.
 */
export function analyzeLook(look: Look, meta: DemoMeta = {}): AnalyzeResult {
  const garment = GARMENT_OPTIONS.find((g) => g.value === look.garment) ?? GARMENT_OPTIONS[0];
  const fabric = FABRICS.find((f) => f.pattern === look.pattern) ?? FABRICS[0];
  const styleEn = meta.style ?? (look.pattern === "adras" || look.garment === "chopon" ? "ethno" : "minimalist");
  const styleUz = STYLE_CHIPS.find((s) => s.en === styleEn)?.uz.toLowerCase() ?? styleEn;
  const styleUzNoun = styleUz === "minimal" ? "minimalizm" : styleUz;
  const season = meta.season ?? (look.garment === "jacket" || look.garment === "chopon" ? ["autumn", "spring"] : ["summer"]);
  const occasion = meta.occasion ?? (look.garment === "chopon" ? ["festive"] : ["casual", "office"]);
  const colors = look.colors.slice(0, 3).map((hex) => ({ hex, ...(() => { const c = colorName(hex); return { name_en: c.en, name_uz: c.uz }; })() }));
  const sleeves = look.sleeve === "long" ? "long sleeves" : look.sleeve === "short" ? "short sleeves" : null;
  const keywords = [
    `${season[0]} ${garment.en}`,
    `${styleEn} ${garment.en}`,
    fabric.en,
    ...colors.map((c) => c.name_en),
    ...(sleeves ? [sleeves] : []),
    ...(look.pockets ? ["pockets"] : []),
    ...(look.belt ? ["belted"] : []),
  ];
  const keywordsUz = [
    `${SEASON_UZ[season[0]] ?? season[0]}gi ${garment.uz.toLowerCase()}`,
    styleUzNoun,
    fabric.uz.toLowerCase(),
    ...colors.map((c) => c.name_uz),
    ...(look.sleeve === "long" ? ["uzun yeng"] : look.sleeve === "short" ? ["qisqa yeng"] : []),
  ];
  const mainColor = colors[0]?.name_uz ?? "";
  const title = meta.title_uz ?? `${capital(SEASON_UZ[season[0]] ?? "")}gi ${fabric.uz.toLowerCase()} ${garment.uz.toLowerCase()}`.trim();

  return {
    tags: {
      style: [styleEn],
      garment_type: garment.en,
      fabric: [fabric.en],
      colors,
      season,
      occasion,
      keywords,
    },
    tags_uz: {
      style: [styleUzNoun],
      garment_type: garment.uz.toLowerCase(),
      fabric: [fabric.uz.toLowerCase()],
      colors: colors.map((c) => ({ ...c })),
      season: season.map((s) => SEASON_UZ[s] ?? s),
      occasion: occasion.map((o) => OCC_UZ[o] ?? o),
      keywords: keywordsUz,
    },
    title_uz: title,
    description_uz: `${capital(fabric.uz.toLowerCase())} matodan tikilgan ${mainColor} ${garment.uz.toLowerCase()}, ${styleUzNoun} uslubida. Yengil siluet va toza chiziqlar uni kundalik va ish kiyimi sifatida qulay qiladi.`,
    advice_uz: {
      strengths: [
        "Siluet aniq va eskizdagi proporsiyalar to'g'ri saqlangan.",
        `${capital(mainColor)} rang ${fabric.uz.toLowerCase()} mato bilan yaxshi uyg'unlashgan.`,
        "Ortiqcha detallar yo'q — kolleksiyaga qo'shish oson.",
      ],
      improvements: [
        "Bel chizig'ini biroz baland qilsangiz, oyoqlar uzunroq ko'rinadi.",
        "Yoqa yoki yeng uchiga ikkinchi rangda ingichka kant qo'shib ko'ring.",
        "Portfolio uchun shu modelning orqa ko'rinishini ham render qiling.",
      ],
      business_fit: [
        "Yozgi kolleksiya qiluvchi mahalliy brendlar",
        "Kichik butiklar va onlayn do'konlar",
        "Zig'ir va tabiiy mato ishlab chiqaruvchi fabrikalar",
      ],
    },
  };
}

function capital(s: string) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}
