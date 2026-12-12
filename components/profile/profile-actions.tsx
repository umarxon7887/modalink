"use client";
import { Check, FileDown, Link2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/** "Kuzatish" (secondary) — designers and organizations. */
export function FollowButton({ profileId, orgId, initial, signedIn }: { profileId?: string; orgId?: string; initial: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    if (!signedIn) return router.push(`/kirish?next=${encodeURIComponent(location.pathname)}`);
    setBusy(true);
    const res = await fetch("/api/follows", {
      method: on ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profileId ? { profile_id: profileId } : { org_id: orgId }),
    });
    setBusy(false);
    if (!res.ok) return toast.error("Bajarib bo'lmadi");
    setOn(!on);
    router.refresh();
  }
  return (
    <Button size="lg" onClick={toggle} loading={busy} aria-pressed={on}>
      {on ? <Check className="size-4" strokeWidth={1.75} aria-hidden /> : <UserPlus className="size-4" strokeWidth={1.75} aria-hidden />}
      {on ? "Kuzatilmoqda" : "Kuzatish"}
    </Button>
  );
}

/** Personal link modalink.uz/{handle} + "PDF portfolio" (server-rendered PDF, spec §4.3; print CSS stays as a fallback). */
export function ShareAndPdf({ handle }: { handle: string }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-footnote">
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded-full border border-separator px-2.5 py-1 hover:bg-black/[0.04]"
        onClick={async () => {
          await navigator.clipboard?.writeText(`${location.origin}/${handle}`).catch(() => undefined);
          toast.success("Havola nusxalandi");
        }}
        aria-label={`Shaxsiy havolani nusxalash: modalink.uz/${handle}`}
      >
        <Link2 className="size-3.5" strokeWidth={1.75} aria-hidden /> modalink.uz/{handle}
      </button>
      <a href={`/api/portfolio/${encodeURIComponent(handle)}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 rounded-full border border-separator px-2.5 py-1 hover:bg-black/[0.04]">
        <FileDown className="size-3.5" strokeWidth={1.75} aria-hidden /> PDF portfolio
      </a>
    </div>
  );
}
