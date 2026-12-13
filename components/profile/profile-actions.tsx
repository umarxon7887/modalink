"use client";
import { apiFetch , appPath , siteUrl , apiUrl } from "@/lib/api-client";
import { Check, FileDown, Link2, UserPlus } from "lucide-react";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

/** "Kuzatish" (secondary) — designers and organizations. */
export function FollowButton({ profileId, orgId, initial, signedIn }: { profileId?: string; orgId?: string; initial: boolean; signedIn: boolean }) {
  const router = useAppRouter();
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    if (!signedIn) return router.push(`/kirish?next=${encodeURIComponent(appPath())}`);
    setBusy(true);
    const res = await apiFetch("/api/follows", {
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
/** NEXT_PUBLIC_SERVER_PDF=0: the API cannot render PDFs (Cloudflare Workers) — print the page instead. */
const SERVER_PDF = process.env.NEXT_PUBLIC_SERVER_PDF !== "0";

export function ShareAndPdf({ handle }: { handle: string }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-footnote">
      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-white px-3 py-1 text-[12.5px] font-semibold text-ink hover:bg-ivory"
        onClick={async () => {
          await navigator.clipboard?.writeText(siteUrl(`/${handle}`)).catch(() => undefined);
          toast.success("Havola nusxalandi");
        }}
        aria-label={`Shaxsiy havolani nusxalash: modalink.uz/${handle}`}
      >
        <Link2 className="size-3.5 text-grey-1" strokeWidth={1.75} aria-hidden /> modalink.uz/{handle}
      </button>
      {SERVER_PDF ? (
        <a href={apiUrl(`/api/portfolio/${encodeURIComponent(handle)}`)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-white px-3 py-1 text-[12.5px] font-semibold text-ink hover:bg-ivory">
          <FileDown className="size-3.5 text-grey-1" strokeWidth={1.75} aria-hidden /> PDF portfolio
        </a>
      ) : (
        // API on Cloudflare Workers has no PDF renderer: the browser saves the print-styled profile as PDF
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-pill border border-line bg-white px-3 py-1 text-[12.5px] font-semibold text-ink hover:bg-ivory">
          <FileDown className="size-3.5 text-grey-1" strokeWidth={1.75} aria-hidden /> PDF portfolio
        </button>
      )}
    </div>
  );
}
