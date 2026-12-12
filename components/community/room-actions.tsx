"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { postJson } from "@/lib/editor/api";

export function JoinRoomButton({ slug }: { slug: string }) {
  const router = useRouter();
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
  const router = useRouter();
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
