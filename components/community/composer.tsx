"use client";
import { apiFetch } from "@/lib/api-client";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Chip, Textarea } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/** New post: text + up to 4 own works; "Hamkor izlayapti" switch. */
export function Composer({ works }: { works: { id: string; title: string; cover_url: string | null }[] }) {
  const router = useAppRouter();
  const [body, setBody] = useState("");
  const [seeking, setSeeking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await apiFetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: seeking ? "seeking_partner" : "post", body_uz: body, work_ids: picked }) });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast.error(d.error?.message_uz ?? "Post joylanmadi");
    setBody("");
    setPicked([]);
    setSeeking(false);
    router.refresh();
  }
  return (
    <Card className="p-4">
      <form onSubmit={submit} className="space-y-3">
        <Textarea aria-label="Post matni" rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Nima ustida ishlayapsiz?" maxLength={2000} />
        {works.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Ish biriktirish">
            {works.slice(0, 12).map((w) => {
              const on = picked.includes(w.id);
              return (
                <button key={w.id} type="button" aria-pressed={on} aria-label={w.title} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== w.id) : [...p, w.id].slice(-4)))} className={cn("size-14 shrink-0 overflow-hidden rounded-[10px] border-2 bg-canvas", on ? "border-primary" : "border-transparent")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.cover_url ?? ""} alt="" className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <Chip selected={seeking} onClick={() => setSeeking((s) => !s)}>
            Hamkor izlayapman
          </Chip>
          <Button type="submit" variant="primary" disabled={!body.trim()} loading={busy}>
            Joylash
          </Button>
        </div>
      </form>
    </Card>
  );
}

/** "Tanishish" — opens a direct chat with a suggested collaborator. */
export function MeetButton({ profileId, name }: { profileId: string; name: string }) {
  const router = useAppRouter();
  return (
    <Button
      size="sm"
      onClick={async () => {
        const res = await apiFetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "direct", to_profile_id: profileId, text: `Salom, ${name.split(" ")[0]}! AI bizni hamkor sifatida tavsiya qildi — tanishamizmi?` }) });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) return toast.error(d.error?.message_uz ?? "Suhbat ochilmadi");
        router.push(`/xabarlar/${d.conversation.id}`);
      }}
    >
      Tanishish
    </Button>
  );
}
