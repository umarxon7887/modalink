"use client";
import { apiFetch } from "@/lib/api-client";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Layers, Users } from "lucide-react";
import { Textarea } from "@/components/ui/misc";
import { Face, Media, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const AI_DRAFTS = [
  "Yangi kolleksiyamdan bir nechta kadr! Ilhom manbai — o'zbek atlasining zamonaviy talqini. Sizga qaysi obraz ko'proq yoqdi?",
  "Ikat va minimal siluet uyg'unligi ustida ishlayapman. Mato tanlash bo'yicha maslahatlaringizni kutaman.",
  "Kapsula uchun hamkor izlayapman: men eskiz va AI render, siz konstruksiya va tikuv.",
];

/** New post (prototype 07 composer): text, attach up to 4 own works, "Hamkor izlayapman", ✳ AI draft. */
export function Composer({ works, me }: { works: { id: string; title: string; cover_url: string | null }[]; me?: { name: string; avatar: string | null } }) {
  const router = useAppRouter();
  const [body, setBody] = useState("");
  const [seeking, setSeeking] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [showWorks, setShowWorks] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState(0);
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
    setShowWorks(false);
    toast.success("Post joylandi");
    router.refresh();
  }
  const tool = "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-semibold transition-colors hover:bg-ivory";
  return (
    <div className="ml-card p-4">
      <form onSubmit={submit} className="space-y-3">
        <div className="flex items-start gap-3">
          {me && <Face name={me.name} src={me.avatar} size={40} />}
          <Textarea aria-label="Post matni" rows={body ? 3 : 1} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Bugun nima ustida ishlayapsiz?" maxLength={2000} className="min-h-11 rounded-[22px] border-transparent bg-ivory px-4 py-2.5" />
        </div>
        {showWorks && works.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 pl-[52px]" role="group" aria-label="Ish biriktirish">
            {works.slice(0, 12).map((w) => {
              const on = picked.includes(w.id);
              return (
                <button key={w.id} type="button" aria-pressed={on} aria-label={w.title} onClick={() => setPicked((p) => (on ? p.filter((x) => x !== w.id) : [...p, w.id].slice(-4)))} className={cn("relative size-16 shrink-0 overflow-hidden rounded-[10px] border-2", on ? "border-violet" : "border-transparent")}>
                  <Media src={w.cover_url} alt="" className="absolute inset-0" sizes="64px" />
                </button>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1 pl-[52px] max-sm:pl-0">
          {works.length > 0 && (
            <button type="button" className={cn(tool, showWorks && "bg-ivory")} aria-expanded={showWorks} onClick={() => setShowWorks((s) => !s)}>
              <Layers className="size-4" strokeWidth={1.7} aria-hidden /> Loyiha{picked.length ? ` · ${picked.length}` : ""}
            </button>
          )}
          <button type="button" aria-pressed={seeking} onClick={() => setSeeking((s) => !s)} className={cn(tool, seeking && "bg-sage-soft text-sage-2")}>
            <Users className="size-4" strokeWidth={1.7} aria-hidden /> Hamkor izlayapman
          </button>
          <button
            type="button"
            className={cn(tool, "text-violet-2")}
            onClick={() => {
              setBody(AI_DRAFTS[ai % AI_DRAFTS.length]);
              setAi((n) => n + 1);
            }}
          >
            <Spark className="size-4 text-violet" /> AI bilan yozish
          </button>
          <Button type="submit" variant="primary" size="sm" className="ml-auto" disabled={!body.trim()} loading={busy}>
            Joylash
          </Button>
        </div>
      </form>
    </div>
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
