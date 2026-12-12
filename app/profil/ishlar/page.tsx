import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FirstWorks } from "@/components/auth/first-works";
import { StepLabel } from "@/components/platform/role-card";
import { getCurrentProfile } from "@/lib/data/session";

export const metadata: Metadata = { title: "Ishlaringiz" };

/** Onboarding step 3, part two (spec §4.1): optional "3 ta ishingizni yuklang". */
export default async function FirstWorksPage({ searchParams }: PageProps<"/profil/ishlar">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "/studio";
  const profile = await getCurrentProfile().catch(() => null);
  if (!profile) redirect(`/kirish?next=${encodeURIComponent("/profil/ishlar")}`);
  if (profile.role !== "designer") redirect(next);
  return (
    <div className="mx-auto w-full max-w-[720px] px-6 py-12">
      <StepLabel n={3} />
      <h1 className="mt-1 text-title">3 ta ishingizni yuklang</h1>
      <p className="mb-6 mt-2 text-subhead text-muted">
        Ixtiyoriy. Tayyor ishlaringiz suratini yuklang — AI uslubingizni darhol aniqlaydi va profilingizni to&apos;ldiradi. Ishlar profilingizda nashr qilinadi, keyin tahrirlashingiz mumkin.
      </p>
      <FirstWorks next={next} handle={profile.handle} />
    </div>
  );
}
