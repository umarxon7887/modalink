import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["magiclink", "email", "signup", "invite", "recovery", "email_change"];

/**
 * Supabase magic-link / Google OAuth return URL.
 * `?code=` — PKCE flow (default email link, OAuth); `?token_hash=&type=` — email templates that link
 * straight to the app (Supabase SSR guide), which also works when the link opens in another browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next") ?? "/studio";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/studio";
  const sb = await createClient();
  if (code) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
    console.warn("[auth/callback] code exchange failed:", error.code ?? error.message);
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
    console.warn("[auth/callback] verifyOtp failed:", error.code ?? error.message);
  }
  return NextResponse.redirect(`${origin}/kirish?xato=1`);
}
