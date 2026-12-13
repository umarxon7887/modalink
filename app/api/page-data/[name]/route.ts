import { handle } from "@/lib/api";
import { LOADERS, type PageName } from "@/lib/page-data/loaders";
import type { PageQuery } from "@/lib/page-data/types";

/**
 * GET /api/page-data/{name}?…  → {data} | {redirect} | {notFound}
 * Data for one client-rendered page (docs/pages-split-plan.md §2). Query = route params + search params.
 */
export const GET = handle(async (req: Request, ctx: { params: Promise<{ name: string }> }) => {
  const { name } = await ctx.params;
  if (!Object.hasOwn(LOADERS, name)) return Response.json({ notFound: true }, { status: 404 });
  const q: PageQuery = Object.fromEntries(new URL(req.url).searchParams);
  const result = await LOADERS[name as PageName](q);
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
});
