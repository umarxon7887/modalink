import { ApiError, handle, parseJson } from "@/lib/api";
import { parseSearchQuery } from "@/lib/ai/claude";
import { isDemoMode, MODELS } from "@/lib/ai/config";
import { demoSearchParse } from "@/lib/ai/demo";
import { embedText } from "@/lib/ai/embed";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getSessionUser } from "@/lib/data/session";
import type { SearchParse } from "@/lib/schemas/analyze";
import { SearchInput } from "@/lib/schemas/api";
import { clientIp, rateLimit, TtlCache } from "@/lib/rate-limit";

// Same query → same parse for 10 minutes; uncached AI parses are limited to 10/min per IP (platform spec §1).
const parseCache = new TtlCache<SearchParse>(10 * 60_000);

/**
 * POST /api/search — Katalog (spec §4.2): Uzbek query → Claude JSON (keywords_en + filters)
 * → gte-small embedding → match_works; falls back to tag search when embeddings are unavailable.
 * Public works only; link-only works never appear (F8).
 */
export const POST = handle(async (req: Request) => {
  const { query_uz, filters: ui } = await parseJson(req, SearchInput);
  const repo = getRepo();
  let parsed: SearchParse = { keywords_en: [], filters: {} };
  let model = "none";
  const started = Date.now();
  let error: string | null = null;
  const cacheKey = query_uz.trim().toLowerCase();
  const cached = query_uz ? parseCache.get(cacheKey) : undefined;
  if (cached) {
    parsed = cached;
    model = "cache";
  } else if (query_uz) {
    if (!rateLimit(`search:${clientIp(req)}`, 10, 60_000)) throw new ApiError("limit_reached", "Juda ko'p qidiruv. Bir daqiqadan keyin urinib ko'ring.");
    if (isDemoMode()) {
      parsed = demoSearchParse(query_uz);
      model = "demo";
    } else {
      try {
        parsed = await parseSearchQuery(query_uz);
        model = MODELS.claude;
      } catch (e) {
        // search must never break the demo: fall back to the offline parser
        error = e instanceof Error ? e.message : String(e);
        parsed = demoSearchParse(query_uz);
        model = "fallback";
      }
    }
    if (!error) parseCache.set(cacheKey, parsed);
  }
  const filters = {
    ...parsed.filters,
    ...Object.fromEntries(Object.entries(ui).filter(([, v]) => (Array.isArray(v) ? v.length : v))),
  };
  const embedding = parsed.keywords_en.length ? await embedText(parsed.keywords_en.join(", ")) : null;
  const works = await repo.searchWorks({ embedding, keywordsEn: parsed.keywords_en, filters, limit: 48 });

  const user = await getSessionUser();
  if (query_uz && user && model !== "cache") {
    await repo
      .logAiJob({ user_id: user.id, work_id: null, task: "search", model, status: error ? "error" : model === "demo" ? "demo" : "ok", latency_ms: Date.now() - started, error })
      .catch(() => undefined);
  }
  return Response.json({ works: await toWorkCards(works), parsed: { ...parsed, filters } });
});
