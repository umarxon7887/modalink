/**
 * Contest rules (platform spec §4.5c). Pure functions, unit-tested.
 *   final = judge_weight × normalised judge average + (1 − judge_weight) × vote share
 *   normalised judge average = (avg − 1) / 9  (scores are 1..10)
 *   vote share = votes for the entry / all votes in the contest
 */
export const MAX_VOTES_PER_CONTEST = 3;

export interface Entry {
  id: string;
  designer_id: string;
  judge_scores: number[];
  votes: number;
}

export function finalScores(entries: Entry[], judgeWeight = 0.6): { id: string; judge_avg: number | null; final: number }[] {
  const totalVotes = entries.reduce((n, e) => n + e.votes, 0);
  return entries.map((e) => {
    const avg = e.judge_scores.length ? e.judge_scores.reduce((a, b) => a + b, 0) / e.judge_scores.length : null;
    const judge = avg == null ? 0 : (avg - 1) / 9;
    const share = totalVotes ? e.votes / totalVotes : 0;
    return { id: e.id, judge_avg: avg, final: Math.round((judgeWeight * judge + (1 - judgeWeight) * share) * 1000) / 1000 };
  });
}

export function winner(entries: Entry[], judgeWeight = 0.6): string | null {
  const scored = finalScores(entries, judgeWeight).sort((a, b) => b.final - a.final);
  return scored.length && scored[0].final > 0 ? scored[0].id : null;
}

/** Why a vote is not allowed, or null when it is. */
export function voteBlocker(args: { voterId: string; entryDesignerId: string; votesInContest: number; alreadyVotedThis: boolean }): "own" | "limit" | "duplicate" | null {
  if (args.entryDesignerId === args.voterId) return "own";
  if (args.alreadyVotedThis) return "duplicate";
  if (args.votesInContest >= MAX_VOTES_PER_CONTEST) return "limit";
  return null;
}
