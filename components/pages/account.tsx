"use client";
/** Client views: sign-in/onboarding, Studio home, editor, lessons (formerly server pages). */
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FirstWorks } from "@/components/auth/first-works";
import { ProfileForm } from "@/components/auth/profile-form";
import { SignInForm } from "@/components/auth/sign-in-form";
import { OrgForm } from "@/components/org/org-form";
import { NotFoundView, PageData } from "@/components/page-data";
import { RoleCard, StepLabel } from "@/components/platform/role-card";
import { Editor } from "@/components/studio/editor/editor";
import { NewWorkButton, ToolCards } from "@/components/studio/home/studio-actions";
import { WorkCard } from "@/components/work-card";
import { assetUrl } from "@/lib/api-client";
import { LESSONS } from "@/lib/lessons";
import { supabaseEnabled } from "@/lib/supabase/env";

// ---------- /kirish — spec §4.1: step 1 role, step 2 email ----------

export function SignInPage() {
  return (
    <PageData name="sign-in">
      {({ stats }, sp) => {
        const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : null;
        const rol = sp.rol === "biznes" ? "business" : sp.rol === "dizayner" ? "designer" : null;
        const q = (r: string) => `/kirish?rol=${r}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
        const after = `/profil/yangi?rol=${rol === "business" ? "biznes" : "dizayner"}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
        return (
          <div className="mx-auto grid w-full max-w-[1200px] flex-1 gap-8 px-4 py-8 md:grid-cols-2 md:px-6 md:py-12">
            <section className="relative hidden min-h-[520px] overflow-hidden rounded-card bg-ink md:block" aria-label="ModaLink haqida">
              <Image src={assetUrl("/demo/seed/04-chopon.png")} alt="" fill className="object-cover opacity-80" sizes="600px" priority />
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
              {sp.xato && (
                <p className="mb-4 text-footnote text-danger-text" role="alert">
                  Havola eskirgan. Qaytadan urinib ko&apos;ring.
                </p>
              )}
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
                    Email kiriting.{" "}
                    <Link href="/kirish" className="text-primary-text">
                      Rolni o&apos;zgartirish
                    </Link>
                  </p>
                  <SignInForm supabase={supabaseEnabled()} next={after} />
                </>
              )}
            </section>
          </div>
        );
      }}
    </PageData>
  );
}

export function NewProfilePage() {
  return (
    <PageData name="new-profile">
      {({ role, suggested, after }) => (
        <div className="mx-auto w-full max-w-[640px] px-6 py-12">
          <StepLabel n={3} />
          <h1 className="mt-1 text-title">{role === "business" ? "Siz haqingizda" : "Profilingizni to'ldiring"}</h1>
          <p className="mb-6 mt-2 text-subhead text-muted">
            {role === "business" ? "Keyingi qadamda tashkilot sahifasini AI yordamida to'ldirasiz." : "Bizneslar sizni shu ma'lumotlar orqali topadi."}
          </p>
          <ProfileForm next={after} suggestedHandle={suggested} role={role} />
        </div>
      )}
    </PageData>
  );
}

/** Onboarding step 3, part two (spec §4.1): optional "3 ta ishingizni yuklang". */
export function FirstWorksPage() {
  return (
    <PageData name="first-works">
      {({ next, handle }) => (
        <div className="mx-auto w-full max-w-[720px] px-6 py-12">
          <StepLabel n={3} />
          <h1 className="mt-1 text-title">3 ta ishingizni yuklang</h1>
          <p className="mb-6 mt-2 text-subhead text-muted">
            Ixtiyoriy. Tayyor ishlaringiz suratini yuklang — AI uslubingizni darhol aniqlaydi va profilingizni to&apos;ldiradi. Ishlar profilingizda nashr qilinadi, keyin tahrirlashingiz mumkin.
          </p>
          <FirstWorks next={next} handle={handle} />
        </div>
      )}
    </PageData>
  );
}

export function NewOrgPage() {
  return (
    <PageData name="new-org">
      {() => (
        <div className="mx-auto w-full max-w-[1080px] px-4 py-10 md:px-6">
          <StepLabel n={3} />
          <h1 className="mt-1 text-title">Tashkilot sahifasi</h1>
          <p className="mb-6 mt-2 text-subhead text-muted">Dizaynerlar sizni shu sahifa orqali taniydi. AI 30 soniyada to&apos;ldirishga yordam beradi.</p>
          <OrgForm />
        </div>
      )}
    </PageData>
  );
}

// ---------- /studio ----------

