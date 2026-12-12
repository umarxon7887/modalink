import { ApiError, handle, parseJson, requireOwnedWork } from "@/lib/api";
import { lookOf } from "@/lib/ai/base-look";
import { MODELS } from "@/lib/ai/config";
import { demoDelay, demoVariant } from "@/lib/ai/demo";
import { generateImage, uploadToFal } from "@/lib/ai/fal";
import { variantPrompt } from "@/lib/ai/prompts";
import { loadOwnVersion, runAiJob, saveGeneratedVersion } from "@/lib/ai/run";
import { toVersionDTOs } from "@/lib/data/dto";
import type { Version } from "@/lib/data/types";
import { VariantsInput } from "@/lib/schemas/api";

export const maxDuration = 300;

/** POST /api/ai/variants — F2: 4 recolours of the current render, in parallel. Returns version[] (kind=variant). */
export const POST = handle(async (req: Request) => {
  const input = await parseJson(req, VariantsInput);
  const { profile, work } = await requireOwnedWork(input.work_id);
  const { version: base, png: basePng } = await loadOwnVersion(work, input.base_version_id);
  if (base.kind === "sketch") throw new ApiError("validation", "Avval render qiling — variantlar renderdan yaratiladi.");

  const { value: versions, warning_uz } = await runAiJob({ profile, work, task: "variants", cost: 4 }, async (demo) => {
    if (demo) {
      await demoDelay();
      const out: Version[] = [];
      for (const pal of input.palettes) {
        const { png, look } = await demoVariant(lookOf(base), pal.hex);
        out.push(
          await saveGeneratedVersion({ profile, work, png, kind: "variant", parentId: base.id, promptUz: null, promptEn: variantPrompt(pal), params: { palette: pal, look }, model: "demo" }),
        );
      }
      return { value: out, model: "demo" };
    }
    const baseUrl = await uploadToFal(basePng);
    const settled = await Promise.allSettled(input.palettes.map((pal) => generateImage(MODELS.variants, variantPrompt(pal), [baseUrl])));
    const ok = settled.flatMap((r, i) => (r.status === "fulfilled" ? [{ ...r.value, pal: input.palettes[i] }] : []));
    if (!ok.length) {
      const first = settled.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      throw first?.reason ?? new ApiError("ai_failed", "Variantlar chiqmadi, qaytadan urinib ko'ring.");
    }
    const out: Version[] = [];
    for (const r of ok) {
      out.push(
        await saveGeneratedVersion({ profile, work, png: r.png, kind: "variant", parentId: base.id, promptUz: null, promptEn: variantPrompt(r.pal), params: { palette: r.pal }, model: r.model }),
      );
    }
    return { value: out, model: ok[0].model };
  });

  return Response.json({ versions: await toVersionDTOs(versions), warning_uz }, { status: 201 });
});
