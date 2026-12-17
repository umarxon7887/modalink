"use client";
/** Signed-in home dashboard ("Bosh sahifa"): designer and business variants (docs/bosh-sahifa/TUZILMA.md). */
import { ArrowRight, Building2, Calendar, Check, Clock, Eye, Heart, LayoutGrid, MapPin, PenLine, Trophy, Upload, Users } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageData } from "@/components/page-data";
import { useNewProject } from "@/components/studio/home/new-project-dialog";
import { buttonVariants } from "@/components/ui/button-variants";
import { EmptyState, Face, Media, Spark } from "@/components/ui/ml";
import { formatUzs } from "@/lib/brief-parse";
import type { BusinessHome, DesignerHome } from "@/lib/home";
import { OFFER_TYPE_UZ, type OfferType } from "@/lib/schemas/platform";
import { cn, timeAgoUz } from "@/lib/utils";

const SW = 1.75;
const LAVENDER = "border-[#E4DAF6] bg-gradient-to-br from-[#F1EBFC] to-[#FBF9F5]";
const TYPE_TONE: Partial<Record<OfferType, string>> = { freelance: "bg-terracotta-soft text-terracotta-2", internship: "bg-sage-soft text-sage-2", contest: "bg-violet-soft text-violet-2" };
const MONTHS = ["YAN", "FEV", "MAR", "APR", "MAY", "IYN", "IYL", "AVG", "SEN", "OKT", "NOY", "DEK"];
const WEEKDAYS = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
const MONTHS_LONG = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? "Xayrli tun" : h < 12 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
}
const today = (d = new Date()) => `${WEEKDAYS[d.getDay()]}, ${d.getDate()}-${MONTHS_LONG[d.getMonth()]}`;
const delta = (now: number, prev: number) => (prev > 0 ? `${now >= prev ? "+" : ""}${Math.round(((now - prev) / prev) * 100)}%` : now > 0 ? `+${now}` : null);
const nf = (n: number) => n.toLocaleString("ru-RU").replace(/,/g, " ");

export function HomePage() {
  return <PageData name="home">{(d) => (d.kind === "business" ? <BusinessView d={d} /> : <DesignerView d={d} />)}</PageData>;
}

// ------------------------------------------------------------------ shared bits

