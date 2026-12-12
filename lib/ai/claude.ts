import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ApiError } from "@/lib/api-error";
import { AnalyzeResult, SearchParse } from "@/lib/schemas/analyze";
import { BestWorks, BriefResult, CollaboratorSuggestions, type ExplainCandidate, MatchExplanations, OrgAutofill, PriceAdvice, RefineResult, ResponsesSummary } from "@/lib/schemas/platform";
import { MODELS } from "./config";
import { ANALYZE_SYSTEM, BRIEF_SYSTEM, briefUser, COLLAB_SYSTEM, EXPLAIN_FOR_DESIGNER_SYSTEM, EXPLAIN_SYSTEM, explainUser, PICK_WORKS_SYSTEM, PRICE_SYSTEM, SUMMARIZE_SYSTEM, ORG_AUTOFILL_SYSTEM, REFINE_SYSTEM, refineUser, searchPrompt, TRANSLATE_SYSTEM } from "./prompts";

let anthropic: Anthropic | null = null;
function client() {
  if (!process.env.ANTHROPIC_API_KEY) throw new ApiError("ai_failed", "AI xizmati sozlanmagan (ANTHROPIC_API_KEY yo'q). DEMO_MODE=true bilan sinab ko'ring.");
  anthropic ??= new Anthropic({ timeout: 90_000, maxRetries: 1 });
  return anthropic;
}

// Server-side refusal fallback (Claude API docs): routes a declined request to a fallback model automatically.
const FALLBACK = { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

function mapError(e: unknown): never {
  if (e instanceof ApiError) throw e;
  if (e instanceof Anthropic.APIConnectionTimeoutError) throw new ApiError("ai_timeout", "AI juda uzoq javob berdi. Qaytadan urinib ko'ring.");
  if (e instanceof Anthropic.RateLimitError) throw new ApiError("ai_failed", "AI hozir band. Bir daqiqadan keyin urinib ko'ring.");
  if (e instanceof Anthropic.APIError) {
    console.error("[claude]", e.status, e.message);
    throw new ApiError("ai_failed", "AI tahlili chiqmadi, qaytadan urinib ko'ring.");
  }
  console.error("[claude]", e);
  throw new ApiError("ai_failed", "AI tahlili chiqmadi, qaytadan urinib ko'ring.");
}

/** Short Uzbek → English translation before the image model (spec §4.2 "Tarjima"). */
export async function translateToEnglish(textUz: string): Promise<string> {
  if (!textUz.trim()) return "";
  try {
    const res = await client().beta.messages.create({
      model: MODELS.claude,
      max_tokens: 400,
      ...FALLBACK,
      output_config: { effort: "low" },
      system: TRANSLATE_SYSTEM,
      messages: [{ role: "user", content: textUz }],
    });
    if (res.stop_reason === "refusal") throw new ApiError("ai_failed", "Tavsifni tarjima qilib bo'lmadi. Boshqacha yozib ko'ring.");
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return text || textUz;
  } catch (e) {
    mapError(e);
  }
}

const img = (png: Buffer) => ({ type: "image" as const, source: { type: "base64" as const, media_type: "image/png" as const, data: png.toString("base64") } });

/** F5 + F6 in one call: advisor + tags, forced to the spec JSON via structured output, then zod-checked. */
export async function analyzeGarment(renderPng: Buffer, sketchPng?: Buffer | null): Promise<AnalyzeResult> {
  try {
    const res = await client().beta.messages.parse({
      model: MODELS.claude,
      max_tokens: 4000,
      ...FALLBACK,
      output_config: { effort: "medium", format: betaZodOutputFormat(AnalyzeResult) },
      system: ANALYZE_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            img(renderPng),
            ...(sketchPng ? [img(sketchPng), { type: "text" as const, text: "The second image is the designer's original sketch." }] : []),
            { type: "text" as const, text: "Analyze this garment and return the JSON." },
          ],
        },
      ],
    });
    if (res.stop_reason === "refusal") throw new ApiError("ai_failed", "AI bu rasmni tahlil qila olmadi. Boshqa versiyani tanlang.");
    return AnalyzeResult.parse(res.parsed_output);
  } catch (e) {
    mapError(e);
  }
}

/** Katalog: Uzbek natural-language query → English keywords + filters (spec §4.2). */
export async function parseSearchQuery(query: string): Promise<SearchParse> {
  try {
    const res = await client().beta.messages.parse({
      model: MODELS.claude,
      max_tokens: 800,
      ...FALLBACK,
      output_config: { effort: "low", format: betaZodOutputFormat(SearchParse) },
      messages: [{ role: "user", content: searchPrompt(query) }],
    });
    return SearchParse.parse(res.parsed_output);
  } catch (e) {
    mapError(e);
  }
}

