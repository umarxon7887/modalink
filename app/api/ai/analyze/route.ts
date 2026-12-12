import { handle, parseJson, requireOwnedWork } from "@/lib/api";
import { analyzeWork } from "@/lib/ai/analyze-work";
import { loadOwnVersion } from "@/lib/ai/run";
import { AnalyzeInput } from "@/lib/schemas/api";

export const maxDuration = 120;

/** POST /api/ai/analyze — F5 advisor + F6 tags (Claude vision, zod-validated); saved on `works`. */
export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, AnalyzeInput);
  const { profile, work } = await requireOwnedWork(input.work_id);
  const { version } = await loadOwnVersion(work, input.version_id);
  const { result, work: updated } = await analyzeWork(profile, work, version);
  return Response.json({ ...result, work: { title: updated.title, description: updated.description, tags: updated.tags, tags_uz: updated.tags_uz, advice: updated.advice } });
});
