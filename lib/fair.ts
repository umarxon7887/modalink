/** Fair booking rules (platform spec §4.9). Pure, unit-tested. */
export interface Slot {
  id: string;
  org_id: string;
  starts_at: string;
  booked_by: string | null;
}

export type BookBlocker = "taken" | "time_conflict" | "same_business" | null;

/** One designer: one slot at a time, and at most one slot per business. */
export function bookBlocker(slot: Slot, designerId: string, allSlots: Slot[]): BookBlocker {
  if (slot.booked_by && slot.booked_by !== designerId) return "taken";
  const mine = allSlots.filter((s) => s.booked_by === designerId && s.id !== slot.id);
  if (mine.some((s) => s.starts_at === slot.starts_at)) return "time_conflict";
  if (mine.some((s) => s.org_id === slot.org_id)) return "same_business";
  return null;
}

export const BLOCKER_UZ: Record<Exclude<BookBlocker, null>, string> = {
  taken: "Bu vaqt band.",
  time_conflict: "Shu vaqtda sizda boshqa uchrashuv bor.",
  same_business: "Bu biznes bilan uchrashuvingiz allaqachon bor.",
};

/** 12 consecutive 10-minute slots from `start` (ISO). */
export function makeSlots(start: string, count = 12, minutes = 10): string[] {
  const t = new Date(start).getTime();
  return Array.from({ length: count }, (_, i) => new Date(t + i * minutes * 60_000).toISOString());
}

/**
 * One slot per business with no time conflicts, maximising how many businesses get a meeting
 * (small backtracking search: ≤ 3 businesses × 12 slots). Earliest times are preferred.
 */
export function planBookings(orgIds: string[], designerId: string, allSlots: Slot[]): Slot[] {
  const mineTimes = new Set(allSlots.filter((s) => s.booked_by === designerId).map((s) => s.starts_at));
  const mineOrgs = new Set(allSlots.filter((s) => s.booked_by === designerId).map((s) => s.org_id));
  const options = orgIds.map((org) =>
    mineOrgs.has(org)
      ? []
      : allSlots.filter((s) => s.org_id === org && !s.booked_by && !mineTimes.has(s.starts_at)).sort((a, b) => a.starts_at.localeCompare(b.starts_at)),
  );
  let best: Slot[] = [];
  const go = (i: number, used: Set<string>, acc: Slot[]) => {
    if (acc.length + (options.length - i) <= best.length) return;
    if (i === options.length) {
      if (acc.length > best.length) best = [...acc];
      return;
    }
    for (const s of options[i]) {
      if (used.has(s.starts_at)) continue;
      used.add(s.starts_at);
      acc.push(s);
      go(i + 1, used, acc);
      acc.pop();
      used.delete(s.starts_at);
      if (best.length === options.length) return;
    }
    go(i + 1, used, acc); // skip this business
  };
  go(0, new Set(), []);
  return best.map((s) => ({ ...s, booked_by: designerId }));
}
