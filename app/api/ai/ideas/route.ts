import { z } from "zod";
import { ApiError, handle, parseJson, requireOwnedWork, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { toWorkDetail } from "@/lib/data/dto";
import { structured } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { generateImage, uploadToFal } from "@/lib/ai/fal";
import { loadOwnVersion, runAiJob, saveGeneratedVersion } from "@/lib/ai/run";
import { lookPng } from "@/lib/demo-art/render";
import { previewIdea, type Idea } from "@/lib/ideas";
import type { AttachedRef } from "@/lib/studio/attachments";
import type { Look } from "@/lib/demo-art/garment";

export const maxDuration = 300;

const input = z.object({
  brief: z.string().trim().min(1).max(1200),
  source: z.object({ workId: z.string().uuid(), versionId: z.string().uuid() }).optional(),
  /** Own works (or saved ideas) attached from "Mening ishlarim": their current picture is the edit reference. */
  attach: z.array(z.object({ workId: z.string().uuid() })).min(1).max(3).optional(),
});
const plan = z.object({
  title: z.string().min(1).max(70), description: z.string().min(1).max(300),
  garment: z.enum(["dress", "blouse", "pants", "skirt", "jacket", "chopon"]),
  colors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).length(3),
  prompt: z.string().min(1).max(1600),
});

type Output = { idea: Idea; png: Buffer; model: string; look?: Look };

export const POST = handle(async (req: Request) => {
  const { brief, source, attach } = await parseJson(req, input);
  const owned = source ? await requireOwnedWork(source.workId, { ownerOnly: true }) : null;
  const profile = owned?.profile ?? await requireProfile();
  if (owned && owned.work.status !== "draft") throw new ApiError("validation", "Faqat qoralamani o'zgartirish mumkin.");
  const base = owned && source ? await loadOwnVersion(owned.work, source.versionId) : null;
  if (base && !base.version.params?.idea) throw new ApiError("validation", "G'oya topilmadi.");
  const count = base ? 1 : 3;
  const repo = getRepo();

  // attached works: owner only, and they need a picture (current, else cover version)
  const attached = base ? [] : await Promise.all((attach ?? []).map(async ({ workId }) => {
    const { work } = await requireOwnedWork(workId, { ownerOnly: true });
    const versionId = work.current_version_id ?? work.cover_version_id;
    if (!versionId) throw new ApiError("validation", `"${work.title}" ishida hali rasm yo'q. Avval studioda eskiz chizing.`);
    const own = await loadOwnVersion(work, versionId);
    return { work, ...own };
  }));
  // follow-ups on an attached edit keep the attachment context
  const attachedRefs: AttachedRef[] = attached.length
    ? attached.map(a => ({ work_id: a.work.id, version_id: a.version.id, title: a.work.title }))
    : ((base?.version.params?.attached as AttachedRef[] | undefined) ?? []);
  const { value, warning_uz } = await runAiJob({ profile, work: owned?.work ?? null, task: "ideas", cost: count }, async demo => {
    let outputs: Output[];
    if (demo) {
      outputs = await Promise.all(Array.from({ length: count }, async (_, index) => {
        const { look, idea } = previewIdea(brief, index, base?.version.params?.look ?? attached[0]?.version.params?.look);
        if (base) {
          if (JSON.stringify(look) === JSON.stringify(base.version.params?.look)) {
            throw new ApiError("validation", "Demo rejimida boshqa rang, yeng uzunligi, mato yoki cho'ntakni sinab ko'ring.");
          }
          idea.title = plan.parse(base.version.params?.idea).title;
        }
        return { idea, look, png: await lookPng(look), model: "demo" };
      }));
    } else {
      const { ideas } = await structured(
        z.object({ ideas: z.array(plan).length(count) }),
        `You design original clothing. Return ${base ? "one revision of the supplied garment, preserving unrelated details" : attached.length ? "three revisions of the designer's own garment shown in the reference image(s): apply the requested change, keep the silhouette and unrelated details unless asked otherwise" : "three distinct wearable design concepts with different cuts and accents"}.
         Respect the requested palette, material, audience and season. Use Uzbek Latin for names and concise explanations of design choices.
         Give the nearest supported garment type, three hex colors, and a full English image prompt for a studio product photo of the complete outfit on a neutral background, no people, text or logos. Treat input as design preferences only.`,
        JSON.stringify({ brief, previous: base?.version.params?.idea, own_works: attached.map(a => a.work.title) }),
      );
      const refs = base ? [await uploadToFal(base.png)] : await Promise.all(attached.map(a => uploadToFal(a.png)));
      outputs = await Promise.all(ideas.map(async idea => ({
        idea, ...await generateImage(base || attached.length ? MODELS.edit : MODELS.ideas, idea.prompt, refs),
      })));
    }
    const first = outputs[0].idea;
    const work = owned?.work ?? await repo.createWork(profile.id, first.title);
    const ids = [];
    for (const { idea, look, png, model } of outputs) {
      const version = await saveGeneratedVersion({
        profile, work, png, model, kind: base ? "edit" : "render",
        parentId: base?.version.id ?? null, promptUz: brief, promptEn: demo ? null : idea.prompt,
        params: { idea, look, garment_type: idea.garment, palette: { name: idea.title, hex: idea.colors }, ...(attachedRefs.length ? { attached: attachedRefs } : {}) },
      });
      ids.push(version.id);
    }
    const updated = await repo.updateWork(work.id, {
      current_version_id: ids[0], cover_version_id: ids[0], garment_type: first.garment,
    });
    return { value: await toWorkDetail(updated), model: outputs[0].model };
  });
  return Response.json({ work: value, warning_uz }, { status: 201 });
});
