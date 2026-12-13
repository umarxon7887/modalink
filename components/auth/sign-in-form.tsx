"use client";
import { apiFetch, localToken, siteUrl } from "@/lib/api-client";
import { Mail } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAppRouter } from "@/components/page-data";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, Input, Label } from "@/components/ui/misc";
import { createClient } from "@/lib/supabase/client";

export function SignInForm({ supabase, next }: { supabase: boolean; next: string }) {
  const router = useAppRouter();
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (supabase) {
        const sb = createClient();
        const { error } = await sb.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: siteUrl(`/auth/confirm/?next=${encodeURIComponent(next)}`) },
        });
        if (error) throw error;
        setSent(true);
      } else {
        const res = await apiFetch("/api/auth/local", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error?.message_uz ?? "Xato");
        if (data.token) localToken.set(data.token);
        await qc.invalidateQueries();
        router.push(next);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Kirib bo'lmadi. Qaytadan urinib ko'ring.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    const sb = createClient();
    await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: siteUrl(`/auth/confirm/?next=${encodeURIComponent(next)}`) } });
  }

  if (sent)
    return (
      <Card className="p-6 text-center">
        <Mail className="mx-auto size-8 text-ink" strokeWidth={1.75} aria-hidden />
        <h2 className="mt-3 text-headline">Pochtangizni tekshiring</h2>
        <p className="mt-1 text-subhead text-muted">{email} manziliga kirish havolasini yubordik.</p>
      </Card>
    );

  return (
    <Card className="p-6">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" required autoComplete="email" placeholder="ism@misol.uz" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {error && <p className="text-footnote text-danger-text" role="alert">{error}</p>}
        <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
          {supabase ? "Kirish havolasini yuborish" : "Kirish"}
        </Button>
      </form>
      {supabase ? (
        <Button className="mt-3 w-full" size="lg" onClick={google}>
          Google bilan kirish
        </Button>
      ) : (
        <p className="mt-4 text-footnote text-muted">Demo rejim: email tasdiqlashsiz kirasiz. Ma&apos;lumotlar shu kompyuterda saqlanadi.</p>
      )}
    </Card>
  );
}
