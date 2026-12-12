import { handle, parseJson, requireRole } from "@/lib/api";
import { structureBrief } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoStructureBrief } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { dataUrlToBuffer, normaliseUpload } from "@/lib/images";
import { BriefInput } from "@/lib/schemas/platform";

export const maxDuration = 120;

/** POST /api/ai/brief — "Brief yaratish": free text → structured brief, tags, clarifying questions (spec §4.7). */
export const POST = handle(async (req: Request) => {
  const profile = await requireRole("business");
  const input = await parseJson(req, BriefInput);
  const image = input.image ? await normaliseUpload(dataUrlToBuffer(input.image), { max: 1024 }) : null;
  const { value } = await runAiJob({ profile, work: null, task: "brief", cost: 1 }, async (demo) =>
    demo
      ? { value: await demoStructureBrief(input.text, input.type), model: "demo" }
      : { value: await structureBrief({ text: input.text, type: input.type, image }), model: MODELS.claude },
  );
  // the business picked the type explicitly; keep it
  return Response.json({ ...value, brief: { ...value.brief, type: input.type } });
});
