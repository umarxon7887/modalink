import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { analyzeLook } from "@/lib/demo-art/analyze";
import { DEFAULT_SLEEVE, type GarmentType, type Look } from "@/lib/demo-art/garment";
import { lookPng } from "@/lib/demo-art/render";
import { DEMO_LOOK } from "@/lib/demo-art/seed-data";
import type { AnalyzeResult, SearchParse } from "@/lib/schemas/analyze";
import { cityFromText, FABRICS, STYLE_CHIPS, uzToEnKeywords } from "@/lib/tags-dict";

/**
 * DEMO_MODE (spec §0 rule 5, §4.1): prepared results after a 2–3 s delay, fully offline.
 * Files in public/demo/ win when present (render.png for the scripted dress sketch), otherwise the
 * result is drawn by the same procedural generator so every path through the demo stays consistent.
 */
export async function demoDelay() {
  const fixed = Number(process.env.DEMO_DELAY_MS);
  const ms = Number.isFinite(fixed) && process.env.DEMO_DELAY_MS ? fixed : 2000 + Math.random() * 1000;
  await new Promise((r) => setTimeout(r, ms));
}

async function demoFile(name: string): Promise<Buffer | null> {
  try {
    return await fs.readFile(path.join(process.cwd(), "public", "demo", name));
  } catch {
    return null;
  }
}

const COLOR_WORDS: [RegExp, string[]][] = [
  [/pastel/i, ["#EFD9CE"]],
  [/qizil/i, ["#C8323C"]],
  [/ko'k|kok\b/i, ["#1F4E9C", "#C9A227"]],
  [/yashil/i, ["#3E7D5A"]],
  [/qora/i, ["#2B2B2E"]],
  [/oq\b/i, ["#F5F5F7"]],
  [/sariq|oltin/i, ["#E2B33C"]],
  [/pushti/i, ["#F4C7C3"]],
  [/bej|qum/i, ["#D9C5A0"]],
];

export function lookFromBrief(garment: GarmentType, description: string): Look {
  const colors = COLOR_WORDS.find(([re]) => re.test(description))?.[1] ?? DEMO_LOOK.colors;
  const fabric = FABRICS.find((f) => new RegExp(f.uz.replace("'", "'?"), "i").test(description));
  return { garment, colors, pattern: fabric?.pattern ?? "linen", sleeve: DEFAULT_SLEEVE[garment], pockets: /cho'ntak/i.test(description) };
}

export async function demoRender(garment: GarmentType, description: string): Promise<{ png: Buffer; look: Look }> {
  await demoDelay();
  const look = lookFromBrief(garment, description);
  const file = garment === "dress" ? await demoFile("render.png") : null;
  if (file && look.colors[0] === DEMO_LOOK.colors[0]) return { png: file, look: DEMO_LOOK };
  return { png: await lookPng(look), look };
}

export async function demoVariant(base: Look, hex: string[]): Promise<{ png: Buffer; look: Look }> {
  const look = { ...base, colors: hex };
  return { png: await lookPng(look), look };
}

export async function demoEdit(base: Look, instruction: string): Promise<{ png: Buffer; look: Look }> {
  await demoDelay();
  const t = instruction.toLowerCase();
  const look: Look = { ...base };
  if (/uzun/.test(t) || /long/.test(t)) look.sleeve = "long";
  else if (/qisqa|kalta/.test(t)) look.sleeve = "short";
  else if (/yengsiz/.test(t)) look.sleeve = "none";
  else if (/cho'ntak|chontak|pocket/.test(t)) look.pockets = true;
  else if (/kamar|belbog'|belt/.test(t)) look.belt = true;
  else {
    const c = COLOR_WORDS.find(([re]) => re.test(t));
    if (c) look.colors = [c[1][0], ...base.colors.slice(1)];
    else look.pockets = !base.pockets;
  }
  return { png: await lookPng(look), look };
}

export async function demoFabric(base: Look, fabric: string | undefined, hasPrint: boolean): Promise<{ png: Buffer; look: Look }> {
  await demoDelay();
  const f = FABRICS.find((x) => x.uz === fabric || x.en === fabric);
  const look: Look = hasPrint
    ? { ...base, pattern: "dots", colors: [base.colors[0], base.colors[1] ?? "#2B2B2E"] }
    : { ...base, pattern: f?.pattern ?? "linen", colors: f?.pattern === "adras" && base.colors.length < 3 ? [base.colors[0], "#C9A227", "#E8D9A8"] : base.colors };
  return { png: await lookPng(look), look };
}

export async function demoAnalyze(look: Look | undefined, styleUz?: string): Promise<AnalyzeResult> {
  await demoDelay();
  const style = STYLE_CHIPS.find((s) => s.uz === styleUz)?.en;
  return analyzeLook(look ?? DEMO_LOOK, { style });
}

export function demoTranslate(textUz: string): string {
  const kw = uzToEnKeywords(textUz);
  return kw.length ? kw.join(", ") : textUz;
}

export function demoSearchParse(query: string): SearchParse {
  const city = cityFromText(query);
  return { keywords_en: uzToEnKeywords(query), filters: city.length ? { city } : {} };
}

// ---- platform demo answers (spec §9.9: match the demo script texts) ----
export async function demoOrgAutofill(input: { website?: string; text?: string }): Promise<import("@/lib/schemas/platform").OrgAutofill> {
  await demoDelay();
  const t = `${input.text ?? ""} ${input.website ?? ""}`.toLowerCase();
  const national = /milliy|adras|atlas|ikat|national/.test(t);
  return {
    description_uz: national
      ? "Biz milliy naqshlarni zamonaviy ayollar kiyimida qayta talqin qiladigan toshkentlik brendmiz. Adras va atlasdan kundalik kiyiladigan ko'ylak va choponlar tikamiz."
      : "Biz sifatli tabiiy matolardan kundalik ayollar va erkaklar kiyimi ishlab chiqaramiz. Har mavsumda yangi kapsula kolleksiya chiqaramiz.",
    tags: national ? ["womenswear", "national patterns", "adras", "dresses"] : ["casualwear", "natural fabrics", "capsule collections"],
    looking_for_uz: national
      ? "Milliy naqshni minimal siluet bilan uyg'unlashtira oladigan yosh dizaynerlarni qidiramiz — frilans va amaliyot uchun."
      : "Zamonaviy siluet va tabiiy matolar bilan ishlashni yoqtiradigan yosh dizaynerlarni qidiramiz.",
  };
}
