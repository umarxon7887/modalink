"use client";
import { apiFetch } from "@/lib/api-client";
import { CalendarCheck, Sparkles } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { MatchBadge } from "@/components/platform/match";
import { Button } from "@/components/ui/button";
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
  if (registered) return <p className="text-subhead text-white/85">Siz ro&apos;yxatdan o&apos;tgansiz.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="primary" size="lg" loading={busy === "designer"} disabled={role === "business"} onClick={() => register("designer")}>
        Dizayner sifatida qatnashish
      </Button>
      <Button size="lg" loading={busy === "business"} disabled={role === "designer"} onClick={() => register("business")}>
        Biznes stendi band qilish
      </Button>
    </div>
  );
}

/** Spec §8 SlotPicker + "AI: shu 3 biznes bilan uchrashing" (purple frame). */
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
    <section className="rounded-card border border-ai/40 bg-surface p-5 shadow-card" aria-labelledby="recs-h" data-testid="fair-recs">
      <h2 id="recs-h" className="flex items-center gap-1.5 text-headline text-ai">
        <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI: shu 3 biznes bilan uchrashing
      </h2>
      <ul className="mt-3 space-y-4">
        {recs.map((r) => (
          <li key={r.org.id}>
            <div className="flex items-center justify-between gap-2">
              <a href={`/t/${r.org.slug}`} className="truncate text-subhead font-semibold hover:underline">
                {r.org.name}
              </a>
              <MatchBadge score={r.score} />
            </div>
            {r.why_uz && <p className="mt-1 text-footnote">{r.why_uz}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${r.org.name}: bo'sh vaqtlar`}>
              {r.free_slots.length ? (
                r.free_slots.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={picked[r.org.id] === s.id}
                    onClick={() => setPicked((p) => ({ ...p, [r.org.id]: s.id }))}
                    className={cn("h-7 rounded-full border px-2.5 text-footnote font-medium", picked[r.org.id] === s.id ? "border-ink bg-ink text-white" : "border-separator bg-surface hover:bg-bg")}
                  >
                    {hhmm(s.starts_at)}
                  </button>
                ))
              ) : (
                <span className="text-footnote text-muted">Bo&apos;sh vaqt qolmagan</span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Button variant="primary" className="mt-4 w-full" onClick={bookAll} loading={busy} disabled={!Object.keys(picked).length}>
        <CalendarCheck className="size-4" strokeWidth={1.75} aria-hidden /> Uchrashuvlarni band qilish
      </Button>
    </section>
  );
}

export function CancelMeeting({ slotId }: { slotId: string }) {
  const router = useAppRouter();
  return (
    <button
      type="button"
      className="text-footnote text-danger-text hover:underline"
      onClick={async () => {
        await apiFetch(`/api/event-slots/${slotId}/book`, { method: "DELETE" });
        router.refresh();
      }}
    >
      Bekor qilish
    </button>
  );
}
