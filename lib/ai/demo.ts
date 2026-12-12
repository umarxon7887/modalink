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

/** DEMO structureBrief: deterministic parse; asks for budget/deadline instead of inventing them. */
export async function demoStructureBrief(text: string, type: import("@/lib/schemas/platform").OfferType): Promise<import("@/lib/schemas/platform").BriefResult> {
  const { parseBudgetUzs, parseCount, parseDeadline } = await import("@/lib/brief-parse");
  await demoDelay();
  const kw = uzToEnKeywords(text);
  const garment = GARMENT_FROM_KW.find((g) => kw.includes(g.en)) ?? GARMENT_FROM_KW[0];
  const national = /milliy|adras|atlas|ikat|etno/i.test(text);
  const season = SEASON_FROM_KW.filter((s) => kw.includes(s.en));
  const fabrics = FABRICS.filter((f) => kw.includes(f.en));
  const count = parseCount(text);
  const budget = parseBudgetUzs(text);
  const deadline = parseDeadline(text, new Date());
  const city = cityFromText(text)[0];
  const style = national ? ["ethno"] : kw.includes("minimalist") ? ["minimalist"] : ["classic"];
  const styleUz = national ? ["etno", "milliy naqsh"] : kw.includes("minimalist") ? ["minimalizm"] : ["klassik"];
  const seasonEn = season.length ? season.map((s) => s.en) : [];
  const title = `${season[0] ? capital(season[0].uz) + " uchun " : ""}${national ? "milliy naqshli " : ""}${garment.uz.toLowerCase()}${count ? ` (${count} ta)` : ""}`;
  const questions: import("@/lib/schemas/platform").BriefQuestion[] = [
    { id: "stage", question_uz: "Eskizlar qaysi bosqichgacha kerak?", options_uz: ["Faqat eskiz", "Eskiz + AI render", "Tech pack bilan"] },
    ...(fabrics.length ? [] : [{ id: "fabric", question_uz: "Qaysi matoda?", options_uz: ["Adras", "Atlas", "Zig'ir", "Dizayner taklif qilsin"] }]),
    ...(budget == null ? [{ id: "budget", question_uz: "Byudjet qancha?", options_uz: ["1 mln so'mgacha", "1–3 mln so'm", "3 mln so'mdan ko'p"] }] : []),
    ...(deadline == null ? [{ id: "deadline", question_uz: "Qachongacha kerak?", options_uz: ["1 hafta", "2 hafta", "1 oy"] }] : []),
  ].slice(0, 4);
  const tagsEn = {
    style, garment_type: garment.en, fabric: fabrics.map((f) => f.en), season: seasonEn,
    keywords: [...new Set([...kw, ...(national ? ["national patterns", "ikat"] : []), garment.en])],
  };
  return {
    brief: {
      type,
      title_uz: capital(title).split(" ").slice(0, 8).join(" "),
      deliverables_uz: `${count ?? "Bir nechta"} ta ${garment.uz.toLowerCase()} eskizi${national ? ", milliy naqsh elementlari bilan" : ""}.`,
      garment_type: garment.uz.toLowerCase(),
      fabric: fabrics.map((f) => f.uz.toLowerCase()),
      deadline,
      budget_uzs: budget,
      location_uz: city ?? "Masofaviy",
      description_uz: `${national ? "Milliy naqshni zamonaviy siluetda" : "Zamonaviy va qulay siluetda"} ${season[0] ? season[0].uz + " mavsumi uchun " : ""}${garment.uz.toLowerCase()} kolleksiyasi uchun eskizlar kerak. Eskizlar portfolioingizda qoladi va eng yaxshilari ishlab chiqarishga ketadi.`,
    },
    tags: tagsEn,
    tags_uz: {
      style: styleUz, garment_type: garment.uz.toLowerCase(), fabric: fabrics.map((f) => f.uz.toLowerCase()),
      season: season.map((s) => s.uz), keywords: [...styleUz, garment.uz.toLowerCase(), ...season.map((s) => s.uz)],
    },
    questions,
  };
}

