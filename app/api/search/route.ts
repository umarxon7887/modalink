import { colorFamily, type ColorFamily } from "@/lib/color-family";
import { ApiError, handle, parseJson } from "@/lib/api";
import { parseSearchQuery } from "@/lib/ai/claude";
import { isDemoMode, MODELS } from "@/lib/ai/config";
import { demoSearchParse } from "@/lib/ai/demo";
import { embedText } from "@/lib/ai/embed";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getCurrentProfile } from "@/lib/data/session";
import type { Profile, Work } from "@/lib/data/types";
import { explainWorks, keywordsFromTags, matchDesigners } from "@/lib/match-service";
import { clientIp, rateLimit, TtlCache } from "@/lib/rate-limit";
import type { SearchParse } from "@/lib/schemas/analyze";
import { SearchInput } from "@/lib/schemas/api";
import { toPercent } from "@/lib/matching";
import { scoreWork } from "@/lib/search";

// Same query → same parse for 10 minutes; uncached AI parses are limited to 10/min per IP (platform spec §1).
const parseCache = new TtlCache<SearchParse>(10 * 60_000);

type Filters = { garment_type?: string; style?: string; city?: string[]; season?: string; fabric?: string; color?: ColorFamily; grad_year?: number; ready?: boolean };

/** "AI: menga mos" keywords: a designer's own styles; a business's open offers' tags (spec §4.2). */
async function forMeKeywords(p: Profile | null): Promise<string[]> {
  if (!p) return [];
  const repo = getRepo();
  if (p.role === "business") {
    const [m] = await repo.listMemberships(p.id);
    if (!m) return [];
    const offers = await repo.listOffers({ orgId: m.org_id, status: ["open"] });
    return [...new Set(offers.flatMap((o) => (o.tags ? keywordsFromTags(o.tags) : [])))];
  }
  const mine = await repo.listWorksByOwner(p.id, { publishedOnly: true });
  return [...new Set(mine.flatMap((w) => (w.tags ? [...w.tags.style, w.tags.garment_type, ...w.tags.fabric] : [])))];
}

/**
 * POST /api/search — Katalog (spec §4.2, §7): Uzbek query → Claude JSON → embedding → match_works;
 * top-12 results carry a percent and a "nega mos" reason; `mode: designers` groups by designer.
 */
