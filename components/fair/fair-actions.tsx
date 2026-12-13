"use client";
import { apiFetch } from "@/lib/api-client";
import { CalendarCheck } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { MatchBadge } from "@/components/platform/match";
import { Button } from "@/components/ui/button";
import { AIBox, ReadyPill } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import type { FairRecommendation } from "@/lib/fair-service";
import { cn } from "@/lib/utils";

const hhmm = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

export function RegisterButtons({ slug, role, registered }: { slug: string; role: "designer" | "business" | null; registered: boolean }) {
  const router = useAppRouter();
  const [busy, setBusy] = useState<string | null>(null);
  async function register(r: "designer" | "business") {
    if (!role) return router.push(`/kirish?next=/yarmarka/${slug}`);
    setBusy(r);
    const res = await apiFetch(`/api/events/${slug}/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role: r }) });
    const d = await res.json().catch(() => ({}));
    setBusy(null);
    if (!res.ok) return toast.error(d.error?.message_uz ?? "Ro'yxatdan o'tib bo'lmadi");
    toast.success(r === "business" ? "Stend band qilindi: 12 ta 10 daqiqalik vaqt ochildi" : "Siz yarmarka ishtirokchisisiz");
    router.refresh();
  }
  if (registered) return <ReadyPill size="md" label="Siz ro'yxatdan o'tgansiz" />;
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button variant="primary" size="lg" loading={busy === "designer"} disabled={role === "business"} onClick={() => register("designer")}>
        Dizayner sifatida qatnashish
      </Button>
      <Button variant="secondary" size="lg" loading={busy === "business"} disabled={role === "designer"} onClick={() => register("business")} className="border-white/25 bg-white text-ink hover:bg-ivory">
        Biznes stendi band qilish
      </Button>
    </div>
  );
}

/** Design v2 SlotPicker + "AI: shu 3 biznes bilan uchrashing" (.aibox). */
export function Recommendations({ recs }: { recs: FairRecommendation[] }) {
  const router = useAppRouter();
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(recs.filter((r) => r.free_slots[0]).map((r, i) => [r.org.id, r.free_slots[Math.min(i, r.free_slots.length - 1)].id])),
  );
  const [busy, setBusy] = useState(false);
  async function bookAll() {
    setBusy(true);
    let ok = 0;
    for (const slotId of Object.values(picked)) {
      const res = await apiFetch(`/api/event-slots/${slotId}/book`, { method: "POST" });
      const d = await res.json().catch(() => ({}));
      if (res.ok) ok++;
      else toast.error(d.error?.message_uz ?? "Band qilib bo'lmadi");
    }
    setBusy(false);
    if (ok) toast.success(`${ok} ta uchrashuv band qilindi`);
    router.refresh();
  }
  return (
    <AIBox id="fair-recs" title="AI: shu 3 biznes bilan uchrashing" aria-labelledby="recs-h" data-testid="fair-recs">
      <h2 id="recs-h" className="sr-only">
        AI: shu 3 biznes bilan uchrashing
      </h2>
      <ul className="mt-3.5 space-y-4">
        {recs.map((r) => (
          <li key={r.org.id} className="rounded-[14px] border border-violet-line/50 bg-white/85 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <a href={`/t/${r.org.slug}`} className="truncate text-[14px] font-bold text-ink hover:text-violet-2 hover:underline">
                {r.org.name}
              </a>
              <MatchBadge score={r.score} />
            </div>
            {r.why_uz && <p className="mt-1.5 text-[12.5px] leading-snug text-grey-1">{r.why_uz}</p>}
            <div className="mt-2.5 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${r.org.name}: bo'sh vaqtlar`}>
              {r.free_slots.length ? (
                r.free_slots.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={picked[r.org.id] === s.id}
                    onClick={() => setPicked((p) => ({ ...p, [r.org.id]: s.id }))}
                    className={cn(
                      "pressable h-7 rounded-pill border px-2.5 text-[12px] font-semibold",
                      picked[r.org.id] === s.id ? "border-obsidian bg-obsidian text-white" : "border-line bg-white text-ink hover:bg-ivory",
                    )}
                  >
                    {hhmm(s.starts_at)}
                  </button>
                ))
              ) : (
                <span className="text-[12px] text-grey-1">Bo&apos;sh vaqt qolmagan</span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Button variant="primary" className="mt-4 w-full" onClick={bookAll} loading={busy} disabled={!Object.keys(picked).length}>
        <CalendarCheck className="size-4" strokeWidth={1.75} aria-hidden /> Uchrashuvlarni band qilish
      </Button>
    </AIBox>
  );
}

export function CancelMeeting({ slotId }: { slotId: string }) {
  const router = useAppRouter();
  return (
    <button
      type="button"
      className="text-[12.5px] font-semibold text-danger-text hover:underline"
      onClick={async () => {
        await apiFetch(`/api/event-slots/${slotId}/book`, { method: "DELETE" });
        router.refresh();
      }}
    >
      Bekor qilish
    </button>
  );
}