/** Generic structured call used by the platform AI functions (spec §5): JSON forced + zod re-check. */
export async function structured<T extends import("zod").ZodType>(schema: T, system: string, user: string, effort: "low" | "medium" = "low", maxTokens = 3000): Promise<import("zod").infer<T>> {
  try {
    const res = await client().beta.messages.parse({
      model: MODELS.claude,
      max_tokens: maxTokens,
      ...FALLBACK,
      output_config: { effort, format: betaZodOutputFormat(schema) },
      system,
      messages: [{ role: "user", content: user }],
    });
    if (res.stop_reason === "refusal") throw new ApiError("ai_failed", "AI bu so'rovni bajara olmadi. Boshqacha yozib ko'ring.");
    return schema.parse(res.parsed_output);
  } catch (e) {
    mapError(e);
  }
}

export const orgAutofill = (input: { siteText?: string; text?: string }) =>
  structured(
    OrgAutofill,
    ORG_AUTOFILL_SYSTEM,
    `${input.text ? `<request>${input.text}</request>\n` : ""}${input.siteText ? `<site>${input.siteText}</site>` : ""}`,
  );

/** structureBrief (spec §5): free Uzbek text → brief + tags + clarifying questions. Optional reference image. */
export async function structureBrief(p: { text: string; type: string; image?: Buffer | null }): Promise<BriefResult> {
  const today = new Date().toISOString().slice(0, 10);
  if (!p.image) return structured(BriefResult, BRIEF_SYSTEM, briefUser({ ...p, today }), "medium", 4000);
  try {
    const res = await client().beta.messages.parse({
      model: MODELS.claude,
      max_tokens: 4000,
      ...FALLBACK,
      output_config: { effort: "medium", format: betaZodOutputFormat(BriefResult) },
      system: BRIEF_SYSTEM,
      messages: [{ role: "user", content: [img(p.image), { type: "text" as const, text: `Reference image attached.\n${briefUser({ ...p, today })}` }] }],
    });
    if (res.stop_reason === "refusal") throw new ApiError("ai_failed", "AI bu so'rovni bajara olmadi. Boshqacha yozib ko'ring.");
    return BriefResult.parse(res.parsed_output);
  } catch (e) {
    mapError(e);
  }
}

export const refineBrief = (p: { brief: unknown; question: string; answer: string }) => structured(RefineResult, REFINE_SYSTEM, refineUser(p));

/** explainMatches (spec §5, batch): one call for up to 12 candidates. */
export async function explainMatches(query: string, candidates: ExplainCandidate[], audience: "business" | "designer" = "business") {
  const slim = candidates.map((c) => ({
    id: c.id, city: c.city, open_to: c.open_to, style_summary: c.style_summary,
    works: c.works.map((w) => ({ title: w.title, style: w.tags?.style, garment: w.tags?.garment_type, fabric: w.tags?.fabric, colors: w.tags?.colors.map((x) => x.name_en), season: w.tags?.season })),
  }));
  return (await structured(MatchExplanations, audience === "designer" ? EXPLAIN_FOR_DESIGNER_SYSTEM : EXPLAIN_SYSTEM, explainUser({ query, candidates: slim }), "low", 3000)).items;
}

export const summarizeResponses = (brief: unknown, responses: unknown) =>
  structured(ResponsesSummary, SUMMARIZE_SYSTEM, `Brief: ${JSON.stringify(brief)}\n<request>${JSON.stringify(responses)}</request>`);

export const pickBestWorks = (brief: unknown, works: unknown) =>
  structured(BestWorks, PICK_WORKS_SYSTEM, `Brief: ${JSON.stringify(brief)}\n<candidates>${JSON.stringify(works)}</candidates>`);

export const suggestCollaborators = async (me: unknown, candidates: unknown) =>
  (await structured(CollaboratorSuggestions, COLLAB_SYSTEM, `User: ${JSON.stringify(me)}\n<candidates>${JSON.stringify(candidates)}</candidates>`)).items;

export const suggestPrice = (input: { service: string; baseline: unknown; refs: unknown; designer: unknown }) =>
  structured(
    PriceAdvice,
    PRICE_SYSTEM,
    `Baseline: ${JSON.stringify(input.baseline)}\nDesigner: ${JSON.stringify(input.designer)}\n<request>${input.service}</request>\n<references>${JSON.stringify(input.refs)}</references>`,
  );
