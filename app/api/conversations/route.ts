import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { conversationsFor, openDirect, sendMessage } from "@/lib/chat";
import { getRepo } from "@/lib/data";
import { Brief } from "@/lib/schemas/platform";

const Input = z.object({
  kind: z.literal("direct"),
  to_profile_id: z.string().uuid(),
  brief: Brief.extend({ type: z.string() }).partial().extend({ title_uz: z.string(), description_uz: z.string() }).optional(),
  text: z.string().trim().max(1000).optional(),
});

/** POST /api/conversations — open (or reuse) a 1:1 chat; an optional brief becomes the first message (spec §4.4). */
export const POST = handle(async (req: Request) => {
  const me = await requireProfile();
  const input = await parseJson(req, Input);
  const other = await getRepo().getProfile(input.to_profile_id);
  if (!other) throw new ApiError("not_found", "Foydalanuvchi topilmadi.");
  const { conversation, created } = await openDirect(me.id, other.id);
  if (input.brief) await sendMessage(conversation, me, { kind: "brief", body: input.text ?? null, work_ids: null, payload: { brief: input.brief } });
  else if (input.text) await sendMessage(conversation, me, { kind: "text", body: input.text, work_ids: null, payload: null });
  return Response.json({ conversation, created }, { status: created ? 201 : 200 });
});

/** GET /api/conversations — my chats with unread counts. */
export const GET = handle(async () => {
  const me = await requireProfile();
  return Response.json({ conversations: await conversationsFor(me.id) });
});
