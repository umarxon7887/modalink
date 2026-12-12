import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { requireMember, sendMessage } from "@/lib/chat";
import { getRepo } from "@/lib/data";
import { hydrateMessages as hydrate } from "@/lib/chat-hydrate";

type Ctx = RouteContext<"/api/conversations/[id]/messages">;

/** GET ?before=ISO (paging back) or ?after=ISO (polling new) — members only. */
export const GET = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireProfile();
  await requireMember(id, me.id);
  const url = new URL(req.url);
  const before = url.searchParams.get("before") ?? undefined;
  const after = url.searchParams.get("after") ?? undefined;
  const messages = await getRepo().listMessages(id, { before, after, limit: 50 });
  if (!before) await getRepo().markRead(id, me.id);
  return Response.json({ messages: await hydrate(messages) });
});

const Input = z
  .object({ body: z.string().trim().max(2000).optional(), work_ids: z.array(z.string().uuid()).max(4).optional() })
  .refine((v) => v.body || v.work_ids?.length, { message: "empty" });

/** POST — send text and/or attach own works; other members are notified (direct chats). */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireProfile();
  const c = await requireMember(id, me.id);
  const input = await parseJson(req, Input).catch((e) => {
    throw e instanceof ApiError ? e : new ApiError("validation", "Xabar bo'sh bo'lmasin.");
  });
  const msg = await sendMessage(c, me, { kind: input.work_ids?.length ? "work" : "text", body: input.body ?? null, work_ids: input.work_ids ?? null, payload: null });
  const [hydrated] = await hydrate([msg]);
  return Response.json({ message: hydrated }, { status: 201 });
});
