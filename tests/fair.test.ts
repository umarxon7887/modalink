import { describe, expect, it } from "vitest";
import { bookBlocker, makeSlots, planBookings, type Slot } from "@/lib/fair";

const t = makeSlots("2027-03-20T05:00:00.000Z", 3);
const slots: Slot[] = [
  { id: "a1", org_id: "A", starts_at: t[0], booked_by: null },
  { id: "a2", org_id: "A", starts_at: t[1], booked_by: null },
  { id: "b1", org_id: "B", starts_at: t[0], booked_by: null },
  { id: "b2", org_id: "B", starts_at: t[1], booked_by: "other" },
  { id: "c1", org_id: "C", starts_at: t[0], booked_by: null },
  { id: "c3", org_id: "C", starts_at: t[2], booked_by: null },
];

describe("fair slot rules (spec §4.9)", () => {
  it("makes 10-minute slots", () => {
    expect(new Date(t[1]).getTime() - new Date(t[0]).getTime()).toBe(600_000);
  });
  it("blocks taken slots, time conflicts and a second slot with the same business", () => {
    const mine = slots.map((s) => (s.id === "a1" ? { ...s, booked_by: "me" } : s));
    expect(bookBlocker(mine.find((s) => s.id === "b2")!, "me", mine)).toBe("taken");
    expect(bookBlocker(mine.find((s) => s.id === "b1")!, "me", mine)).toBe("time_conflict");
    expect(bookBlocker(mine.find((s) => s.id === "a2")!, "me", mine)).toBe("same_business");
    expect(bookBlocker(mine.find((s) => s.id === "c3")!, "me", mine)).toBeNull();
  });
  it("plans one non-conflicting slot per business", () => {
    const plan = planBookings(["A", "B", "C"], "me", slots);
    expect(plan.map((s) => s.id)).toEqual(["a2", "b1", "c3"]);
    const times = plan.map((s) => s.starts_at);
    expect(new Set(times).size).toBe(times.length);
    expect(new Set(plan.map((s) => s.org_id)).size).toBe(plan.length);
    expect(plan.length).toBe(3);
  });
});
