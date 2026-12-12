import { handle, parseJson, requireRole } from "@/lib/api";
import { refineBrief } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoRefineBrief } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { RefineInput } from "@/lib/schemas/platform";

/** POST /api/ai/brief/refine — answer to a clarifying question updates the brief (spec §4.7). */
export const POST = handle(async (req: Request) => {
  const profile = await requireRole("business");
  const input = await parseJson(req, RefineInput);
  const { value } = await runAiJob({ profile, work: null, task: "brief_refine", cost: 1 }, async (demo) =>
    demo
      ? { value: await demoRefineBrief(input.brief, input.question_id, input.answer), model: "demo" }
      : { value: await refineBrief({ brief: input.brief, question: input.question_uz, answer: input.answer }), model: MODELS.claude },
  );
  return Response.json({ brief: { ...value.brief, type: input.brief.type } });
});