export async function demoRefineBrief(brief: import("@/lib/schemas/platform").Brief, questionId: string, answer: string): Promise<{ brief: import("@/lib/schemas/platform").Brief }> {
  const { parseBudgetUzs, parseDeadline } = await import("@/lib/brief-parse");
  await demoDelay();
  const b = { ...brief };
  if (questionId === "stage") {
    const base = b.deliverables_uz.replace(/\s*\(.*\)\.?$/, "").replace(/\.$/, "");
    b.deliverables_uz = `${base} (${answer.toLowerCase()}).`;
  } else if (questionId === "fabric") b.fabric = /dizayner/i.test(answer) ? [] : [answer.toLowerCase()];
  else if (questionId === "budget") b.budget_uzs = parseBudgetUzs(answer.replace(/gacha|dan ko'p|–.*mln/, " mln")) ?? b.budget_uzs;
  else if (questionId === "deadline") b.deadline = parseDeadline(answer, new Date()) ?? b.deadline;
  else b.description_uz = `${b.description_uz} ${answer}.`;
  return { brief: b };
}

const GARMENT_FROM_KW = [
  { en: "dress", uz: "Ko'ylak" }, { en: "blouse", uz: "Bluzka" }, { en: "pants", uz: "Shim" },
  { en: "skirt", uz: "Yubka" }, { en: "jacket", uz: "Kurtka" }, { en: "chapan", uz: "Chopon" },
];
const SEASON_FROM_KW = [
  { en: "spring", uz: "bahor" }, { en: "summer", uz: "yoz" }, { en: "autumn", uz: "kuz" }, { en: "winter", uz: "qish" },
];
const capital = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/**
 * DEMO explainMatches: concrete, non-repeating reasons built from each candidate's own works
 * (title + overlapping style/fabric/garment/season/colour terms), max 18 words.
 */
export async function demoExplainMatches(queryKeywordsEn: string[], candidates: import("@/lib/schemas/platform").ExplainCandidate[], audience: "business" | "designer" = "business"): Promise<import("@/lib/schemas/platform").MatchExplanation[]> {
  await demoDelay();
  const q = new Set(queryKeywordsEn.flatMap((k) => k.toLowerCase().split(/\s+/)));
  const hit = (s: string | undefined) => !!s && s.toLowerCase().split(/\s+/).some((t) => q.has(t) || q.has(t.replace(/s$/, "")));
  const used = new Set<string>();
  return candidates.map((c) => {
    let best: { title: string; parts: string[] } = { title: c.works[0]?.title ?? "", parts: [] };
    for (const w of c.works) {
      if (!w.tags || !w.tags_uz) continue;
      const parts: string[] = [];
      w.tags.style.forEach((s, i) => hit(s) && w.tags_uz!.style[i] && parts.push(`${w.tags_uz!.style[i]} uslubi`));
      w.tags.fabric.forEach((f, i) => hit(f) && w.tags_uz!.fabric[i] && parts.push(`${w.tags_uz!.fabric[i]} mato`));
      if (hit(w.tags.garment_type)) parts.push(w.tags_uz.garment_type);
      w.tags.season.forEach((s, i) => hit(s) && w.tags_uz!.season[i] && parts.push(`${w.tags_uz!.season[i]} mavsumi`));
      w.tags.colors.forEach((col) => hit(col.name_en) && parts.push(`${col.name_uz} rang`));
      if (parts.length > best.parts.length) best = { title: w.title, parts };
    }
    const facets = [...new Set(best.parts)].slice(0, 3);
    let why = facets.length
      ? audience === "designer"
        ? `"${best.title}" taklifida ${facets.join(", ")} — portfoliongizga to'g'ridan-to'g'ri mos.`
        : `"${best.title}" ishida ${facets.join(", ")} — so'rovingizga to'g'ridan-to'g'ri mos.`
      : audience === "designer"
        ? `"${best.title}" taklifi sizning siluet va detal ishlovingizga yaqin.`
        : `"${best.title}" ishidagi siluet va detal ishlovi so'rovingizga yaqin.`;
    if (used.has(why)) why = why.replace("to'g'ridan-to'g'ri mos", `mos${c.city ? `, ${c.city}dan` : ""}`);
    used.add(why);
    const adj = facets.length >= 3 ? 3 : facets.length === 0 ? -8 : 0;
    return { id: c.id, score_adj: adj, why_uz: why.split(" ").slice(0, 18).join(" ") };
  });
}

export interface ResponseFacts {
  id: string;
  first_name: string;
  score: number;
  price_uzs: number | null;
  days: number | null;
  ethno: boolean; // strongest in national patterns
}

/** DEMO summarizeResponses: one sentence naming each of the top 3 by a distinct strength (spec §4.8 example). */
export async function demoSummarizeResponses(r: ResponseFacts[]): Promise<import("@/lib/schemas/platform").ResponsesSummary> {
  await demoDelay();
  if (!r.length) return { summary_uz: "Hali javob yo'q.", best_ids: [] };
  const byScore = [...r].sort((a, b) => b.score - a.score);
  const fit = byScore[0];
  const rest = byScore.filter((x) => x.id !== fit.id);
  const ethno = rest.find((x) => x.ethno) ?? null;
  const cheapFast = [...rest.filter((x) => x.id !== ethno?.id)].sort((a, b) => (a.price_uzs ?? 9e15) + (a.days ?? 999) * 1e5 - ((b.price_uzs ?? 9e15) + (b.days ?? 999) * 1e5))[0] ?? null;
  const parts = [`${fit.first_name} — uslub bo'yicha eng yaqin`];
  if (ethno) parts.push(`${ethno.first_name} — milliy naqshda eng kuchli`);
  if (cheapFast) parts.push(`${cheapFast.first_name} — eng tez va arzon`);
  const best = [fit, ethno, cheapFast].filter((x): x is ResponseFacts => !!x);
  return { summary_uz: `${best.length} ta javob briefga eng mos. ${parts.join(", ")}.`, best_ids: best.map((x) => x.id) };
}

const STYLE_STRENGTH_UZ: Record<string, string> = {
  etno: "Milliy naqsh", minimalizm: "minimal siluet", klassik: "klassik bichim", streetwear: "ko'cha uslubi", avangard: "avangard shakl",
};
const COMBO_UZ: Record<string, string> = {
  "etno|minimalizm": "yangi kapsula", "minimalizm|etno": "yangi kapsula", "streetwear|etno": "zamonaviy milliy streetwear", "etno|streetwear": "zamonaviy milliy streetwear",
};

/** DEMO suggestCollaborators: complementary top styles, "X + sizning Y = Z" (spec §4.5a example). */
export async function demoSuggestCollaborators(
  me: { top: string | null },
  candidates: { id: string; top: string | null }[],
): Promise<{ id: string; why_uz: string }[]> {
  const mine = me.top ?? "minimalizm";
  const picks = candidates.filter((c) => c.top && c.top !== mine).slice(0, 2);
  return picks.map((c) => {
    const theirs = STYLE_STRENGTH_UZ[c.top!] ?? c.top!;
    const yours = (STYLE_STRENGTH_UZ[mine] ?? mine).toLowerCase();
    const result = COMBO_UZ[`${c.top}|${mine}`] ?? "qiziq hamkorlik kolleksiyasi";
    return { id: c.id, why_uz: `${theirs[0].toUpperCase()}${theirs.slice(1)} + sizning ${yours}ingiz = ${result}` };
  });
}
