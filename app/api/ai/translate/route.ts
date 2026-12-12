import { handle, parseJson, requireProfile } from "@/lib/api";
import { translateToEnglish } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoTranslate } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { TranslateInput } from "@/lib/schemas/api";

/** POST /api/ai/translate — {text_uz} → {text_en} (spec §7). */
export const POST = handle(async (req: Request) => {
  const profile = await requireProfile();
  const { text_uz } = await parseJson(req, TranslateInput);
  const { value } = await runAiJob({ profile, work: null, task: "translate", cost: 0 }, async (demo) =>
    demo ? { value: demoTranslate(text_uz), model: "demo" } : { value: await translateToEnglish(text_uz), model: MODELS.claude },
  );
  return Response.json({ text_en: value });
});
