/**
 * Works (or saved ideas) attached to the AI idea prompt on /studio/goya ("Mening ishlarim" → prompt box).
 * Pure helpers so the rules are unit-tested: at most 3, only works that already have a picture.
 */
export type Attachment = { id: string; title: string; image_url: string | null; kind: "work" | "idea" };

export const MAX_ATTACHMENTS = 3;
export const NO_IMAGE_HINT = "Avval studioda eskiz chizing";

export function toggleAttachment(list: Attachment[], item: Attachment): { list: Attachment[]; error?: string } {
  if (list.some((a) => a.id === item.id)) return { list: list.filter((a) => a.id !== item.id) };
  if (!item.image_url) return { list, error: NO_IMAGE_HINT };
  if (list.length >= MAX_ATTACHMENTS) return { list, error: `Ko'pi bilan ${MAX_ATTACHMENTS} ta ish biriktirish mumkin.` };
  return { list: [...list, item] };
}

/** Prompt copy changes once something is attached. */
export function promptCopy(attached: number) {
  return attached
    ? {
        placeholder: "Bu ishga qanday o'zgartirish kiritamiz? Masalan: yenglarini uzun qil, adras matodan qil",
        hint: "Natija ishingizga yangi versiya sifatida saqlanadi",
      }
    : { placeholder: "Masalan: adras matosidan bahorgi uzun ko‘ylak, keng yenglar va belbog‘…", hint: "Uchala variant qoralamaga birga saqlanadi" };
}

/** Stored on each generated version (params.attached) so follow-ups keep the context and "Ishga saqlash" knows the target. */
export type AttachedRef = { work_id: string; version_id: string; title: string };