function Card({ title, sub, href, linkLabel = "Hammasi", badge, className, children, ...rest }: { title?: ReactNode; sub?: ReactNode; href?: string; linkLabel?: string; badge?: ReactNode; className?: string; children: ReactNode } & React.HTMLAttributes<HTMLElement>) {
  return (
    <section className={cn("rounded-[20px] border border-line bg-white p-5 shadow-[0_1px_2px_#0000000a] md:px-[22px]", className)} {...rest}>
      {title ? (
        <div className="mb-4 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 className="serif text-[21px] leading-tight">{title}</h2>
          {badge}
          {sub ? <span className="text-[12.5px] text-grey-2">{sub}</span> : null}
          {href ? (
            <Link href={href} className="ml-auto inline-flex items-center gap-1 text-[12.5px] font-bold text-violet hover:text-violet-2">
              {linkLabel} <ArrowRight className="size-3.5" strokeWidth={SW} aria-hidden />
            </Link>
          ) : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

const AiTag = ({ children = "AI tanladi" }: { children?: ReactNode }) => (
  <span className="inline-flex items-center gap-1 rounded-[7px] bg-violet-soft px-2 py-[3px] text-[11px] font-extrabold text-violet">
    <Spark className="size-3" spin={false} /> {children}
  </span>
);

function Hello({ title, name, text, actions }: { title: string; name: string; text: ReactNode; actions: ReactNode }) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-5 pt-1">
      <div>
        <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-grey-2">{today()}</span>
        <h1 className="mt-1.5 text-[clamp(30px,4vw,42px)] leading-[1.1]">
          {title}, <em>{name}</em>
        </h1>
        <p className="mt-2 text-[15px] text-grey-1 [&_b]:text-ink">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2.5">{actions}</div>
    </section>
  );
}

function FairRow({ fair, line }: { fair: { slug: string; title: string; starts_at: string | null }; line: ReactNode }) {
  const d = fair.starts_at ? new Date(fair.starts_at) : null;
  return (
    <Link href={`/yarmarka/${fair.slug}`} className="mt-3.5 flex items-center gap-3 rounded-[14px] border border-[#ECE6F7] bg-white p-2.5 pr-3 hover:border-violet-line">
      <span className="grid h-[52px] w-12 shrink-0 place-content-center rounded-[10px] border border-line bg-ivory text-center text-[10px] font-extrabold tracking-[0.08em] text-terracotta">
        <b className="serif text-[21px] leading-none tracking-normal text-ink">{d ? String(d.getDate()).padStart(2, "0") : "—"}</b>
        {d ? MONTHS[d.getMonth()] : ""}
      </span>
      <span className="min-w-0">
        <b className="block truncate text-[13.5px]">{fair.title}</b>
        <span className="flex items-center gap-1 text-[12px] text-grey-1">{line}</span>
      </span>
    </Link>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const w = 300, h = 70;
  const mx = Math.max(...values, 1), mn = Math.min(...values, 0);
  const pts = values.map((v, i) => [(i * w) / (values.length - 1), h - 6 - ((v - mn) / (mx - mn || 1)) * (h - 14)]);
  const d = "M" + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="my-3 h-[78px] w-full" aria-hidden>
      <defs>
        <linearGradient id="home-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7654C4" stopOpacity=".22" />
          <stop offset="1" stopColor="#7654C4" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d} L${w},${h} L0,${h}Z`} fill="url(#home-spark)" />
      <path d={d} fill="none" stroke="#7654C4" strokeWidth="2.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx - 3} cy={ly} r="4" fill="#fff" stroke="#7654C4" strokeWidth="2.2" />
    </svg>
  );
}

// ------------------------------------------------------------------ designer

function DesignerView({ d }: { d: DesignerHome }) {
  const showNew = useNewProject((s) => s.show);
  const viewed = d.stats.orgs.length;
  return (
    <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-5 py-2 pb-8" data-testid="home-designer">
      <Hello
        title={greeting()}
        name={d.firstName}
        text={
          <>
            {d.offers.length ? <>Sizga <b>{d.offers.length} ta mos taklif</b> bor</> : <>Yangi takliflar hozircha yo&apos;q</>}
            {d.stats.views7 ? <>, ishlaringiz bu hafta <b>{nf(d.stats.views7)} marta</b> ko&apos;rildi.</> : "."}
          </>
        }
        actions={
          <>
            <Link href="/profil/ishlar" className={buttonVariants({ variant: "secondary", size: "md" })}><Upload className="size-4" strokeWidth={SW} aria-hidden /> Ish yuklash</Link>
            <button type="button" onClick={() => showNew()} className={buttonVariants({ variant: "secondary", size: "md" })}><PenLine className="size-4" strokeWidth={SW} aria-hidden /> Yangi eskiz</button>
            <Link href="/studio/goya" className={buttonVariants({ variant: "ai", size: "md" })}><Spark className="size-4" spin={false} /> AI bilan g&apos;oya</Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Davom ettiring" sub="Studio'dagi tugallanmagan ishlar" href="/studio">
          {d.drafts.length ? (
            <div className="grid gap-3.5 sm:grid-cols-3">
              {d.drafts.map((w) => (
                <Link key={w.id} href={`/studio/${w.id}`} className="lift group overflow-hidden rounded-2xl border border-line bg-ivory">
                  <div className="relative">
                    <Media src={w.cover_url} alt={w.title} className="aspect-[4/3.4]" sizes="(max-width: 640px) 90vw, 260px" />
                    <span className="absolute left-2.5 top-2.5 rounded-lg bg-white/90 px-2 py-[3px] text-[11px] font-extrabold text-violet-2">{w.label}</span>
                  </div>
                  <div className="px-3.5 pb-3.5 pt-3">
                    <b className="block truncate text-[14.5px]">{w.title}</b>
                    <p className="mb-2.5 mt-0.5 text-[12.5px] text-grey-1">{w.next}</p>
                    <div className="h-[5px] overflow-hidden rounded bg-ivory-2"><i className="block h-full bg-gradient-to-r from-[#A88BEB] to-violet" style={{ width: `${w.progress}%` }} /></div>
                    <div className="mt-2.5 flex items-center justify-between text-[12px] text-grey-2">
                      <span>{timeAgoUz(w.updated_at)}</span>
                      <span className="inline-flex items-center gap-1 font-bold text-ink">Davom etish <ArrowRight className="size-3.5" strokeWidth={SW} aria-hidden /></span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState title="Birinchi eskizingizni boshlang" text="Qo'lda chizing yoki AI bilan g'oya oling. Tugallanmagan ishlar shu yerda turadi." action={<button type="button" onClick={() => showNew()} className={buttonVariants({ variant: "dark", size: "md" })}>Chizishni boshlash</button>} />
          )}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-ivory px-4 py-3 text-[12.5px] font-semibold text-grey-1">
            <span className="inline-flex items-center gap-1.5"><Spark className="size-3.5 text-violet" spin={false} /> Bugungi AI renderlar</span>
            <b className="text-ink">{d.credits.limit - d.credits.left} / {d.credits.limit}</b>
            <div className="h-[5px] min-w-24 flex-1 overflow-hidden rounded bg-ivory-2"><i className="block h-full bg-gradient-to-r from-[#A88BEB] to-violet" style={{ width: `${((d.credits.limit - d.credits.left) / d.credits.limit) * 100}%` }} /></div>
            <span className="text-[11.5px] font-medium text-grey-2">Yangilanadi: ertaga 00:00</span>
          </div>
        </Card>

        <Card title="Profil kuchi" className={LAVENDER} data-testid="home-strength">
          <div className="relative mx-auto mb-3.5 size-[130px]">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="50" stroke="#E4DAF6" strokeWidth="10" fill="none" />
              <circle cx="60" cy="60" r="50" stroke="url(#home-ring)" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray="314" strokeDashoffset={314 - (314 * d.profile.strength) / 100} />
              <defs><linearGradient id="home-ring"><stop offset="0" stopColor="#A88BEB" /><stop offset="1" stopColor="#7654C4" /></linearGradient></defs>
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center">
              <b className="serif text-[30px] leading-none">{d.profile.strength}%</b>
              <span className="text-[11.5px] text-grey-2">to&apos;liq</span>
            </div>
          </div>
          <ul className="flex flex-col gap-2">
            {d.profile.checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className={cn("flex items-center gap-2.5 text-[13px]", c.done ? "text-grey-2 line-through" : "text-ink hover:text-violet-2")}>
                  <i className={cn("grid size-5 shrink-0 place-items-center rounded-full border-[1.5px]", c.done ? "border-sage bg-sage text-white" : "border-[#CFC4E6] bg-white")}>{c.done ? <Check className="size-3" strokeWidth={2.4} /> : null}</i>
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#E4DAF6] bg-white px-3 py-2 text-[12px] text-violet-2"><Spark className="mt-0.5 size-3.5 shrink-0" spin={false} /> To&apos;liq profillarni AI bizneslarga birinchi bo&apos;lib tavsiya qiladi</p>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Siz uchun takliflar" badge={<AiTag />} href="/takliflar" linkLabel="Barcha takliflar">
          {d.offers.length ? (
            <div className="flex flex-col gap-3">
              {d.offers.map((o) => (
                <div key={o.id} className="flex flex-col gap-3 rounded-2xl border border-line p-4 sm:flex-row sm:items-center">
                  <Face name={o.org?.name ?? "?"} src={o.org?.logo_url} size={50} className="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-bold text-grey-2">{o.org?.name}</span>
                      <span className={cn("rounded-md px-[7px] py-0.5 text-[10.5px] font-extrabold", TYPE_TONE[o.type as OfferType] ?? "bg-ivory-2 text-grey-1")}>{OFFER_TYPE_UZ[o.type as OfferType]}</span>
                    </div>
                    <b className="mt-0.5 block text-[15px]">{o.title}</b>
                    <div className="mt-0.5 flex flex-wrap gap-3.5 text-[12px] text-grey-1">
                      <span>{o.prize_uz ?? (o.budget_uzs ? formatUzs(o.budget_uzs) : "Kelishiladi")}</span>
                      {o.days_left != null ? <span className="inline-flex items-center gap-1"><Clock className="size-3.5" strokeWidth={SW} aria-hidden /> {o.days_left} kun qoldi</span> : null}
                    </div>
                    {o.why ? (
                      <p className="mt-2 flex items-start gap-1.5 rounded-[10px] border border-[#EDE5FB] bg-[#FAF7FF] px-2.5 py-1.5 text-[12px] text-grey-1"><Spark className="mt-0.5 size-3.5 shrink-0 text-violet" spin={false} /><span><b className="text-violet-2">Nega mos:</b> {o.why}</span></p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-3 sm:w-[118px] sm:flex-col">
                    <div className="text-center"><b className="serif block text-[26px] leading-none text-violet">{Math.round(o.score)}%</b><span className="text-[11px] text-grey-2">moslik</span></div>
                    <Link href={`/takliflar/${o.id}`} className={buttonVariants({ variant: "dark", size: "md" })}>Javob berish</Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="Mos takliflar hali yo'q" text="Profilni to'ldiring va ishlar qo'shing: AI sizga mos takliflarni shu yerga olib keladi." action={<Link href="/takliflar?tab=hammasi" className={buttonVariants({ variant: "secondary", size: "md" })}>Barcha takliflar</Link>} />
          )}
        </Card>

        <Card title="Arizalarim" href="/takliflar?tab=javoblar" linkLabel="Ochish">
          <div className="mb-4 grid grid-cols-4 gap-1.5">
            {d.applications.funnel.map((f, i) => (
              <div key={f.label} className={cn("rounded-xl px-1 py-3 text-center", i === 3 ? "bg-violet-soft text-violet" : "bg-ivory")}>
                <b className="serif block text-2xl leading-tight">{f.value}</b>
                <span className={cn("text-[11px] font-semibold", i === 3 ? "text-violet-2" : "text-grey-1")}>{f.label}</span>
              </div>
            ))}
          </div>
          {d.applications.recent.length ? (
            d.applications.recent.map((a) => (
              <Link key={a.id} href={`/takliflar/${a.offer_id}`} className="flex items-center gap-3 border-t border-line py-3 hover:bg-ivory/60">
                <span className={cn("size-[9px] shrink-0 rounded-full", a.stage === "selected" || a.stage === "interview" ? "bg-sage" : a.stage === "reviewed" ? "bg-violet" : a.stage === "rejected" ? "bg-terracotta" : "bg-line-2")} />
                <span className="min-w-0 flex-1"><b className="block truncate text-[13.5px]">{a.org}</b><span className="text-[12px] text-grey-1">{a.stage_uz}</span></span>
                <em className="shrink-0 text-[11.5px] not-italic text-grey-2">{timeAgoUz(a.created_at)}</em>
              </Link>
            ))
          ) : (
            <p className="border-t border-line pt-3 text-[13px] text-grey-1">Hali ariza yubormadingiz. Mos taklifga javob bering, holati shu yerda ko&apos;rinadi.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card title="Portfolio · 7 kun" href={`/d/${d.handle}`} linkLabel="Profil">
          <div className="grid grid-cols-3 gap-2">
            {[
              { icon: Eye, label: "Ko'rishlar", value: d.stats.views7, delta: delta(d.stats.views7, d.stats.viewsPrev) },
              { icon: Heart, label: "Saqlashlar", value: d.stats.saves7, delta: delta(d.stats.saves7, d.stats.savesPrev) },
              { icon: Users, label: "Kuzatuvchi", value: d.stats.followers, delta: null },
            ].map((k) => (
              <div key={k.label}>
                <span className="flex items-center gap-1 text-[11.5px] font-semibold text-grey-1"><k.icon className="size-3.5" strokeWidth={SW} aria-hidden /> {k.label}</span>
                <b className="serif block text-[26px] leading-tight">{nf(k.value)}</b>
                {k.delta ? <em className={cn("text-[11.5px] font-extrabold not-italic", k.delta.startsWith("-") ? "text-terracotta" : "text-sage")}>{k.delta}</em> : null}
              </div>
            ))}
          </div>
          <Sparkline values={d.stats.daily} />
          <div className="flex items-center gap-2.5 border-t border-line pt-3 text-[12.5px] text-grey-1">
            {viewed ? (
              <>
                <span className="flex">{d.stats.orgs.map((o, i) => <Face key={o.name} name={o.name} src={o.logo_url} size={28} className={cn("rounded-lg border-2 border-white", i && "-ml-2")} />)}</span>
                <span><b className="text-ink">{d.stats.orgs[0].name}</b>{d.stats.bizFollowers > 1 ? ` va yana ${d.stats.bizFollowers - 1} ta kompaniya` : ""} sizni kuzatmoqda</span>
              </>
            ) : (
              <span>Kompaniyalar sizni kuzatsa, shu yerda ko&apos;rinadi.</span>
            )}
          </div>
        </Card>

        {d.contest ? (
          <section className="overflow-hidden rounded-[20px] border border-line bg-white">
            <div className="relative">
              <Media src={d.contest.banner ?? "/media/hero/kirish-dizayner.webp"} alt="" className="h-[150px]" position="50% 25%" sizes="420px" />
              <span className="absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full bg-obsidian/80 px-2.5 py-1 text-[11.5px] font-bold text-white"><i className="size-[7px] rounded-full bg-[#5BD08A] shadow-[0_0_0_3px_#5bd08a40]" /> Faol tanlov</span>
            </div>
            <div className="px-5 pb-[18px] pt-4">
              <span className="text-[11.5px] font-bold text-grey-2">Hamjamiyat{d.contest.org ? ` · ${d.contest.org}` : ""}</span>
              <b className="serif mb-3 mt-0.5 block text-[19px] leading-snug">{d.contest.title}</b>
              <div className="mb-3.5 grid grid-cols-3 rounded-xl bg-ivory px-1 py-2.5 text-center">
                <div><b className="serif block text-[19px]">{d.contest.days_left ?? "—"}</b><span className="text-[11px] text-grey-1">kun qoldi</span></div>
                <div><b className="serif block text-[19px]">{d.contest.entries}</b><span className="text-[11px] text-grey-1">ishtirokchi</span></div>
                <div><b className="serif block truncate px-1 text-[19px]">{d.contest.prize ?? "—"}</b><span className="text-[11px] text-grey-1">mukofot</span></div>
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/hamjamiyat/tanlovlar/${d.contest.id}`} className={buttonVariants({ variant: "dark", size: "md" })}>{d.contest.applied ? "Tanlovni ko'rish" : "Ishtirok etish"}</Link>
                {d.room ? (
                  <Link href={`/hamjamiyat/xonalar/${d.room.slug}`} className="flex items-center gap-2 text-[11.5px] leading-tight text-grey-1 hover:text-ink"><i className="size-[7px] shrink-0 rounded-full bg-[#5BD08A] shadow-[0_0_0_3px_#5bd08a40]" />&ldquo;{d.room.title}&rdquo; xonasi · {d.room.members} kishi</Link>
                ) : null}
              </div>
            </div>
          </section>
        ) : (
          <Card title="Hamjamiyat" href="/hamjamiyat">
            <EmptyState title="Faol tanlov yo'q" text="Yangi tanlovlar e'lon qilinganda shu yerda chiqadi." icon={<Trophy className="size-5" strokeWidth={SW} />} className="border-0 bg-transparent" />
          </Card>
        )}

        <Card title="Xabarlar" href="/xabarlar" className="md:col-span-2 xl:col-span-1">
          <MailList mail={d.mail} />
          {d.fair ? <FairRow fair={d.fair} line={<><MapPin className="size-3" strokeWidth={SW} aria-hidden /> {d.fair.venue ?? "Yarmarka"}{d.fair.registration_open ? " · ro'yxat ochiq" : ""}</>} /> : null}
        </Card>
      </div>
    </div>
  );
}

