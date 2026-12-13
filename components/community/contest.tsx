"use client";
import { apiFetch } from "@/lib/api-client";
import { motion } from "framer-motion";
import { Heart, Trophy } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** Spec §8 InfoPill: equal-width hero fact card. */
export function InfoPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-[14px] bg-white/10 p-3 backdrop-blur">
      <p className="truncate text-footnote text-white/85">{label}</p>
      <p className="truncate text-headline text-white" title={value}>
        {value}
      </p>
    </div>
  );
}

/** Spec §8 VoteButton: ≤3 per contest, not own; the count animates 0.97 → 1. */
export function VoteButton({ applicationId, initialCount, initialVoted, disabledReason }: { applicationId: string; initialCount: number; initialVoted: boolean; disabledReason?: string | null }) {
  const router = useAppRouter();
  const [count, setCount] = useState(initialCount);
  const [voted, setVoted] = useState(initialVoted);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await apiFetch(`/api/applications/${applicationId}/vote`, { method: voted ? "DELETE" : "POST" });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast.error(d.error?.message_uz ?? "Ovoz berilmadi");
    setCount(d.vote_count);
    setVoted(d.voted);
    router.refresh();
  }
  return (
    <div className="flex items-center gap-2">
      <Button size="md" variant={voted ? "secondary" : "primary"} onClick={toggle} loading={busy} disabled={!!disabledReason} title={disabledReason ?? undefined} aria-pressed={voted} className="flex-1">
        <Heart className={voted ? "size-4 fill-terracotta text-terracotta" : "size-4"} strokeWidth={1.8} aria-hidden />
        {voted ? "Ovozni qaytarish" : "Ovoz berish"}
      </Button>
      <motion.span key={count} initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="min-w-[52px] text-right text-[13px] font-bold" aria-live="polite" data-testid="vote-count">
        {count} ovoz
      </motion.span>
    </div>
  );
}

/** Org member judging: 1–10. */
export function JudgeSelect({ applicationId, initial }: { applicationId: string; initial: number | null }) {
  const [v, setV] = useState(initial ?? 0);
  return (
    <label className="flex items-center gap-2 text-footnote">
      Hakam bahosi
      <select
        aria-label="Hakam bahosi (1–10)"
        value={v}
        onChange={async (e) => {
          const score = Number(e.target.value);
          setV(score);
          const res = await apiFetch(`/api/applications/${applicationId}/judge`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ score }) });
          if (!res.ok) toast.error("Baho saqlanmadi");
          else toast.success(`Baho: ${score}`);
        }}
        className="h-8 rounded-[9px] border border-line bg-white px-1.5"
      >
        <option value={0} disabled>
          —
        </option>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FinalizeButton({ offerId }: { offerId: string }) {
  const router = useAppRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="primary"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        const res = await apiFetch(`/api/offers/${offerId}/finalize`, { method: "POST" });
        const d = await res.json().catch(() => ({}));
        setBusy(false);
        if (!res.ok) return toast.error(d.error?.message_uz ?? "Natija e'lon qilinmadi");
        toast.success("Natija e'lon qilindi");
        router.refresh();
      }}
    >
      <Trophy className="size-4" strokeWidth={1.75} aria-hidden /> Natijani e&apos;lon qilish
    </Button>
  );
}

export function ScoreBar({ label, pct, tone }: { label: string; pct: number; tone: "ink" | "ai" }) {
  return (
    <div>
      <div className="flex justify-between text-footnote">
        <span>{label}</span>
        <span className="font-semibold">{pct}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-black/[0.06]">
        <div className={cn("h-full rounded-full", tone === "ink" ? "bg-ink" : "bg-ai")} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
