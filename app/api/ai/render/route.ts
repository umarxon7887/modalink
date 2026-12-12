import { handle, parseJson, requireOwnedWork } from "@/lib/api";
import { translateToEnglish } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoRender, demoTranslate } from "@/lib/ai/demo";
import { generateImage, uploadToFal } from "@/lib/ai/fal";
import { renderPrompt } from "@/lib/ai/prompts";
import { loadOwnVersion, runAiJob, saveGeneratedVersion } from "@/lib/ai/run";
import { getRepo } from "@/lib/data";
import { toVersionDTOs } from "@/lib/data/dto";
import { GARMENT_LABELS } from "@/lib/demo-art/garment";
import { RenderInput } from "@/lib/schemas/api";
import { STYLE_CHIPS } from "@/lib/tags-dict";

export const maxDuration = 300;

/** POST /api/ai/render — F1 sketch → photorealistic render (spec §3.3, §4). Returns version(kind=render). */
export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, RenderInput);
  const { profile, work } = await requireOwnedWork(input.work_id);
  const { version: sketch, png: sketchPng } = await loadOwnVersion(work, input.sketch_version_id);
  const styleEn = STYLE_CHIPS.find((s) => s.uz === input.style)?.en ?? input.style;
  const garmentEn = GARMENT_LABELS[input.garment_type].en;

  const { value: version, warning_uz } = await runAiJob({ profile, work, task: "render", cost: 1 }, async (demo) => {
    if (demo) {
      const { png, look } = await demoRender(input.garment_type, input.description_uz);
      const promptEn = renderPrompt({ garment: garmentEn, description: demoTranslate(input.description_uz), style: styleEn });
      const v = await saveGeneratedVersion({
        profile, work, png, kind: "render", parentId: sketch.id, promptUz: input.description_uz || null, promptEn,
        params: { look, style: input.style, garment_type: input.garment_type }, model: "demo",
      });
      return { value: v, model: "demo" };
    }
    const descriptionEn = await translateToEnglish(input.description_uz);
    const promptEn = renderPrompt({ garment: garmentEn, description: descriptionEn, style: styleEn });
    const sketchUrl = await uploadToFal(sketchPng);
    const { png, model } = await generateImage(MODELS.render, promptEn, [sketchUrl]);
    const v = await saveGeneratedVersion({
      profile, work, png, kind: "render", parentId: sketch.id, promptUz: input.description_uz || null, promptEn,
      params: { style: input.style, garment_type: input.garment_type }, model,
    });
    return { value: v, model };
  });

  await getRepo().updateWork(work.id, {
    current_version_id: version.id,
    garment_type: input.garment_type,
    cover_version_id: version.id,
  });
  const [dto] = await toVersionDTOs([version]);
  return Response.json({ version: dto, warning_uz }, { status: 201 });
});
