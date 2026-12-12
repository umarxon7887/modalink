import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getSessionUser } from "@/lib/data/session";
import { supabaseEnabled } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Kirish" };

export default async function SignInPage({ searchParams }: PageProps<"/kirish">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/studio";
  if (await getSessionUser()) redirect(next);
  return (
    <div className="mx-auto w-full max-w-[420px] px-6 py-16">
      <h1 className="text-title">ModaLink&apos;ga kirish</h1>
      <p className="mb-6 mt-2 text-subhead text-muted">Bepul AI studiya va portfolio. Bir daqiqada boshlang.</p>
      {sp.xato && <p className="mb-4 text-footnote text-danger-text" role="alert">Havola eskirgan. Qaytadan urinib ko&apos;ring.</p>}
      <SignInForm supabase={supabaseEnabled()} next={next} />
    </div>
  );
}
