import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/auth/sign-in-form";
import { RoleCard, StepLabel } from "@/components/platform/role-card";
import { getRepo } from "@/lib/data";
import { getSessionUser } from "@/lib/data/session";
import { supabaseEnabled } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Kirish" };

/** Spec §4.1 "Kirish — rol tanlash": step 1 role, step 2 email, step 3 profile/org form. */
export default async function SignInPage({ searchParams }: PageProps<"/kirish">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : null;
  const rol = sp.rol === "biznes" ? "business" : sp.rol === "dizayner" ? "designer" : null;
  if (await getSessionUser()) redirect(next ?? "/studio");
  const stats = await getRepo().countPlatform();
  const q = (r: string) => `/kirish?rol=${r}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
  const after = `/profil/yangi?rol=${rol === "business" ? "biznes" : "dizayner"}${next ? `&next=${encodeURIComponent(next)}` : ""}`;

  return (
    <div className="mx-auto grid w-full max-w-[1200px] flex-1 gap-8 px-4 py-8 md:grid-cols-2 md:px-6 md:py-12">
      <section className="relative hidden min-h-[520px] overflow-hidden rounded-card bg-ink md:block" aria-label="ModaLink haqida">
        <Image src="/demo/seed/04-chopon.png" alt="" fill className="object-cover opacity-80" sizes="600px" priority />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/70 to-transparent p-8 text-white">
          <p className="text-title font-bold">Rezyume emas — ishlaringiz gapirsin.</p>
          <dl className="mt-6 grid grid-cols-3 gap-3">
            {[
              [stats.works, "ish"],
              [stats.designers, "dizayner"],
              [stats.orgs, "biznes"],
            ].map(([n, l]) => (
              <div key={String(l)} className="rounded-[12px] bg-white/10 p-3 backdrop-blur">
                <dt className="sr-only">{l}</dt>
                <dd className="text-title2 font-semibold">{n}</dd>
                <dd className="text-footnote text-white/85">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="flex flex-col justify-center">
        {sp.xato && <p className="mb-4 text-footnote text-danger-text" role="alert">Havola eskirgan. Qaytadan urinib ko&apos;ring.</p>}
        {!rol ? (
          <>
            <StepLabel n={1} />
            <h1 className="mt-1 text-title">Siz kimsiz?</h1>
            <p className="mb-6 mt-2 text-subhead text-muted">Rolni tanlang — keyin bir daqiqada ro&apos;yxatdan o&apos;tasiz.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <RoleCard role="designer" href={q("dizayner")} />
              <RoleCard role="business" href={q("biznes")} />
            </div>
            <p className="mt-6 text-footnote text-muted">Akkauntingiz bormi? Istalgan rolni tanlab, o&apos;sha email bilan kiring.</p>
          </>
        ) : (
          <>
            <StepLabel n={2} />
            <h1 className="mt-1 text-title">{rol === "business" ? "Biznes sifatida kirish" : "Dizayner sifatida kirish"}</h1>
            <p className="mb-6 mt-2 text-subhead text-muted">
              Email kiriting. <Link href="/kirish" className="text-primary-text">Rolni o&apos;zgartirish</Link>
            </p>
            <SignInForm supabase={supabaseEnabled()} next={after} />
          </>
        )}
      </section>
    </div>
  );
}
