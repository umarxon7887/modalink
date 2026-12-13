"use client";
import { appPath } from "@/lib/api-client";
import { MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/misc";
import { AIBox, Spark } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { postJson } from "@/lib/editor/api";
import type { Brief, BriefResult } from "@/lib/schemas/platform";

/**
 * Spec §4.4 "Bog'lanish": business writes a short request (+ optional budget/deadline),
 * "AI bilan aniqlashtirish" turns it into a short brief, then it is sent as the first chat message.
 * Designers get a plain "Xabar yozish".
 */
export function ContactDialog({ toProfileId, toName, viewerRole, label = "Bog'lanish", size = "lg" }: { toProfileId: string; toName: string; viewerRole: "designer" | "business" | null; label?: string; size?: "md" | "lg" | "sm" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [budget, setBudget] = useState("");
  const [deadline, setDeadline] = useState("");
  const [brief, setBrief] = useState<Brief | null>(null);
  const [busy, setBusy] = useState<null | "ai" | "send">(null);
  const business = viewerRole === "business";

  if (!viewerRole)
    return (
      <Button variant="primary" size={size} onClick={() => router.push(`/kirish?next=${encodeURIComponent(appPath())}`)}>
        <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> {label}
      </Button>
    );

  async function clarify() {
    if (text.trim().length < 10) return toast.error("So'rovni biroz batafsilroq yozing.");
    setBusy("ai");
    try {
      const extra = `${budget ? `, byudjet ${budget} so'm` : ""}${deadline ? `, muddat ${deadline}` : ""}`;
      const r = await postJson<BriefResult>("/api/ai/brief", { text: text + extra, type: "freelance" });
      setBrief({ ...r.brief, budget_uzs: budget ? Number(budget) : r.brief.budget_uzs, deadline: deadline || r.brief.deadline });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function send() {
    if (!text.trim() && !brief) return;
    setBusy("send");
    try {
      const { conversation } = await postJson<{ conversation: { id: string } }>("/api/conversations", {
        kind: "direct",
        to_profile_id: toProfileId,
        text: text.trim() || undefined,
        ...(brief ? { brief } : {}),
      });
      router.push(`/xabarlar/${conversation.id}`);
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      <Button variant="primary" size={size} onClick={() => setOpen(true)}>
        <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> {business ? label : "Xabar yozish"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={`${toName} bilan bog'lanish`} description={business ? "Qisqa yozing — AI uni aniq briefga aylantiradi." : "Birinchi xabaringizni yozing."}>
          <div className="space-y-3">
            <div>
              <Label htmlFor="contact-text">Xabar</Label>
              <Textarea id="contact-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={business ? "Yozgi kolleksiya uchun 3 ta ko'ylak eskizi kerak" : "Salom! Hamkorlik qilsak…"} />
            </div>
            {business && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="contact-budget">Byudjet (so&apos;m, ixtiyoriy)</Label>
                  <Input id="contact-budget" type="number" min={0} step={100000} value={budget} onChange={(e) => setBudget(e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="contact-deadline">Muddat (ixtiyoriy)</Label>
                  <Input id="contact-deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
                </div>
              </div>
            )}
            {brief && (
              <AIBox title="AI tayyorlagan brief" className="space-y-2 p-3.5" data-testid="contact-brief">
                <Input aria-label="Brief nomi" value={brief.title_uz} onChange={(e) => setBrief({ ...brief, title_uz: e.target.value })} />
                <Textarea aria-label="Natija" rows={2} value={brief.deliverables_uz} onChange={(e) => setBrief({ ...brief, deliverables_uz: e.target.value })} />
              </AIBox>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {business && (
                <Button variant="ai-plain" onClick={clarify} loading={busy === "ai"} disabled={!!busy}>
                  {busy !== "ai" && <Spark className="size-4" />} AI bilan aniqlashtirish
                </Button>
              )}
              <Button variant="primary" onClick={send} loading={busy === "send"} disabled={!!busy || (!text.trim() && !brief)}>
                Yuborish
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