export function StudioPage() {
  return (
    <PageData name="studio">
      {({ firstName, contest, works }) => (
        <div className="mx-auto w-full max-w-[1440px] space-y-12 px-4 py-8 md:px-6 md:py-10">
          {contest && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-ink p-5 text-white" data-testid="contest-banner">
              <div>
                <p className="text-footnote text-white/85">Tanlov uchun ish</p>
                <p className="text-headline">{contest.title_uz}</p>
                <p className="text-footnote text-white/85">Yangi ish yarating — nashr qilganda tanlovga avtomatik topshiriladi.</p>
              </div>
              <NewWorkButton label="Tanlov uchun ish yaratish" forOffer={contest.id} />
            </section>
          )}
          <section className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-large-title">Salom, {firstName}! Bugun nima yaratamiz?</h1>
              <p className="mt-2 text-body text-muted">Bu yangi dizaynerlar uchun bepul AI studiya. Kuniga 20 ta render bepul.</p>
            </div>
            <NewWorkButton />
          </section>

          <section aria-labelledby="tools-h">
            <h2 id="tools-h" className="mb-4 text-title2">Vositalar</h2>
            <ToolCards />
          </section>

          <section aria-labelledby="works-h">
            <h2 id="works-h" className="mb-4 text-title2">Mening ishlarim</h2>
            {works.length ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
                {works.map((w) => (
                  <WorkCard key={w.id} work={w} href={`/studio/${w.id}`} />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-card border border-dashed border-separator bg-surface/60 px-6 py-14 text-center">
                <p className="text-headline">Hali ish yo&apos;q. Birinchi eskizingizni yuklang</p>
                <p className="mb-5 mt-1 text-subhead text-muted">Eskiz yuklang yoki shablondan boshlab chizing.</p>
                <NewWorkButton label="Eskiz yuklash" size="md" />
              </div>
            )}
          </section>

          <section aria-labelledby="learn-h">
            <h2 id="learn-h" className="mb-4 text-title2">O&apos;rganish</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {LESSONS.map((l) => (
                <Link key={l.slug} href={`/learn/${l.slug}`} className="pressable group flex flex-col rounded-card bg-surface p-5 shadow-card hover:shadow-pop">
                  <BookOpen className="size-6 text-ink" strokeWidth={1.75} aria-hidden />
                  <h3 className="mt-4 text-headline">{l.title}</h3>
                  <p className="mt-1 flex-1 text-subhead text-muted">{l.summary}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-footnote font-medium text-primary-text">
                    {l.minutes} daqiqa o&apos;qish <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} aria-hidden />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}
    </PageData>
  );
}

export function EditorPage() {
  return (
    <PageData name="editor" route="/studio/[workId]">
      {({ detail }, sp) => (
        <>
          {/* Spec §9: editing is desktop-only; small screens get a read-only view */}
          <div className="p-6 md:hidden">
            <h1 className="text-title2">{detail.title}</h1>
            <p className="mt-2 text-subhead text-muted">Tahrirlash kompyuterda ishlaydi. Telefonda faqat ko&apos;rish mumkin.</p>
            {detail.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={detail.versions.find((v) => v.id === detail.current_version_id)?.image_url ?? detail.cover_url} alt={detail.title} className="mt-4 w-full rounded-card bg-canvas" />
            )}
          </div>
          <div className="hidden md:block">
            <Editor key={detail.id} initial={detail} startTool={sp.tool} forOffer={sp.for_offer ?? null} />
          </div>
        </>
      )}
    </PageData>
  );
}

// ---------- /learn/[lesson] (static content: every lesson is pre-rendered, no API call) ----------

export function LessonPage() {
  const { lesson } = useParams<{ lesson: string }>();
  const l = LESSONS.find((x) => x.slug === lesson);
  if (!l) return <NotFoundView />;
  return (
    <article className="mx-auto w-full max-w-[680px] px-6 py-10">
      <title>{`${l.title} · ModaLink`}</title>
      <Link href="/studio" className="inline-flex items-center gap-1 text-subhead text-primary-text">
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden /> Studio
      </Link>
      <p className="mt-6 text-footnote text-muted">Dars · {l.minutes} daqiqa</p>
      <h1 className="mt-1 text-large-title">{l.title}</h1>
      <p className="mt-3 text-body text-muted">{l.summary}</p>
      {l.sections.map((s, i) => (
        <section key={s.heading} className="mt-8">
          <h2 className="text-title2">
            {i + 1}. {s.heading}
          </h2>
          <p className="mt-2 text-body leading-7">{s.body}</p>
        </section>
      ))}
    </article>
  );
}
