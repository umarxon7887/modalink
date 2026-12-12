import { ApiError, handle, parseJson, requireRole } from "@/lib/api";
import { orgAutofill } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoOrgAutofill } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { OrgAutofillInput } from "@/lib/schemas/platform";
import { fetchSiteText } from "@/lib/safe-fetch";

/** POST /api/ai/org-autofill — "AI bilan to'ldirish" for the organization page (spec §4.6). */
export const POST = handle(async (req: Request) => {
  const profile = await requireRole("business");
  const input = await parseJson(req, OrgAutofillInput);
  const { value } = await runAiJob({ profile, work: null, task: "org_autofill", cost: 1 }, async (demo) => {
    if (demo) return { value: await demoOrgAutofill(input), model: "demo" };
    let siteText: string | undefined;
    if (input.website) {
      try {
        siteText = await fetchSiteText(input.website);
      } catch {
        if (!input.text) throw new ApiError("validation", "Saytni o'qib bo'lmadi. Qisqa tavsif yozing.");
      }
    }
    return { value: await orgAutofill({ siteText, text: input.text }), model: MODELS.claude };
  });
  return Response.json(value);
});
