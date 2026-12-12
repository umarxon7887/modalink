import { describe, expect, it } from "vitest";
import { finalScores, voteBlocker, winner } from "@/lib/contest";

describe("contest 60/40 formula (spec §4.5c)", () => {
  const entries = [
    { id: "a", designer_id: "A", judge_scores: [10, 10], votes: 0 },
    { id: "b", designer_id: "B", judge_scores: [5], votes: 10 },
    { id: "c", designer_id: "C", judge_scores: [], votes: 0 },
  ];
  it("normalises judges to 0..1 and votes to a share", () => {
    const s = Object.fromEntries(finalScores(entries).map((x) => [x.id, x.final]));
    expect(s.a).toBeCloseTo(0.6);
    expect(s.b).toBeCloseTo(0.6 * (4 / 9) + 0.4);
    expect(s.c).toBe(0);
  });
  it("picks the winner by the weighted score and respects a custom weight", () => {
    expect(winner(entries, 0.6)).toBe("b");
    expect(winner(entries, 1)).toBe("a");
    expect(winner([{ id: "x", designer_id: "X", judge_scores: [], votes: 0 }])).toBeNull();
  });
  it("vote rules: not own work, at most 3 per contest, no duplicates", () => {
    expect(voteBlocker({ voterId: "A", entryDesignerId: "A", votesInContest: 0, alreadyVotedThis: false })).toBe("own");
    expect(voteBlocker({ voterId: "A", entryDesignerId: "B", votesInContest: 3, alreadyVotedThis: false })).toBe("limit");
    expect(voteBlocker({ voterId: "A", entryDesignerId: "B", votesInContest: 1, alreadyVotedThis: true })).toBe("duplicate");
    expect(voteBlocker({ voterId: "A", entryDesignerId: "B", votesInContest: 2, alreadyVotedThis: false })).toBeNull();
  });
});
