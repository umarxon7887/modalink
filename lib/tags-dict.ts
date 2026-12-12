/** Small Uzbek ⇄ English vocabulary for tags, demo analysis and the offline search parser. */
import type { GarmentType, Pattern } from "@/lib/demo-art/garment";

export const STYLE_CHIPS = [
  { uz: "Minimal", en: "minimalist" },
  { uz: "Etno", en: "ethno" },
  { uz: "Streetwear", en: "streetwear" },
  { uz: "Klassik", en: "classic" },
  { uz: "Avangard", en: "avant-garde" },
] as const;

export const GARMENT_OPTIONS: { value: GarmentType; uz: string; en: string }[] = [
  { value: "dress", uz: "Ko'ylak", en: "dress" },
  { value: "blouse", uz: "Bluzka", en: "blouse" },
  { value: "pants", uz: "Shim", en: "pants" },
  { value: "skirt", uz: "Yubka", en: "skirt" },
  { value: "jacket", uz: "Kurtka", en: "jacket" },
  { value: "chopon", uz: "Chopon", en: "chapan" },
];

export const FABRICS: { uz: string; en: string; pattern: Pattern }[] = [
  { uz: "Zig'ir", en: "linen", pattern: "linen" },
  { uz: "Ipak", en: "silk", pattern: "silk" },
  { uz: "Denim", en: "denim", pattern: "denim" },
  { uz: "Atlas", en: "satin", pattern: "satin" },
  { uz: "Adras", en: "adras ikat", pattern: "adras" },
  { uz: "Trikotaj", en: "knit jersey", pattern: "knit" },
];

export const CITIES = ["Toshkent", "Samarqand", "Buxoro", "Namangan", "Farg'ona", "Andijon", "Xiva", "Nukus"];

export const SEASONS = [
  { uz: "yoz", en: "summer" },
  { uz: "bahor", en: "spring" },
  { uz: "kuz", en: "autumn" },
  { uz: "qish", en: "winter" },
];

/** Uzbek word stems → English search keywords (offline search parser and demo translation). */
export const UZ_EN: [RegExp, string][] = [
  [/ko'?ylak|koylak|libos/i, "dress"],
  [/bluzk/i, "blouse"],
  [/shim/i, "pants"],
  [/yubk/i, "skirt"],
  [/kurtk|jaket|pidjak/i, "jacket"],
  [/chopon|to'n/i, "chapan"],
  [/yozgi|yoz\b|yozda/i, "summer"],
  [/bahor/i, "spring"],
  [/kuz/i, "autumn"],
  [/qish/i, "winter"],
  [/minimal/i, "minimalist"],
  [/etno|milliy/i, "ethno"],
  [/streetwear|ko'cha/i, "streetwear"],
  [/klassik/i, "classic"],
  [/avangard/i, "avant-garde"],
  [/zig'?ir/i, "linen"],
  [/ipak/i, "silk"],
  [/denim|jins/i, "denim"],
  [/atlas/i, "satin"],
  [/adras/i, "adras ikat"],
  [/trikotaj/i, "knit jersey"],
  [/pastel/i, "pastel"],
  [/qizil/i, "red"],
  [/ko'k\b|kok\b/i, "blue"],
  [/oltin/i, "gold"],
  [/oq\b/i, "white"],
  [/qora/i, "black"],
  [/yashil/i, "green"],
  [/uzun yeng/i, "long sleeves"],
  [/qisqa yeng/i, "short sleeves"],
  [/cho'ntak|chontak/i, "pocket"],
  [/kamar|belbog'/i, "belt"],
  [/to'y|bayram/i, "festive"],
  [/ofis|ish\b/i, "office"],
  [/kundalik/i, "casual"],
];

export function uzToEnKeywords(text: string): string[] {
  const out = new Set<string>();
  for (const [re, en] of UZ_EN) if (re.test(text)) out.add(en);
  return [...out];
}

export function cityFromText(text: string): string[] {
  const t = text.toLowerCase();
  return CITIES.filter((c) => t.includes(c.toLowerCase().replace("'", "")) || t.includes(c.toLowerCase()));
}

/** Rough colour name for a HEX (used by demo analysis). */
export function colorName(hex: string): { en: string; uz: string } {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max - min < 18) return l > 200 ? { en: "white", uz: "oq" } : l < 60 ? { en: "black", uz: "qora" } : { en: "grey", uz: "kulrang" };
  let h = 0;
  if (max === r) h = ((g - b) / (max - min)) % 6;
  else if (max === g) h = (b - r) / (max - min) + 2;
  else h = (r - g) / (max - min) + 4;
  h = (h * 60 + 360) % 360;
  const light = l > 185;
  if (h < 15 || h >= 340) return light ? { en: "pastel pink", uz: "och pushti" } : { en: "red", uz: "qizil" };
  if (h < 40) return light ? { en: "beige", uz: "bej" } : { en: "terracotta", uz: "terrakota" };
  if (h < 65) return light ? { en: "butter yellow", uz: "och sariq" } : { en: "gold", uz: "oltin" };
  if (h < 160) return light ? { en: "mint", uz: "yalpiz" } : { en: "green", uz: "yashil" };
  if (h < 250) return light ? { en: "sky blue", uz: "osmon ko'k" } : { en: "blue", uz: "ko'k" };
  if (h < 300) return light ? { en: "lavender", uz: "lavanda" } : { en: "purple", uz: "binafsha" };
  return light ? { en: "pastel pink", uz: "och pushti" } : { en: "magenta", uz: "to'q pushti" };
}
