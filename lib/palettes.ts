/** Ready palettes for F2 (spec §3.3), names in Uzbek, values HEX. */
export interface Palette {
  name: string; // Uzbek display name
  name_en: string; // used in prompts
  hex: string[];
}

export const PALETTES: Palette[] = [
  { name: "Pastel", name_en: "pastel", hex: ["#F4C7C3", "#BFE3D0", "#CFC6EA", "#F7E3B5"] },
  { name: "Tuproq ranglari", name_en: "earth tones", hex: ["#A0522D", "#C2A385", "#6B4F3A", "#D9C5A0"] },
  { name: "Monoxrom", name_en: "monochrome", hex: ["#2B2B2E", "#6E6E73", "#D2D2D7", "#F5F5F7"] },
  { name: "Yorqin", name_en: "vivid", hex: ["#FF4F5E", "#FFB400", "#00A6A6", "#3D5AFE"] },
  { name: "Milliy: ko'k-oltin", name_en: "Uzbek national blue and gold", hex: ["#1F4E9C", "#C9A227", "#0E2A5C", "#E8D9A8"] },
];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const isHex = (s: string) => HEX_RE.test(s);

/**
 * Turns the user's choice (1+ ready palettes and/or 1–3 custom HEX colours) into exactly 4 variant palettes.
 * Each variant rotates the colour order so the main colour differs between cards.
 */
export function buildVariantPalettes(selected: string[], custom: string[] = []): { name: string; hex: string[] }[] {
  const sources: { name: string; hex: string[] }[] = [];
  for (const n of selected) {
    const p = PALETTES.find((x) => x.name === n);
    if (p) sources.push({ name: p.name_en, hex: p.hex });
  }
  const customHex = custom.filter(isHex).slice(0, 3);
  if (customHex.length) sources.push({ name: "custom", hex: customHex });
  if (!sources.length) sources.push({ name: PALETTES[0].name_en, hex: PALETTES[0].hex });

  const out: { name: string; hex: string[] }[] = [];
  for (let i = 0; out.length < 4; i++) {
    const src = sources[i % sources.length];
    const round = Math.floor(i / sources.length);
    const k = round % src.hex.length;
    const rotated = [...src.hex.slice(k), ...src.hex.slice(0, k)].slice(0, 3);
    out.push({ name: src.name, hex: rotated });
  }
  return out;
}
