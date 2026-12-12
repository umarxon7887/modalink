import "server-only";
import sharp from "sharp";
import { analyzeWork } from "@/lib/ai/analyze-work";
import { isDemoMode } from "@/lib/ai/config";
import { embedText } from "@/lib/ai/embed";
import { saveGeneratedVersion } from "@/lib/ai/run";
import { ApiError } from "@/lib/api-error";
import { getRepo } from "@/lib/data";
import type { Profile } from "@/lib/data/types";
import type { Look } from "@/lib/demo-art/garment";
import { normaliseUpload } from "@/lib/images";
import { embeddingText } from "@/lib/search";
import { makeSlug } from "@/lib/slug";
import { computeStyleSummary } from "@/lib/style-summary";

/** DEMO_MODE has no vision model: describe an upload by its dominant colour so tags still differ per work. */
async function demoLookFor(png: Buffer, i: number): Promise<Look> {
  const { dominant } = await sharp(png).stats();
  const hex = `#${[dominant.r, dominant.g, dominant.b].map((x) => x.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
  const garments: Look["garment"][] = ["dress", "blouse", "skirt"];
  return { garment: garments[i % 3], colors: [hex], pattern: "solid", sleeve: "short" };
}

/**
 * Onboarding step 3 (spec §4.1): up to 3 photos of finished works → each becomes a published work,
 * AI analyses it (tags, title), then the profile's style summary is recomputed from them.
 */
export async function importFirstWorks(profile: Profile, files: Buffer[]) {
  if (profile.role !== "designer") throw new ApiError("forbidden_role", "Bu qadam dizaynerlar uchun.");
  if (!files.length || files.length > 3) throw new ApiError("validation", "1–3 ta rasm yuklang.");
  const pngs = await Promise.all(files.map((f) => normaliseUpload(f, { flattenWhite: true })));
  const repo = getRepo();
  const demo = isDemoMode();
  const created = [];
  for (const [i, png] of pngs.entries()) {
    let work = await repo.createWork(profile.id, "Nomsiz ish");
    const version = await saveGeneratedVersion({
      profile, work, png, kind: "render", parentId: null, promptUz: null, promptEn: null,
      params: demo ? { look: await demoLookFor(png, i) } : null, model: "upload",
    });
    work = await repo.updateWork(work.id, { current_version_id: version.id, cover_version_id: version.id });
    work = (await analyzeWork(profile, work, version)).work;
    const embedding = work.tags ? await embedText(embeddingText(work.tags)) : null;
    work = await repo.updateWork(work.id, {
      slug: makeSlug(work.title),
      story_version_ids: [version.id],
      visibility: "public",
      status: "published",
      published_at: new Date().toISOString(),
      ...(embedding ? { embedding } : {}),
    });
    created.push({ id: work.id, slug: work.slug, title: work.title, tags_uz: work.tags_uz });
  }
  const published = await repo.listWorksByOwner(profile.id, { publishedOnly: true });
  const updated = await repo.updateProfile(profile.id, { style_summary: computeStyleSummary(published) });
  return { works: created, style_summary: updated.style_summary };
}
