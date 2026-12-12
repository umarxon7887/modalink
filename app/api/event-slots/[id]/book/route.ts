import { ApiError, handle, requireRole } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { BLOCKER_UZ, bookBlocker } from "@/lib/fair";
import { notifyMany } from "@/lib/notify";
import { formatDate } from "@/lib/utils";

type Ctx = RouteContext<"/api/event-slots/[id]/book">;

const hhmm = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

/** POST — book a 10-minute meeting; server enforces one slot per time and one per business (spec §4.9). */
export const POST = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireRole("designer");
  const repo = getRepo();
  const slot = await repo.getSlot(id);
  if (!slot) throw new ApiError("not_found", "Vaqt topilmadi.");
  const all = await repo.listSlots(slot.event_id);
  const blocker = bookBlocker(slot, me.id, all);
  if (blocker) throw new ApiError(blocker === "taken" ? "already_exists" : "conflict", BLOCKER_UZ[blocker]);
  const booked = await repo.bookSlot(id, me.id);
  if (!booked) throw new ApiError("already_exists", BLOCKER_UZ.taken);
  // re-check after the write (a parallel request may have booked the same business/time)
  const after = await repo.listSlots(slot.event_id);
  if (bookBlocker(booked, me.id, after)) {
    await repo.unbookSlot(id, me.id);
    throw new ApiError("conflict", BLOCKER_UZ.time_conflict);
  }
  await repo.addParticipant({ event_id: slot.event_id, profile_id: me.id, org_id: null, role: "designer" });
  const org = await repo.getOrg(slot.org_id);
  const members = await repo.listOrgMembers(slot.org_id);
  const when = `${formatDate(slot.starts_at)} ${hhmm(slot.starts_at)}`;
  await notifyMany([
    { user_id: me.id, kind: "meeting", title_uz: `Uchrashuv band qilindi: ${org?.name ?? ""}`, body_uz: when, href: "/yarmarka" },
    ...members.map((m) => ({ user_id: m.user_id, kind: "meeting" as const, title_uz: `${me.full_name} yarmarkada uchrashuv band qildi`, body_uz: when, href: "/yarmarka" })),
  ]);
  return Response.json({ slot: booked });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireRole("designer");
  await getRepo().unbookSlot(id, me.id);
  return Response.json({ ok: true });
});
