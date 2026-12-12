import { ApiError, handle, requireRole } from "@/lib/api";
import { MAX_VOTES_PER_CONTEST, voteBlocker } from "@/lib/contest";
import { getRepo } from "@/lib/data";

type Ctx = RouteContext<"/api/applications/[id]/vote">;

async function load(id: string) {
  const repo = getRepo();
  const app = await repo.getApplication(id);
  if (!app) throw new ApiError("not_found", "Ish topilmadi.");
  const offer = await repo.getOffer(app.offer_id);
  if (!offer || offer.type !== "contest") throw new ApiError("not_found", "Tanlov topilmadi.");
  if (offer.status !== "open") throw new ApiError("closed", "Ovoz berish yopilgan.");
  return { app, offer };
}

/** POST — public vote: ≤3 per contest, never for your own entry (spec §4.5c). */
export const POST = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireRole("designer");
  const { app, offer } = await load(id);
  const mine = await getRepo().listVotes({ offerId: offer.id, voterId: me.id });
  const blocker = voteBlocker({ voterId: me.id, entryDesignerId: app.designer_id, votesInContest: mine.length, alreadyVotedThis: mine.some((v) => v.application_id === id) });
  if (blocker === "own") throw new ApiError("forbidden", "O'z ishingizga ovoz bera olmaysiz.");
  if (blocker === "limit") throw new ApiError("vote_limit", `Bir tanlovda ${MAX_VOTES_PER_CONTEST} tagacha ovoz berish mumkin.`);
  if (!blocker) await getRepo().addVote({ offer_id: offer.id, application_id: id, voter_id: me.id });
  const updated = await getRepo().getApplication(id);
  return Response.json({ vote_count: updated?.vote_count ?? 0, voted: true, left: MAX_VOTES_PER_CONTEST - mine.length - (blocker ? 0 : 1) });
});

export const DELETE = handle(async (_req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  const me = await requireRole("designer");
  await load(id);
  await getRepo().removeVote(id, me.id);
  const updated = await getRepo().getApplication(id);
  return Response.json({ vote_count: updated?.vote_count ?? 0, voted: false });
});
