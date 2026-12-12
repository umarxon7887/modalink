import { ApiError, handle, parseJson, requireOwnedWork } from "@/lib/api";
import { analyzeWork } from "@/lib/ai/analyze-work";
import { embedText } from "@/lib/ai/embed";
import { getRepo } from "@/lib/data";
import { PublishInput } from "@/lib/schemas/api";
import { embeddingText } from "@/lib/search";
import { makeSlug } from "@/lib/slug";
import { computeStyleSummary } from "@/lib/style-summary";

export const maxDuration = 120;

/**
 * POST /api/works/:id/publish — F7. Tags are generated first if missing (F6 "before every publish"),
 * embedding via the Edge Function, then the profile style_summary is recomputed (spec §7).
 */
export const POST = handle(async (req: Request, ctx: RouteContext<"/api/works/[id]/publish">) => {
  const { id } = await ctx.params;
  let { profile, work } = await requireOwnedWork(id, { ownerOnly: true });
  const input = await parseJson(req, PublishInput);
  const repo = getRepo();

  const ids = [...new Set([input.cover_version_id, ...input.story_version_ids])];
  const versions = await repo.listVersionsByIds(ids);
  if (versions.length !== ids.length || versions.some((v) => v.work_id !== id)) throw new ApiError("validation", "Tanlangan versiyalar bu ishga tegishli emas.");

  if (!work.tags) {
    const cover = versions.find((v) => v.id === input.cover_version_id)!;
    work = (await analyzeWork(profile, work, cover)).work;
  }
  const tags = work.tags!;
  const slug = work.slug ?? makeSlug(input.title);
  const embedding = await embedText(embeddingText(tags));

  await repo.updateWork(id, {
    slug,
    title: input.title,
    description: input.description || null,
    tags_uz: input.tags_uz ?? work.tags_uz,
    cover_version_id: input.cover_version_id,
    story_version_ids: input.story_version_ids,
    visibility: input.visibility,
    status: "published",
    published_at: work.published_at ?? new Date().toISOString(),
    ...(embedding ? { embedding } : {}),
  });

  const published = await repo.listWorksByOwner(profile.id, { publishedOnly: true });
  profile = await repo.updateProfile(profile.id, { style_summary: computeStyleSummary(published) });

  return Response.json({ slug, url: `/w/${slug}`, style_summary: profile.style_summary });
});
