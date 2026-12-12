/** Katalog "Rang" filter (spec §4.2): map any tag hex to a small set of colour families. */
export const COLOR_FAMILIES = [
  { v: "red", l: "Qizil", hex: "#C8323C" },
  { v: "pink", l: "Pushti", hex: "#F4C7C3" },
  { v: "orange", l: "To'q sariq", hex: "#E07B39" },
  { v: "yellow", l: "Sariq", hex: "#E2B33C" },
  { v: "green", l: "Yashil", hex: "#3E7D5A" },
  { v: "blue", l: "Ko'k", hex: "#1F4E9C" },
  { v: "purple", l: "Binafsha", hex: "#7A4FA0" },
  { v: "beige", l: "Bej", hex: "#D9C5A0" },
  { v: "brown", l: "Jigarrang", hex: "#7A5134" },
  { v: "black", l: "Qora", hex: "#2B2B2E" },
  { v: "white", l: "Oq", hex: "#F5F5F7" },
  { v: "gray", l: "Kulrang", hex: "#9A9AA0" },
] as const;
export type ColorFamily = (typeof COLOR_FAMILIES)[number]["v"];
export const COLOR_FAMILY_VALUES = COLOR_FAMILIES.map((c) => c.v) as [ColorFamily, ...ColorFamily[]];

export function colorFamily(hex: string): ColorFamily | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? 60 * (((g - b) / d) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  if (h < 0) h += 360;
  if (l < 0.2) return "black";
  if (l > 0.93) return "white";
  if (s < 0.12) return "gray";
  if (h >= 15 && h < 50 && l > 0.68) return "beige";
  if (h >= 15 && h < 45 && l < 0.45) return "brown";
  if (h < 12 || h >= 340) return l > 0.75 ? "pink" : "red";
  if (h >= 300) return "pink";
  if (h < 40) return l > 0.75 ? "pink" : "orange";
  if (h < 70) return "yellow";
  if (h < 170) return "green";
  if (h < 255) return "blue";
  return "purple";
}
