"use client";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { type ChatMessage, pushChatMessage } from "@/components/chat/chat-view";
import { postJson } from "@/lib/editor/api";
import { cn } from "@/lib/utils";

export function JoinRoomButton({ slug }: { slug: string }) {
  const router = useAppRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="primary"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await postJson(`/api/rooms/${slug}/join`, {});
          router.refresh();
        } catch (e) {
          toast.error((e as Error).message);
          setBusy(false);
        }
      }}
    >
      Xonaga qo&apos;shilish
    </Button>
  );
}

/** "Birgalikdagi loyiha": shared Studio work with a room member (spec §4.5b). */
export function SharedProject({ slug, members }: { slug: string; members: { id: string; full_name: string }[] }) {
  const router = useAppRouter();
  const [partner, setPartner] = useState(members[0]?.id ?? "");
  const [title, setTitle] = useState("Birgalikdagi kapsula");
  const [busy, setBusy] = useState(false);
  if (!members.length) return <p className="text-footnote text-muted">Hamkor topish uchun xonada boshqa a&apos;zolar bo&apos;lishi kerak.</p>;
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await postJson<{ url: string }>(`/api/rooms/${slug}/project`, { partner_id: partner, title });
          router.push(r.url);
        } catch (err) {
          toast.error((err as Error).message);
          setBusy(false);
        }
      }}
    >
      <Label htmlFor="partner">Hamkor</Label>
      <select id="partner" value={partner} onChange={(e) => setPartner(e.target.value)} className="h-9 w-full rounded-input border border-border-input/60 bg-surface px-2 text-subhead">
        {members.map((m) => (
          <option key={m.id} value={m.id}>
            {m.full_name}
          </option>
        ))}
      </select>
      <Label htmlFor="proj-title">Loyiha nomi</Label>
      <Input id="proj-title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Button type="submit" className="w-full" loading={busy}>
        Loyiha yaratish
      </Button>
    </form>
  );
}

type MixWork = { id: string; title: string; cover_url: string | null };

/** AI Mixer panel (spec §4.5b): pick two works, the blended result appears in the room chat. */
export function AiMixer({ slug, works }: { slug: string; works: MixWork[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  if (works.length < 2) return <p className="text-footnote text-muted">Aralashtirish uchun kamida ikkita nashr qilingan ish kerak.</p>;
  return (
    <div className="space-y-2">
      <fieldset>
        <legend className="mb-1.5 text-footnote text-muted">Ikki ishni tanlang ({picked.length}/2)</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {works.map((w) => {
            const on = picked.includes(w.id);
            return (
              <label key={w.id} className={cn("relative cursor-pointer overflow-hidden rounded-[8px] border-2 focus-within:ring-2 focus-within:ring-ai", on ? "border-ai" : "border-transparent")}>
                <input
                  type="checkbox"
                  className="sr-only"
                  aria-label={`Mixer: ${w.title}`}
                  checked={on}
                  onChange={() => setPicked((p) => (on ? p.filter((x) => x !== w.id) : [...p, w.id].slice(-2)))}
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full bg-canvas object-cover" />
              </label>
            );
          })}
        </div>
      </fieldset>
      <Button
        variant="ai"
        className="w-full"
        loading={busy}
        disabled={picked.length !== 2}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await postJson<{ message: ChatMessage; warning_uz?: string }>(`/api/rooms/${slug}/mix`, { work_ids: picked });
            pushChatMessage(r.message);
            if (r.warning_uz) toast.info(r.warning_uz);
            setPicked([]);
          } catch (e) {
            toast.error((e as Error).message);
          }
          setBusy(false);
        }}
      >
        Aralashtirish
      </Button>
    </div>
  );
}
