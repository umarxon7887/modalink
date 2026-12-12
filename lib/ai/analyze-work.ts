import "server-only";
import { getRepo } from "@/lib/data";
import type { Profile, Version, Work } from "@/lib/data/types";
import type { AnalyzeResult } from "@/lib/schemas/analyze";
import { lookOf } from "./base-look";
import { analyzeGarment } from "./claude";
import { MODELS } from "./config";
import { demoAnalyze } from "./demo";
import { runAiJob } from "./run";

/** Walk up the parent chain to find the render params (style chip) and the original sketch. */
async function ancestry(version: Version) {
  const repo = getRepo();
  let v: Version | null = version;
  let style: string | undefined;
  let sketch: Version | null = null;
  for (let i = 0; v && i < 50; i++) {
    if (!style && typeof v.params?.style === "string") style = v.params.style;
    if (v.kind === "sketch") {
      sketch = v;
      break;
    }
    v = v.parent_id ? await repo.getVersion(v.parent_id) : null;
  }
  return { style, sketch };
}

/** F5 + F6: one analysis call; stores tags, tags_uz, advice (and fills title/description if still default). */
export async function analyzeWork(profile: Profile, work: Work, version: Version): Promise<{ result: AnalyzeResult; work: Work }> {
  const repo = getRepo();
  const { style, sketch } = await ancestry(version);
  const { value: result } = await runAiJob({ profile, work, task: "analyze", cost: 0 }, async (demo) => {
    if (demo) return { value: await demoAnalyze(lookOf(version), style), model: "demo" };
    const img = await repo.readFile(version.image_path);
    const sk = sketch && sketch.id !== version.id ? await repo.readFile(sketch.image_path) : null;
    if (!img) throw new Error("image missing");
    return { value: await analyzeGarment(img.bytes, sk?.bytes ?? null), model: MODELS.claude };
  });
  const patch: Partial<Work> = { tags: result.tags, tags_uz: result.tags_uz, advice: result.advice_uz, garment_type: result.tags.garment_type || work.garment_type };
  if (!work.title || work.title === "Nomsiz ish") patch.title = result.title_uz;
  if (!work.description) patch.description = result.description_uz;
  return { result, work: await repo.updateWork(work.id, patch) };
}
