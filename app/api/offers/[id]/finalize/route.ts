import { ApiError, handle, requireMyOrg } from "@/lib/api";
import { isDemoMode } from "@/lib/ai/config";
import { finalScores, winner } from "@/lib/contest";
import { getRepo } from "@/lib/data";
import { notifyMany } from "@/lib/notify";
import { loadOrgOffer } from "@/lib/offers";

/** POST — "Natijani e'lon qilish": final = w·judges + (1−w)·votes; winner badge + notifications (spec §4.5c). */
export const POST = handle(async (_req: Request, ctx: RouteContext<"/api/offers/[id]/finalize">) => {
  const { id } = await ctx.params;
  const { org } = await requireMyOrg();
  const offer = await loadOrgOffer(id, org.id);
  if (offer.type !== "contest") throw new ApiError("validation", "Bu tanlov emas.");
  if (offer.status === "judged") throw new ApiError("closed", "Natija allaqachon e'lon qilingan.");
  // decisions #31: before the deadline only in DEMO_MODE (live demo cannot wait for the deadline)
  if (offer.submissions_close_at && offer.submissions_close_at > new Date().toISOString() && !isDemoMode()) {
    throw new ApiError("validation", "Natijani topshirish muddati tugagach e'lon qilish mumkin.");
  }
  const repo = getRepo();
  const apps = await repo.listApplications({ offerId: id });
  if (!apps.length) throw new ApiError("validation", "Hali topshirilgan ish yo'q.");
  const scores = await repo.listJudgeScores(apps.map((a) => a.id));
  const entries = apps.map((a) => ({ id: a.id, designer_id: a.designer_id, votes: a.vote_count, judge_scores: scores.filter((s) => s.application_id === a.id).map((s) => s.score) }));
  const finals = finalScores(entries, offer.judge_weight);
  for (const f of finals) await repo.updateApplication(f.id, { final_score: f.final, judge_score: f.judge_avg });
  const winId = winner(entries, offer.judge_weight);
  const win = apps.find((a) => a.id === winId) ?? null;
  if (win) {
    const p = await repo.getProfile(win.designer_id);
    if (p) await repo.updateProfile(p.id, { badges: [...new Set([...(p.badges ?? []), "contest_winner"])] });
    await repo.updateApplication(win.id, { stage: "selected" });
  }
  await repo.updateOffer(id, { status: "judged" });
  await notifyMany(
    apps.map((a) => ({
      user_id: a.designer_id,
      kind: "contest_result" as const,
      title_uz: a.id === winId ? `Tabriklaymiz! Siz "${offer.title_uz}" tanlovi g'olibisiz` : `"${offer.title_uz}" tanlovi natijalari e'lon qilindi`,
      body_uz: `${org.name} natijani e'lon qildi.`,
      href: `/hamjamiyat/tanlovlar/${id}`,
    })),
  );
  return Response.json({ winner_application_id: winId, finals });
});
