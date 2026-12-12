import "server-only";
import { randomUUID } from "node:crypto";
import { ApiError } from "@/lib/api-error";
import { MODELS } from "@/lib/ai/config";
import { demoDelay } from "@/lib/ai/demo";
import { generateImage, uploadToFal } from "@/lib/ai/fal";
import { runAiJob, saveGeneratedVersion } from "@/lib/ai/run";
import { sendMessage } from "@/lib/chat";
import { getRepo } from "@/lib/data";
import type { Conversation, Message, Profile, Work } from "@/lib/data/types";
import type { Look } from "@/lib/demo-art/garment";
import { blendLooks } from "@/lib/mix-blend";
import { lookPng } from "@/lib/demo-art/render";
import { DEMO_LOOK } from "@/lib/demo-art/seed-data";

export interface MixPayload {
  image_path: string;
  work_ids: [string, string];
  titles: [string, string];
  look: Look | null;
  model: string;
  variant: number;
  requested_by: string;
}

export const MIX_PROMPT =
  "Blend these two fashion designs into one new garment. Keep the silhouette and cut of the first image; " +
  "take the fabric, colours, print and details of the second. Studio product photo of the full garment on a plain light background, no text.";

async function coverOf(work: Work) {
  const repo = getRepo();
  const vid = work.cover_version_id ?? work.current_version_id;
  const v = vid ? await repo.getVersion(vid) : null;
  if (!v) throw new ApiError("validation", `"${work.title}" ishida rasm yo'q.`);
  const file = await repo.readFile(v.image_path);
  if (!file) throw new ApiError("not_found", "Rasm topilmadi.");
  return { look: (v.params?.look as Look | undefined) ?? null, png: file.bytes };
}

/** Spec §4.5b AI Mixer: two published works → one blended image, posted in the room as an AI message. */
export async function mixWorks(viewer: Profile, room: Conversation, workIds: [string, string], variant = 0): Promise<{ message: Message; warning_uz?: string }> {
  if (workIds[0] === workIds[1]) throw new ApiError("validation", "Ikki xil ish tanlang.");
  const repo = getRepo();
  const works = await Promise.all(workIds.map((id) => repo.getWork(id)));
  if (works.some((w) => !w || w.status !== "published")) throw new ApiError("validation", "Faqat nashr qilingan ishlarni aralashtirish mumkin.");
  const [a, b] = works as [Work, Work];
  const [ca, cb] = await Promise.all([coverOf(a), coverOf(b)]);
  const { value, warning_uz } = await runAiJob<{ png: Buffer; look: Look | null; model: string }>({ profile: viewer, work: null, task: "mixer", cost: 1 }, async (demo) => {
    if (demo) {
      await demoDelay();
      const look = blendLooks(ca.look ?? DEMO_LOOK, cb.look ?? { ...DEMO_LOOK, colors: ["#1F4E9C"], pattern: "adras" }, variant);
      return { value: { png: await lookPng(look), look, model: "demo" }, model: "demo" };
    }
    const [ua, ub] = variant % 2 === 0 ? [ca.png, cb.png] : [cb.png, ca.png];
    const urls = await Promise.all([uploadToFal(ua), uploadToFal(ub)]);
    const { png, model } = await generateImage(MODELS.render, MIX_PROMPT, urls);
    return { value: { png, look: null, model }, model };
  });
  // Both sources are published, so the blend lives on the public path (like poll images, decisions #32).
  const image_path = `public/mixes/${room.id}/${randomUUID()}.png`;
  await repo.putFile(image_path, value.png, "image/png");
  const payload: MixPayload = { image_path, work_ids: [a.id, b.id], titles: [a.title, b.title], look: value.look, model: value.model, variant, requested_by: viewer.id };
  const message = await sendMessage(room, null, {
    kind: "ai",
    body: `AI Mixer: «${a.title}» siluetiga «${b.title}» rangi va matosi${variant % 2 ? " (rollar almashtirilgan)" : ""}.`,
    work_ids: null,
    payload: { mix: payload },
  });
  return { message, warning_uz };
}

export async function loadMix(messageId: string, viewer: Profile) {
  const repo = getRepo();
  const msg = await repo.getMessage(messageId);
  const mix = msg?.payload?.mix as MixPayload | undefined;
  if (!msg || msg.kind !== "ai" || !mix) throw new ApiError("not_found", "Mixer natijasi topilmadi.");
  const members = await repo.listConversationMembers(msg.conversation_id);
  if (!members.some((m) => m.user_id === viewer.id)) throw new ApiError("forbidden", "Avval xonaga qo'shiling.");
  const room = await repo.getConversation(msg.conversation_id);
  if (!room) throw new ApiError("not_found", "Xona topilmadi.");
  return { msg, mix, room };
}

/** "Studio'da ochish": the blend becomes the first render of a new work owned by the viewer. */
export async function openMixInStudio(viewer: Profile, messageId: string): Promise<Work> {
  if (viewer.role !== "designer") throw new ApiError("forbidden_role", "Studio faqat dizaynerlar uchun.");
  const { mix } = await loadMix(messageId, viewer);
  const repo = getRepo();
  const file = await repo.readFile(mix.image_path);
  if (!file) throw new ApiError("not_found", "Rasm topilmadi.");
  const work = await repo.createWork(viewer.id, `Mix: ${mix.titles[0]} × ${mix.titles[1]}`.slice(0, 80));
  const v = await saveGeneratedVersion({
    profile: viewer, work, png: file.bytes, kind: "render", parentId: null, promptUz: "AI Mixer", promptEn: MIX_PROMPT,
    params: mix.look ? { look: mix.look, garment_type: mix.look.garment } : null, model: mix.model,
  });
  return repo.updateWork(work.id, { current_version_id: v.id, cover_version_id: v.id, ...(mix.look ? { garment_type: mix.look.garment } : {}) });
}