export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, SearchInput);
  const { query_uz, mode, sort } = input;
  const repo = getRepo();
  const profile = await getCurrentProfile().catch(() => null);

  let parsed: SearchParse = { keywords_en: [], filters: {} };
  let model = "none";
  let error: string | null = null;
  const started = Date.now();
  if (input.parsed_override) {
    parsed = { keywords_en: input.parsed_override.keywords_en, filters: input.parsed_override.filters };
    model = "override";
  } else if (query_uz) {
    const cacheKey = query_uz.trim().toLowerCase();
    const cached = parseCache.get(cacheKey);
    if (cached) {
      parsed = cached;
      model = "cache";
    } else {
      if (!rateLimit(`search:${clientIp(req)}`, 10, 60_000)) throw new ApiError("limit_reached", "Juda ko'p qidiruv. Bir daqiqadan keyin urinib ko'ring.");
      if (isDemoMode()) {
        parsed = demoSearchParse(query_uz);
        model = "demo";
      } else {
        try {
          parsed = await parseSearchQuery(query_uz);
          model = MODELS.claude;
        } catch (e) {
          error = e instanceof Error ? e.message : String(e); // search never breaks: offline parser
          parsed = demoSearchParse(query_uz);
          model = "fallback";
        }
      }
      if (!error) parseCache.set(cacheKey, parsed);
    }
  }
  const ui = Object.fromEntries(Object.entries(input.filters).filter(([, v]) => (Array.isArray(v) ? v.length : v !== undefined && v !== "" && v !== false))) as Filters;
  const filters: Filters = { ...(parsed.filters as Filters), ...ui };
  const keywords = parsed.keywords_en;
  if (profile && query_uz && !["cache", "override"].includes(model)) {
    await repo
      .logAiJob({ user_id: profile.id, work_id: null, task: "search", model, status: error ? "error" : model === "demo" ? "demo" : "ok", latency_ms: Date.now() - started, error })
      .catch(() => undefined);
  }
  const understood = { keywords_en: keywords, filters: parsed.filters as Filters };

  if (mode === "designers") {
    const kw = keywords.length ? keywords : await forMeKeywords(profile);
    if (!kw.length) {
      // guests without a query: browse designers by followers, each with three works (no percent)
      const [list, pub] = await Promise.all([repo.listDesigners(120), repo.listPublicWorks(600)]);
      const cards = await toWorkCards(pub);
      const by = new Map<string, typeof cards>();
      for (const c of cards) by.set(c.owner_id, [...(by.get(c.owner_id) ?? []), c]);
      const browse = list
        .filter((d) => (by.get(d.id)?.length ?? 0) > 0)
        .filter((d) => (!filters.city?.length || filters.city.includes(d.city ?? "")) && (!filters.ready || d.open_to.some((o) => o === "freelance" || o === "fulltime")))
        .sort((a, b) => (b.follower_count ?? 0) - (a.follower_count ?? 0))
        .slice(0, 24)
        .map((d) => ({
          designer: { id: d.id, handle: d.handle, full_name: d.full_name, avatar_url: d.avatar_url, city: d.city, open_to: d.open_to, grad_year: d.grad_year, style_summary: d.style_summary, specialties: d.specialties, follower_count: d.follower_count ?? 0 },
          score: 0,
          browse: true,
          why_uz: null,
          works: (by.get(d.id) ?? []).slice(0, 3),
        }));
      return Response.json({ mode, designers: browse, understood });
    }
    const designers = await matchDesigners({
      profile, queryText: query_uz || kw.join(", "), keywordsEn: kw,
      filters: { garment_type: filters.garment_type, city: filters.city?.length === 1 ? filters.city[0] : undefined },
      limit: 12,
    });
    const filtered = designers.filter(
      (d) => (!filters.city?.length || filters.city.includes(d.designer.city ?? "")) && (!filters.ready || d.designer.open_to.length > 0) && (!filters.grad_year || d.designer.grad_year === filters.grad_year),
    );
    return Response.json({ mode, designers: filtered, understood });
  }

  const embedding = keywords.length ? await embedText(keywords.join(", ")) : null;
  const { fabric, color, grad_year, ready, ...core } = filters;
  let works: Work[] = await repo.searchWorks({ embedding, keywordsEn: keywords, filters: core, limit: 96 });
  if (fabric) works = works.filter((w) => w.tags?.fabric.some((f) => f.toLowerCase().includes(fabric.toLowerCase())));
  if (color) works = works.filter((w) => w.tags?.colors.some((c) => colorFamily(c.hex) === color));
  if (grad_year || ready) {
    const owners = new Map((await repo.listProfiles([...new Set(works.map((w) => w.owner_id))])).map((p) => [p.id, p]));
    works = works.filter((w) => {
      const o = owners.get(w.owner_id);
      return (!grad_year || o?.grad_year === grad_year) && (!ready || (o?.open_to.length ?? 0) > 0);
    });
  }
  let forMe: string[] = [];
  const views = sort === "views" ? await repo.viewCountsSince("2000-01-01") : null;
  if (!keywords.length) {
    if (sort === "popular") works.sort((a, b) => b.likes_count - a.likes_count);
    else if (sort === "for_me") {
      forMe = await forMeKeywords(profile);
      if (forMe.length) works = works.map((w) => ({ w, s: scoreWork(w, forMe) })).sort((a, b) => b.s - a.s).map((x) => x.w);
    } else if (views) works.sort((a, b) => (views.get(b.id) ?? 0) - (views.get(a.id) ?? 0) || b.likes_count - a.likes_count);
    else works.sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
  } else if (sort === "popular") works.sort((a, b) => b.likes_count - a.likes_count);
  else if (views) works.sort((a, b) => (views.get(b.id) ?? 0) - (views.get(a.id) ?? 0));
  works = works.slice(0, 48);
  const cards = await toWorkCards(works);
  // "Tavsiya etilgan" without a query: percent from the viewer's own styles (no AI call), no reason text
  const result = keywords.length
    ? await explainWorks(profile, query_uz || keywords.join(", "), keywords, cards.map((c) => ({ ...c, sim: scoreWork(c, keywords) })))
    : cards.map((c) => ({ ...c, score: forMe.length ? toPercent(scoreWork(c, forMe)) : null, why_uz: null }));
  return Response.json({ mode, works: result, understood, parsed: { keywords_en: keywords, filters } });
});