function MailList({ mail }: { mail: DesignerHome["mail"] }) {
  if (!mail.items.length) return <p className="text-[13px] text-grey-1">Hali suhbatlar yo&apos;q.</p>;
  return (
    <div className="flex flex-col">
      {mail.items.map((m) => (
        <Link key={m.id} href={`/xabarlar/${m.id}`} className="flex items-center gap-3 border-b border-line py-2.5 hover:bg-ivory/60">
          <Face name={m.avatar_name} src={m.avatar_url} size={38} />
          <span className="min-w-0 flex-1"><b className="block truncate text-[13px]">{m.title}</b><span className="block truncate text-[12px] text-grey-1">{m.last ?? "—"}</span></span>
          <span className="flex shrink-0 flex-col items-end gap-1 text-[11px] text-grey-2">{m.last_at ? timeAgoUz(m.last_at) : ""}{m.unread ? <i className="size-2 rounded-full bg-violet" aria-label="o'qilmagan" /> : null}</span>
        </Link>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ business

const STAGE_COLORS = ["bg-violet", "bg-[#BCA6F2]", "bg-sage", "bg-terracotta"];
const STAGE_LABELS = ["Yangi", "Ko'rib chiqildi", "Suhbat", "Tanlandi"];

function BusinessView({ d }: { d: BusinessHome }) {
  if (!d.org)
    return (
      <div className="mx-auto w-full max-w-[640px] py-16">
        <EmptyState title="Kompaniya sahifangizni yarating" text="Takliflar e'lon qilish va dizaynerlarni topish uchun avval tashkilotni qo'shing." action={<Link href="/tashkilot/yangi" className={buttonVariants({ variant: "dark", size: "md" })}>Tashkilot qo&apos;shish</Link>} />
      </div>
    );
  const k = d.kpis;
  const kpis = [
    { icon: Building2, label: "Faol takliflar", value: k.active, sub: k.closingSoon ? `${k.closingSoon} tasi 3 kunda yopiladi` : "muddatlar yaqin emas", href: "/takliflar" },
    { icon: Users, label: "Yangi javoblar", value: k.fresh, sub: k.freshDay ? `+${k.freshDay} oxirgi kunda` : "ko'rib chiqilmagan", href: "/takliflar", hi: true },
    { icon: Calendar, label: "Suhbatlar", value: k.interviews, sub: k.unread ? `${k.unread} ta o'qilmagan xabar` : "barchasi o'qilgan", href: "/xabarlar" },
    { icon: Check, label: "Ishga olingan", value: k.selected, sub: `bu oy ${k.selectedMonth} ta`, href: "/takliflar" },
  ];
  return (
    <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-5 py-2 pb-8" data-testid="home-business">
      <Hello
        title="Xush kelibsiz"
        name={d.org.name}
        text={k.fresh ? <>Takliflaringizga <b>{k.fresh} ta yangi javob</b> keldi{d.recommended.length ? <>, AI yana <b>{d.recommended.length} ta mos dizayner</b> topdi</> : null}.</> : <>Yangi javoblar hozircha yo&apos;q. Katalogdan mos dizaynerlarni qidirib ko&apos;ring.</>}
        actions={
          <>
            <Link href="/katalog" className={buttonVariants({ variant: "secondary", size: "md" })}><LayoutGrid className="size-4" strokeWidth={SW} aria-hidden /> Katalogda izlash</Link>
            <Link href="/takliflar/yangi?tur=contest" className={buttonVariants({ variant: "secondary", size: "md" })}><Trophy className="size-4" strokeWidth={SW} aria-hidden /> Tanlov e&apos;lon qilish</Link>
            <Link href="/takliflar/yangi" className={buttonVariants({ variant: "ai", size: "md" })}><Spark className="size-4" spin={false} /> AI bilan taklif yozish</Link>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((x) => (
          <Link key={x.label} href={x.href} className={cn("lift rounded-[18px] border px-[18px] py-4", x.hi ? LAVENDER : "border-line bg-white")}>
            <span className={cn("flex items-center gap-1.5 text-[12.5px] font-semibold", x.hi ? "text-violet-2" : "text-grey-1")}><x.icon className="size-4" strokeWidth={SW} aria-hidden /> {x.label}</span>
            <b className="serif mt-1 block text-[34px] leading-tight">{x.value}</b>
            <em className={cn("text-[12px] not-italic", x.hi ? "text-violet" : "text-grey-2")}>{x.sub}</em>
          </Link>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title="Faol takliflaringiz"
          badge={<span className="hidden items-center gap-1.5 text-[11px] text-grey-2 md:flex">{STAGE_LABELS.map((l, i) => <span key={l} className="inline-flex items-center gap-1"><i className={cn("ml-1.5 size-[9px] rounded-[3px]", STAGE_COLORS[i])} />{l}</span>)}</span>}
          href="/takliflar"
          linkLabel="Barchasi"
        >
          {d.offers.length ? (
            <div className="flex flex-col">
              {d.offers.map((o, idx) => {
                const total = o.stages.reduce((s, n) => s + n, 0);
                return (
                  <div key={o.id} className={cn("grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[1.5fr_1.3fr_70px_80px_auto]", idx && "border-t border-line")}>
                    <div className="min-w-0"><b className="block truncate text-[14.5px]">{o.title}</b><span className={cn("mt-1 inline-block rounded-md px-[7px] py-0.5 text-[10.5px] font-extrabold", TYPE_TONE[o.type as OfferType] ?? "bg-ivory-2 text-grey-1")}>{OFFER_TYPE_UZ[o.type as OfferType]}</span></div>
                    <div className="col-span-2 flex h-2.5 gap-[3px] sm:col-span-1" title={STAGE_LABELS.map((l, i) => `${l}: ${o.stages[i]}`).join(", ")}>
                      {total ? o.stages.map((n, i) => (n ? <i key={i} className={cn("rounded", STAGE_COLORS[i])} style={{ flex: n }} /> : null)) : <i className="flex-1 rounded bg-ivory-2" />}
                    </div>
                    <span><b className="serif text-xl">{o.fresh}</b> <span className="text-[11px] font-semibold text-grey-2">yangi</span></span>
                    <span className="flex items-center gap-1 text-[12px] text-grey-1">{o.days_left != null ? <><Clock className="size-3.5" strokeWidth={SW} aria-hidden /> {o.days_left} kun</> : "—"}</span>
                    <Link href={`/takliflar/${o.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>Ko&apos;rish</Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState title="Faol taklif yo'q" text="Kimni qidirayotganingizni oddiy so'z bilan yozing: AI uni brief'ga aylantiradi va mos dizaynerlarni topadi." action={<Link href="/takliflar/yangi" className={buttonVariants({ variant: "ai", size: "md" })}><Spark className="size-4" spin={false} /> AI bilan taklif yozish</Link>} />
          )}
          {d.tip ? (
            <p className="mt-3.5 flex items-start gap-1.5 rounded-[10px] border border-[#EDE5FB] bg-[#FAF7FF] px-2.5 py-2 text-[12px] text-grey-1"><Spark className="mt-0.5 size-3.5 shrink-0 text-violet" spin={false} /><span><b className="text-violet-2">AI maslahati:</b> &ldquo;{d.tip.title}&rdquo; taklifiga budjet oralig&apos;ini qo&apos;shsangiz, dizaynerlar tezroq javob beradi.</span></p>
          ) : null}
        </Card>

        <Card title="Siz uchun dizaynerlar" badge={<AiTag>AI</AiTag>}>
          {d.recommended.length ? (
            <div className="flex flex-col">
              {d.recommended.map((r, i) => (
                <Link key={r.handle} href={`/d/${r.handle}`} className={cn("flex items-center gap-3 py-2.5 hover:bg-ivory/60", i && "border-t border-line")}>
                  <Face name={r.name} src={r.avatar_url} size={42} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[13.5px]">{r.name}</b>
                    <span className="block truncate text-[11.5px] text-grey-2">{[r.city, r.open ? "Ishga tayyor" : null].filter(Boolean).join(" · ") || r.offer}</span>
                    {r.why ? <span className="mt-0.5 flex items-start gap-1 text-[11.5px] text-violet-2"><Spark className="mt-0.5 size-3 shrink-0" spin={false} /><span className="line-clamp-2">{r.why}</span></span> : null}
                  </span>
                  <b className="serif shrink-0 text-xl text-violet">{Math.round(r.score)}%</b>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-grey-1">Taklif e&apos;lon qilganingizdan so&apos;ng AI mos dizaynerlarni shu yerda ko&apos;rsatadi.</p>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Yangi javoblar" sub="Ishlari bilan birga" href="/takliflar" linkLabel={`Hammasi (${k.fresh})`}>
          {d.responses.length ? (
            <div className="grid gap-3.5 sm:grid-cols-3">
              {d.responses.map((r) => (
                <div key={r.id} className="min-w-0 rounded-2xl border border-line p-3">
                  <div className="mb-2.5 flex items-center gap-2.5">
                    <Face name={r.designer?.name ?? "?"} src={r.designer?.avatar_url} size={36} />
                    <span className="min-w-0"><b className="block truncate text-[13.5px]">{r.designer?.name}</b><span className="block truncate text-[11.5px] text-grey-2">{r.offer} · {timeAgoUz(r.created_at)}</span></span>
                  </div>
                  <div className="grid h-[110px] grid-cols-3 gap-[5px]">
                    {[0, 1, 2].map((i) => <Media key={i} src={r.works[i]?.cover_url ?? null} alt={r.works[i]?.title ?? ""} className="h-full rounded-[9px]" sizes="120px" />)}
                  </div>
                  <Link href={`/takliflar/${r.offer_id}`} className={cn(buttonVariants({ variant: "dark", size: "sm" }), "mt-2.5 w-full")}>Javobni ko&apos;rish</Link>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-grey-1">Ko&apos;rib chiqilmagan javoblar yo&apos;q.</p>
          )}
        </Card>

        <Card title="Yarmarka va tanlovlar" className={LAVENDER}>
          {d.fair ? <FairRow fair={d.fair} line={<><MapPin className="size-3" strokeWidth={SW} aria-hidden /> {d.fair.registered ? "Stendingiz ro'yxatda" : "Hali ro'yxatdan o'tmagansiz"}</>} /> : null}
          {d.contests.map((c) => (
            <Link key={c.id} href={`/hamjamiyat/tanlovlar/${c.id}`} className="mt-3 flex items-center gap-3 rounded-[14px] border border-[#ECE6F7] bg-white p-3 hover:border-violet-line">
              <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-violet-soft text-violet"><Trophy className="size-[18px]" strokeWidth={SW} aria-hidden /></span>
              <span className="min-w-0"><b className="block truncate text-[13.5px]">{c.title}</b><span className="text-[12px] text-grey-1">{c.entries} ishtirokchi</span></span>
            </Link>
          ))}
          {!d.fair && !d.contests.length ? <p className="text-[13px] text-grey-1">Yaqin yarmarka yoki tanlovingiz yo&apos;q.</p> : null}
          {d.fair?.designers ? <p className="mt-4 flex items-start gap-2 rounded-[10px] border border-[#E4DAF6] bg-white px-3 py-2 text-[12px] text-violet-2"><Spark className="mt-0.5 size-3.5 shrink-0" spin={false} /> Yarmarkada {d.fair.designers} ta dizayner qatnashadi. Uchrashuv vaqtlarini oldindan belgilang.</p> : null}
        </Card>
      </div>
    </div>
  );
}
