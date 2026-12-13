"use client";
/**
 * Supabase magic-link / Google OAuth return page that works on the static frontend
 * (docs/pages-split-plan.md §4). Same job as /auth/callback (server route), but the session is
 * created in the browser, then sent to the API as a Bearer token by lib/api-client.ts.
 */
import type { EmailOtpType } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { supabaseEnabled } from "@/lib/supabase/env";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "invite", "recovery", "email_change"];

function Confirm() {
  const sp = useSearchParams();
  const router = useRouter();
  const qc = useQueryClient();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const next = sp.get("next") ?? "/studio";
    const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/studio";
    (async () => {
      if (!supabaseEnabled()) return router.replace("/kirish");
      const sb = createClient();
      const code = sp.get("code");
      const tokenHash = sp.get("token_hash");
      const type = sp.get("type") as EmailOtpType | null;
      const { error } = code
        ? await sb.auth.exchangeCodeForSession(code)
        : tokenHash && type && OTP_TYPES.includes(type)
          ? await sb.auth.verifyOtp({ token_hash: tokenHash, type })
          : { error: new Error("missing code") };
      if (error) return router.replace("/kirish?xato=1");
      await qc.invalidateQueries();
      router.replace(safeNext);
    })();
  }, [sp, router, qc]);

  return <p className="mx-auto px-6 py-24 text-center text-subhead text-muted">Kirilmoqda…</p>;
}

export default function AuthConfirmPage() {
  return (
    <Suspense>
      <Confirm />
    </Suspense>
  );
}
