import { handle, parseJson, requireOwnedWork } from "@/lib/api";
import { lookOf } from "@/lib/ai/base-look";
import { translateToEnglish } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoEdit, demoTranslate } from "@/lib/ai/demo";
import { generateImage, uploadToFal } from "@/lib/ai/fal";
import { editPrompt } from "@/lib/ai/prompts";
import { loadOwnVersion, runAiJob, saveGeneratedVersion } from "@/lib/ai/run";
import { getRepo } from "@/lib/data";
import { toVersionDTOs } from "@/lib/data/dto";
import { dataUrlToBuffer, purpleMarked } from "@/lib/images";
import { EditInput } from "@/lib/schemas/api";

export const maxDuration = 300;

/** POST /api/ai/edit — F3 brush edit. Server paints the mask onto the render in purple and sends both images. */
export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, EditInput);
  const { profile, work } = await requireOwnedWork(input.work_id);
  const { version: base, png: basePng } = await loadOwnVersion(work, input.base_version_id);
  const { marked, mask } = await purpleMarked(basePng, dataUrlToBuffer(input.mask_png));

  const { value: version, warning_uz } = await runAiJob({ profile, work, task: "edit", cost: 1 }, async (demo) => {
    if (demo) {
      const { png, look } = await demoEdit(lookOf(base), input.instruction_uz);
      const v = await saveGeneratedVersion({
        profile, work, png, kind: "edit", parentId: base.id, promptUz: input.instruction_uz, promptEn: editPrompt(demoTranslate(input.instruction_uz)),
        params: { look }, model: "demo", maskPng: mask,
      });
      return { value: v, model: "demo" };
    }
    const instructionEn = await translateToEnglish(input.instruction_uz);
    const promptEn = editPrompt(instructionEn);
    const [baseUrl, markedUrl] = await Promise.all([uploadToFal(basePng), uploadToFal(marked)]);
    const { png, model } = await generateImage(MODELS.edit, promptEn, [baseUrl, markedUrl]);
    const v = await saveGeneratedVersion({ profile, work, png, kind: "edit", parentId: base.id, promptUz: input.instruction_uz, promptEn, params: {}, model, maskPng: mask });
    return { value: v, model };
  });

  await getRepo().updateWork(work.id, { current_version_id: version.id });
  const [dto] = await toVersionDTOs([version]);
  return Response.json({ version: dto, warning_uz }, { status: 201 });
});
