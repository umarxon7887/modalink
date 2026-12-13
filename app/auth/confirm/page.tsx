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
import { Spark } from "@/components/ui/ml";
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

  return (
    <div className="flex min-h-[60dvh] items-center justify-center px-6">
      <div className="ml-card flex flex-col items-center gap-3 px-10 py-12 text-center" role="status">
        <span className="grid size-12 place-items-center rounded-full bg-violet-soft text-violet">
          <Spark className="size-5" />
        </span>
        <p className="serif text-[22px] text-ink">Kirilmoqda…</p>
        <p className="text-[13.5px] text-grey-1">Hisobingiz tasdiqlanmoqda, bir lahza kuting.</p>
      </div>
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense>
      <Confirm />
    </Suspense>
  );
}
