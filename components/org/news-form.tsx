"use client";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import { postJson } from "@/lib/editor/api";

export function NewsForm({ orgId }: { orgId: string }) {
  const router = useAppRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await postJson(`/api/orgs/${orgId}/news`, { body_uz: body });
          setBody("");
          router.refresh();
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <Textarea aria-label="Yangilik matni" rows={2} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Yangi kolleksiya ustida ishlayapmiz…" />
      <Button type="submit" size="sm" disabled={body.trim().length < 3} loading={busy}>
        Yangilik qo&apos;shish
      </Button>
    </form>
  );
}
