"use client";
/** Client views: sign-in/onboarding, Studio home, editor, lessons (formerly server pages). */
import { ArrowLeft, ArrowRight, BookOpen, Clock3, FolderOpen, Globe, Sparkles, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { FirstWorks } from "@/components/auth/first-works";
import { ProfileForm } from "@/components/auth/profile-form";
import { SignInForm } from "@/components/auth/sign-in-form";
import { OrgForm } from "@/components/org/org-form";
import { NotFoundView, PageData } from "@/components/page-data";
import { RoleCard, StepLabel } from "@/components/platform/role-card";
import { Editor } from "@/components/studio/editor/editor";
import { AiIdeaButton, NewWorkButton, StartDrawingButton, ToolCards } from "@/components/studio/home/studio-actions";
import { studioHref } from "@/lib/studio/doc";
import { useHeaderUser } from "@/components/layout/header";
import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button-variants";
import { CountUp, EmptyState, HeroBanner, Media, ProgressBar, SectionHeader, Spark } from "@/components/ui/ml";
import { WorkCard } from "@/components/work-card";
import { cn } from "@/lib/utils";
import { LESSONS } from "@/lib/lessons";
import { supabaseEnabled } from "@/lib/supabase/env";

// ---------- bare layout for sign-in and onboarding (prototype 01-kirish: no sidebar) ----------

export function AuthFrame({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-ivory">
      <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[110px] xl:block" aria-hidden>
        <Media src="/media/hero/kirish-ipak.webp" alt="" className="h-full w-full" sizes="110px" />
      </div>
      <header className="relative z-10 mx-auto flex w-full max-w-[1260px] items-center gap-10 px-6 py-7 xl:pr-[150px]">
        <Logo tone="light" />
        <nav aria-label="Sayt" className="hidden gap-7 text-[14px] font-semibold md:flex">
          <Link href="/katalog" className="hover:text-violet-2">Platforma</Link>
          <Link href="/studio" className="hover:text-violet-2">Imkoniyatlar</Link>
          <Link href="/hamjamiyat" className="hover:text-violet-2">Hamjamiyat</Link>
          <Link href="/yarmarka" className="hover:text-violet-2">Yarmarka</Link>
        </nav>
        <span className="ml-auto inline-flex h-10 items-center gap-2 rounded-[11px] border border-line bg-white px-3.5 text-[13.5px] font-semibold">
          <Globe className="size-4" strokeWidth={1.7} aria-hidden /> O&apos;zbekcha
        </span>
      </header>
      <div className={cn("relative z-10 mx-auto w-full flex-1 px-6 pb-12 xl:pr-[150px]", wide ? "max-w-[1260px]" : "max-w-[760px]")}>{children}</div>
    </div>
  );
}

const PITCH = [
  { icon: Sparkles, title: "AI yordamchi", text: "G'oyadan portfoliogacha" },
  { icon: Users, title: "To'g'ri hamkorlar", text: "Dizaynerlar va brendlar uchrashadi" },
  { icon: Trophy, title: "Real imkoniyatlar", text: "Tanlovlar, buyurtmalar, hamkorliklar" },
];

export function Pitch({ stats }: { stats?: { works: number; designers: number; orgs: number } }) {
  return (
    <section aria-label="Andoza haqida" className="page-rise flex flex-col justify-center">
      <p className="text-[11.5px] font-bold tracking-[0.16em] text-terracotta">AI × FASHION × IMKONIYAT</p>
      <h1 className="mt-4 text-[46px] leading-[1.06] md:text-[56px]">
        Rezyume emas — <em>ishlaringiz gapirsin.</em>
      </h1>
      <p className="mt-5 max-w-[440px] text-[16px] text-grey-1">Yosh moda dizaynerlari va bizneslarni AI orqali bog&apos;laydigan platforma.</p>
      <ul className="mt-7 space-y-4">
        {PITCH.map((p) => (
          <li key={p.title} className="flex items-center gap-3.5">
            <span className="grid size-11 place-items-center rounded-full border border-line bg-white text-violet">
              <p.icon className="size-[18px]" strokeWidth={1.7} aria-hidden />
            </span>
            <span>
              <b className="block text-[15px]">{p.title}</b>
              <span className="text-[13px] text-grey-1">{p.text}</span>
            </span>
          </li>
        ))}
      </ul>
      {stats && (
        <dl className="mt-8 flex gap-8">
          {[
            [stats.works, "ish"],
            [stats.designers, "dizayner"],
            [stats.orgs, "biznes"],
          ].map(([n, l]) => (
            <div key={String(l)}>
              <dt className="sr-only">{l}</dt>
              <dd className="serif text-[30px] leading-none">
                <CountUp value={n} />
              </dd>
              <dd className="text-[12.5px] text-grey-1">{l}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

// ---------- /kirish — spec §4.1: step 1 role, step 2 email ----------

export function SignInPage() {
  return (
    <PageData name="sign-in">
      {({ stats, quickEmail }, sp) => {
        const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : null;
        const rol = sp.rol === "biznes" ? "business" : sp.rol === "dizayner" ? "designer" : null;
        const q = (r: string) => `/kirish?rol=${r}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
        const after = `/profil/yangi?rol=${rol === "business" ? "biznes" : "dizayner"}${next ? `&next=${encodeURIComponent(next)}` : ""}`;
        return (
          <AuthFrame wide>
            <div className="grid gap-10 pt-4 lg:grid-cols-[0.8fr_1.2fr] lg:pt-10">
              <Pitch stats={stats} />
              <section className="rise">
                {sp.xato && (
                  <p className="mb-4 rounded-[12px] bg-terracotta-soft px-4 py-2.5 text-[13px] font-semibold text-terracotta-2" role="alert">
                    Havola eskirgan. Qaytadan urinib ko&apos;ring.
                  </p>
                )}
                <StepLabel n={rol ? 2 : 1} />
                <h2 className="mt-3 text-[40px] leading-tight">{rol ? (rol === "business" ? "Biznes sifatida kirish" : "Dizayner sifatida kirish") : "Keling, boshlaymiz!"}</h2>
                <p className="mb-6 mt-1.5 text-[15px] text-grey-1">
                  {rol ? (
                    <>
                      Email kiriting.{" "}
                      <Link href="/kirish" className="font-semibold text-violet-2 underline">
                        Rolni o&apos;zgartirish
                      </Link>
                    </>
                  ) : (
                    "Andozada o'z yo'lingizni tanlang — keyin ham almashtirish mumkin."
                  )}
                </p>
                {!rol ? (
                  <>
                    {quickEmail && <SignInForm supabase={false} next={after} quickEmail={quickEmail} />}
                    <div className="stagger grid gap-4 sm:grid-cols-2">
                      <RoleCard role="designer" href={q("dizayner")} selected />
                      <RoleCard role="business" href={q("biznes")} />
                    </div>
                    <div className="mt-6 flex flex-wrap items-center gap-4">
                      <Link href={q("dizayner")} className={buttonVariants({ variant: "primary", size: "lg" })}>
                        Dizayner sifatida davom etish <ArrowRight className="size-4" strokeWidth={1.8} aria-hidden />
                      </Link>
                      <p className="text-[13.5px] text-grey-1">
                        Akkauntingiz bormi?{" "}
                        <Link href={q("biznes")} className="font-bold text-violet-2 underline">
                          Biznes sifatida kirish
                        </Link>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="grid items-start gap-5 md:grid-cols-[1fr_1.1fr]">
                    <div className="hidden md:block">
                      <RoleCard role={rol} href="/kirish" selected />
                    </div>
                    <SignInForm supabase={supabaseEnabled()} next={after} demoEmail={rol === "business" ? "ikat@demo.modalink.uz" : "malika@demo.modalink.uz"} />
                  </div>
                )}
              </section>
            </div>
          </AuthFrame>
        );
      }}
    </PageData>
  );
}

export function NewProfilePage() {
  return (
    <PageData name="new-profile">
      {({ role, suggested, after }) => (
        <AuthFrame>
          <div className="page-rise">
            <StepLabel n={3} />
            <h1 className="mt-3 text-[40px] leading-tight">{role === "business" ? <>Siz <em>haqingizda</em></> : <>Profilingizni <em>to&apos;ldiring</em></>}</h1>
            <p className="mb-6 mt-2 text-[15px] text-grey-1">
              {role === "business" ? "Keyingi qadamda tashkilot sahifasini AI yordamida to'ldirasiz." : "Bizneslar sizni shu ma'lumotlar orqali topadi."}
            </p>
            <ProfileForm next={after} suggestedHandle={suggested} role={role} />
          </div>
        </AuthFrame>
      )}
    </PageData>
  );
}

/** Onboarding step 3, part two (spec §4.1): optional "3 ta ishingizni yuklang". */
export function FirstWorksPage() {
  return (
    <PageData name="first-works">
      {({ next, handle }) => (
        <AuthFrame>
          <div className="page-rise">
            <StepLabel n={3} />
            <h1 className="mt-3 text-[40px] leading-tight">
              3 ta <em>ishingizni</em> yuklang
            </h1>
            <p className="mb-6 mt-2 text-[15px] text-grey-1">
              Ixtiyoriy. Tayyor ishlaringiz suratini yuklang — AI uslubingizni darhol aniqlaydi va profilingizni to&apos;ldiradi. Ishlar profilingizda nashr qilinadi, keyin tahrirlashingiz mumkin.
            </p>
            <FirstWorks next={next} handle={handle} />
          </div>
        </AuthFrame>
      )}
    </PageData>
  );
}

export function NewOrgPage() {
  return (
    <PageData name="new-org">
      {() => (
        <AuthFrame wide>
          <div className="page-rise">
            <StepLabel n={3} />
            <h1 className="mt-3 text-[40px] leading-tight">
              Tashkilot <em>sahifasi</em>
            </h1>
            <p className="mb-6 mt-2 text-[15px] text-grey-1">Dizaynerlar sizni shu sahifa orqali taniydi. AI 30 soniyada to&apos;ldirishga yordam beradi.</p>
            <OrgForm />
          </div>
        </AuthFrame>
      )}
    </PageData>
  );
}

// ---------- /studio — prototype 05 ----------

const PROJECT_TABS = [
  { value: "all", label: "Barchasi" },
  { value: "published", label: "Nashr qilingan" },
  { value: "draft", label: "Qoralamalar" },
] as const;

export function StudioPage() {
  const user = useHeaderUser();
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  return (
    <PageData name="studio">
      {({ firstName, contest, works }) => {
        const recent = [...works].sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 3);
        const shown = works.filter((w) => filter === "all" || w.status === filter);
        const styles = [...new Set(works.flatMap((w) => w.tags_uz?.style ?? []))];
        const credits = user?.creditsLeft ?? 20;
        return (
          <div className="page-rise flex flex-col gap-8">
            {contest && (
              <section className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-terracotta/30 bg-terracotta-soft p-5 text-ink" data-testid="contest-banner">
                <div>
                  <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-terracotta-2">
                    <Trophy className="size-3.5" strokeWidth={1.8} aria-hidden /> Tanlov uchun ish
                  </p>
                  <p className="serif mt-1 text-[22px]">{contest.title_uz}</p>
                  <p className="text-[12.5px] text-grey-1">Yangi ish yarating — nashr qilganda tanlovga avtomatik topshiriladi.</p>
                </div>
                <NewWorkButton label="Tanlov uchun ish yaratish" forOffer={contest.id} className="border-transparent bg-studio-cta text-white hover:bg-studio-cta-hover" variant="secondary" />
              </section>
            )}
            <HeroBanner image="/media/hero/studio.webp" className="min-h-[236px]">
              <p className="eyebrow">Studio · AI</p>
              <h1 className="mt-3 text-[40px] leading-[1.1] md:text-[46px]">
                Xush kelibsiz, <em>{firstName}</em>
              </h1>
              <p className="mt-2 max-w-[470px] text-[15px] text-grey-1">Ijodiy studiyangiz — g&apos;oyadan tayyor kolleksiyagacha. AI yordamida yarating, rivojlantiring va ulashing.</p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <StartDrawingButton />
                <AiIdeaButton />
              </div>
              <div className="mt-5 max-w-[320px]">
                <p className="flex justify-between text-[12.5px] text-grey-1">
                  <span>Bugungi bepul renderlar</span>
                  <b className="text-ink">{credits} / 20</b>
                </p>
                <ProgressBar value={(credits / 20) * 100} className="mt-1.5" label="Bepul renderlar" />
              </div>
            </HeroBanner>

            <section aria-labelledby="tools-h">
              <SectionHeader id="tools-h" title="Studio vositalari" />
              <ToolCards />
            </section>

            <div className="grid items-stretch gap-5 lg:grid-cols-3">
              <section aria-labelledby="recent-h" className="ml-card min-w-0 p-5">
                <h2 id="recent-h" className="mb-5 flex items-center gap-2.5 text-[21px] leading-tight">
                  <Clock3 className="size-5 shrink-0 text-violet" strokeWidth={1.7} aria-hidden />
                  So&apos;nggi loyihalar
                </h2>
                {recent.length ? (
                  <div className="divide-y divide-line">
                    {recent.map((w) => (
                      <WorkCard key={w.id} work={w} href={studioHref(w)} compact={recent.length > 1} />
                    ))}
                  </div>
                ) : (
                  <EmptyState className="border-0 px-0 py-2" title="Hali loyiha yo'q" text="Birinchi eskizingizni yuklang yoki shablondan boshlab chizing." image="/media/studio/eskiz.webp" action={<StartDrawingButton size="md" />} />
                )}
              </section>

              <section aria-labelledby="works-h" className="ml-card flex min-w-0 flex-col p-5">
                <h2 id="works-h" className="mb-5 flex items-center gap-2.5 text-[21px] leading-tight">
                  <FolderOpen className="size-5 shrink-0 text-violet" strokeWidth={1.7} aria-hidden />
                  Mening ishlarim
                  <span className="sans ml-auto rounded-pill bg-violet-soft px-2.5 py-1 text-xs font-bold text-violet-2">{works.length}</span>
                </h2>
                <select
                  aria-label="Ishlar filtri"
                  className="mb-1 h-10 w-full cursor-pointer rounded-button border border-line bg-ivory px-3 text-[13px] font-semibold focus-visible:outline-violet"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as typeof filter)}
                >
                  {PROJECT_TABS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label} ({t.value === "all" ? works.length : works.filter((w) => w.status === t.value).length})
                    </option>
                  ))}
                </select>
                {shown.length ? (
                  <div className="max-h-48 divide-y divide-line overflow-y-auto">
                    {shown.map((w) => (
                      <WorkCard key={w.id} work={w} href={studioHref(w)} compact />
                    ))}
                  </div>
                ) : (
                  <p className="my-auto py-6 text-center text-sm text-grey-1">
                    {works.length ? "Bu filtrda ish yo'q" : "Hali ish yo'q. Birinchi eskizingizni yuklang."}
                  </p>
                )}
                <div className="mt-auto pt-4">
                  <StartDrawingButton label="Ish qo'shish" size="md" variant="secondary" className="w-full" />
                </div>
              </section>

              <section aria-labelledby="style-h" className="relative isolate min-w-0 overflow-hidden rounded-card bg-sage-2 p-5 pb-32 text-white">
                <Media src="/media/moodboard/2.webp" alt="" sizes="(max-width: 1023px) 90vw, 30vw" className="absolute inset-x-0 bottom-0 -z-10 h-44 [mask-image:linear-gradient(transparent,black_75%)]" />
                <h2 id="style-h" className="mb-5 flex items-center gap-2.5 text-[21px] leading-tight">
                  <Spark className="size-5" /> AI uslub xulosasi
                </h2>
                <p className="text-[14px] leading-relaxed">
                  {styles.length ? (
                    <>Dizaynlaringizda <b>&ldquo;{styles[0]}&rdquo;</b> uslubi yaqqol ko&apos;rinmoqda.</>
                  ) : (
                    "3 ta ishni AI render qiling — AI uslubingizni aniqlab, shu yerda xulosa beradi."
                  )}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(styles.length ? styles : ["Ikat", "Minimalizm", "Kundalik"]).slice(0, 4).map((s) => (
                    <span key={s} className="rounded-pill border border-white/25 bg-black/15 px-2.5 py-1 text-xs font-semibold capitalize">
                      {s}
                    </span>
                  ))}
                </div>
              </section>
            </div>

            <section aria-labelledby="learn-h">
              <SectionHeader id="learn-h" title="O'rganish" />
              <div className="stagger grid gap-4 md:grid-cols-3">
                {LESSONS.map((l, i) => (
                  <Link key={l.slug} href={`/learn/${l.slug}`} className="ml-card lift group flex overflow-hidden">
                    <Media src={`/media/process/${(i % 6) + 1}.webp`} alt="" className="w-24 shrink-0" sizes="96px" />
                    <span className="flex flex-col p-4">
                      <BookOpen className="size-5 text-violet" strokeWidth={1.6} aria-hidden />
                      <b className="mt-2 text-[14.5px]">{l.title}</b>
                      <span className="mt-1 line-clamp-2 flex-1 text-[12.5px] text-grey-1">{l.summary}</span>
                      <span className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-bold text-violet-2">
                        {l.minutes} daqiqa o&apos;qish <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.8} aria-hidden />
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        );
      }}
    </PageData>
  );
}

export function EditorPage() {
  return (
    <PageData name="editor" route="/studio/[workId]" ignore={["mode", "panel", "tool"]}>
      {({ detail }, sp) => (
        <>
          {/* Phones get a read-only view (stage 5 brings the phone editor); tablets and up get the studio */}
          <div className="p-6 md:hidden">
            <Link href="/studio" className="inline-flex items-center gap-1 text-[13px] font-semibold text-ink">
              <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden /> Studio
            </Link>
            <h1 className="mt-3 text-title2">{detail.title}</h1>
            <p className="mt-2 text-subhead text-muted">Chizish planshet va kompyuterda ishlaydi. Telefonda faqat ko&apos;rish mumkin.</p>
            {detail.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={detail.versions.find((v) => v.id === detail.current_version_id)?.image_url ?? detail.cover_url} alt={detail.title} className="mt-4 w-full rounded-card bg-canvas" />
            )}
          </div>
          <div className="hidden md:block">
            <Editor key={detail.id} initial={detail} startTool={sp.tool} startMode={sp.mode} startPanel={sp.panel} forOffer={sp.for_offer ?? null} />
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
    <article className="page-rise mx-auto w-full max-w-[720px] py-4">
      <title>{`${l.title} · Andoza`}</title>
      <Link href="/studio" className="inline-flex items-center gap-1 text-[13px] font-semibold text-violet-2">
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden /> Studio
      </Link>
      <p className="eyebrow mt-6">Dars · {l.minutes} daqiqa</p>
      <h1 className="mt-2 text-[40px] leading-tight">{l.title}</h1>
      <p className="mt-3 text-[16px] text-grey-1">{l.summary}</p>
      <Media src="/media/process/2.webp" alt="" className="kb mt-6 aspect-[21/9] rounded-card" sizes="720px" priority />
      {l.sections.map((s, i) => (
        <section key={s.heading} className="ml-card mt-5 p-6">
          <h2 className="text-[22px]">
            {i + 1}. {s.heading}
          </h2>
          <p className="mt-2 text-[15px] leading-7 text-grey-1">{s.body}</p>
        </section>
      ))}
    </article>
  );
}
