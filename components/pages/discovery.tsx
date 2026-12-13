"use client";
/** Client views of the public discovery pages (data from lib/page-data/loaders.ts). Design v2: prototype 03, 04, 12. */
import { Bookmark, Briefcase, CalendarDays, Check, Eye, GraduationCap, Globe, Layers, Leaf, MapPin, MessageCircle, PenLine, Share2, Star, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ContactDialog } from "@/components/chat/contact-dialog";
import { DesignerCard } from "@/components/designer-card";
import { Katalog } from "@/components/katalog/katalog";
import { NewsForm } from "@/components/org/news-form";
import { OrgLogo } from "@/components/org/org-header";
import { PageData } from "@/components/page-data";
import { FollowButton, ShareAndPdf } from "@/components/profile/profile-actions";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { buttonVariants } from "@/components/ui/button-variants";
import { AIBox, Breadcrumbs, EmptyState, Face, LinkTabs, Media, Pill, ReadyPill, SectionHeader, Spark, StatTile } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import { ViewBeacon } from "@/components/work/view-beacon";
import { WorkTile } from "@/components/work-card";
import { apiFetch, siteUrl } from "@/lib/api-client";
import { formatUzs } from "@/lib/brief-parse";
import { contactHref } from "@/lib/contact";
import type { VersionDTO } from "@/lib/data/types";
import type { PageDataOf } from "@/lib/page-data/loaders";
import type { Tags } from "@/lib/schemas/analyze";
import { OFFER_TYPE_UZ, ORG_KIND_UZ } from "@/lib/schemas/platform";
import { cn, formatDate } from "@/lib/utils";
import { compact, workKind, workYear } from "@/lib/work-meta";

export function KatalogPage() {
  return (
    <PageData name="katalog">
      {(d, q) => <Katalog initial={d.initial} savedIds={d.savedIds} signedIn={d.signedIn} curated={d.curated} stats={d.stats} initialQuery={q.q ?? ""} />}
    </PageData>
  );
}

/** modalink.uz/{handle} (spec §4.3): the loader redirects to /d/{handle} or /t/{handle}. */
export function HandleLinkPage() {
  return <PageData name="handle-link" route="/[handle]">{() => null}</PageData>;
}

/** "Ipak yo'li nafasi" → ["Ipak ", "yo'li nafasi"]: the last words get the italic violet accent. */
export function splitAccent(title: string): [string, string] {
  const w = title.split(" ");
  if (w.length < 2) return ["", title];
  const n = w.length >= 4 ? 2 : 1;
  return [w.slice(0, -n).join(" ") + " ", w.slice(-n).join(" ")];
}

function ShareButton({ path }: { path: string }) {
  return (
    <button
      type="button"
      className={buttonVariants({ variant: "secondary", size: "md" })}
      onClick={async () => {
        await navigator.clipboard?.writeText(siteUrl(path)).catch(() => undefined);
        toast.success("Havola nusxalandi");
      }}
    >
      <Share2 className="size-4" strokeWidth={1.7} aria-hidden /> Ulashish
    </button>
  );
}

// ---------- /w/[slug] — prototype 03 "Ish sahifasi" ----------

const STEP: Record<string, string> = { sketch: "Eskiz", render: "AI render", variant: "Rang varianti", edit: "Cho'tka bilan tahrir", fabric: "Mato va print" };
const PROCESS = ["G'oya va ilhom", "Eskizlar", "Mato va rang", "AI render", "Prototip", "Yakuniy kolleksiya"];
const MATERIAL_IMG: Record<string, string> = { ipak: "/media/materials/ipak.webp", atlas: "/media/materials/atlas.webp", adras: "/media/materials/atlas.webp", ikat: "/media/materials/atlas.webp", paxta: "/media/materials/paxta.webp" };

function caption(v: VersionDTO): string {
  if (v.kind === "sketch") return "Dizaynerning qo'lda chizgan eskizi.";
  if (v.kind === "render") return v.prompt_uz ? `Eskizdan render: "${v.prompt_uz}".` : "Eskiz fotorealistik renderga aylantirildi.";
  if (v.kind === "variant") return `Rang palitrasi: ${v.params?.palette?.hex?.join(", ") ?? ""}.`;
  if (v.kind === "edit") return v.prompt_uz ? `Belgilangan joyga o'zgarish: "${v.prompt_uz}".` : "Belgilangan joy tahrirlandi.";
  return v.prompt_uz ? `Mato: ${v.prompt_uz}.` : "Mato almashtirildi.";
}

function SaveWork({ workId, initial, signedIn }: { workId: string; initial: boolean; signedIn: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <button
      type="button"
      aria-pressed={on}
      className={cn(buttonVariants({ variant: "secondary", size: "md" }), on && "border-violet-line bg-violet-soft text-violet-2")}
      onClick={async () => {
        if (!signedIn) return toast.info("Saqlash uchun kiring");
        setOn(!on);
        const res = await apiFetch("/api/saves", { method: on ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ work_id: workId }) });
        if (!res.ok) {
          setOn(on);
          toast.error("Saqlab bo'lmadi");
        } else if (!on) toast.success("Saqlandi");
      }}
    >
      <Bookmark className={cn("size-4", on && "fill-violet")} strokeWidth={1.7} aria-hidden /> {on ? "Saqlangan" : "Saqlash"}
    </button>
  );
}

export function WorkPage() {
  return <PageData name="work" route="/w/[slug]">{(d) => <WorkView {...d} />}</PageData>;
}

function WorkView({ work, owner, versions, more, similar, viewer, saved }: PageDataOf<"work">) {
  const byId = new Map(versions.map((v) => [v.id, v]));
  const cover = byId.get(work.cover_version_id ?? "");
  const story = work.story_version_ids.map((id) => byId.get(id)).filter((v): v is NonNullable<typeof v> => Boolean(v));
  const tags = work.tags_uz as Tags | null;
  const kind = workKind({ tags_uz: tags, story_version_ids: work.story_version_ids });
  const year = workYear({ published_at: work.published_at, created_at: work.created_at });
  const gallery = [
    ...(cover ? [{ src: cover.image_url, label: STEP[cover.kind] ?? "Ish" }] : []),
    ...story.filter((v) => v.id !== cover?.id).map((v) => ({ src: v.image_url, label: STEP[v.kind] })),
    ...more.map((m) => ({ src: m.cover_url ?? "", label: m.title })),
  ].filter((g) => g.src);
  const [idx, setIdx] = useState(0);
  const cur = gallery[idx] ?? gallery[0];
  const chips = tags ? tags.keywords.filter((k) => k !== kind).slice(0, 3) : [];
  const fabrics = tags?.fabric ?? [];
  const [lead, accent] = splitAccent(work.title);
  const contact = contactHref(owner?.contact_url);
  const advice = work.advice;
  const ready = owner?.open_to.some((o) => o === "freelance" || o === "fulltime");
  const matchPct = similar[0]?.score ?? 92;
  const check = <Check className="mt-0.5 size-4 shrink-0 text-violet" strokeWidth={2} aria-hidden />;

  return (
    <article className="page-rise flex flex-col gap-6">
      <title>{`${work.title} · ModaLink`}</title>
      <ViewBeacon workId={work.id} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs home items={[{ label: "Katalog", href: "/katalog" }, { label: "Ishlar", href: "/katalog" }, { label: `"${work.title}"` }]} />
        <div className="flex gap-2.5">
          <ShareButton path={typeof window === "undefined" ? "/" : window.location.pathname} />
          <SaveWork workId={work.id} initial={saved} signedIn={!!viewer} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_1fr] min-[1360px]:grid-cols-[340px_1fr_270px]">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-ivory-2">
            {cur && <Media key={cur.src} src={cur.src} alt={work.title} className="rise absolute inset-0" sizes="(max-width: 1024px) 100vw, 380px" priority position="center 20%" />}
            <Pill tone="white" className="absolute left-3 top-3">
              {kind} · {gallery.length} obraz
            </Pill>
            <Pill tone="dark" className="absolute bottom-3 left-3">
              {idx + 1} / {gallery.length}
            </Pill>
          </div>
          {gallery.length > 1 && (
            <div className="mt-2.5 grid grid-cols-6 gap-2">
              {gallery.slice(0, 5).map((g, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`${i + 1}-rasm: ${g.label}`}
                  aria-pressed={i === idx}
                  className={cn("relative aspect-square overflow-hidden rounded-[10px] ring-2 transition", i === idx ? "ring-violet" : "ring-transparent hover:ring-line-2")}
                >
                  <Media src={g.src} alt="" className="absolute inset-0" sizes="60px" />
                </button>
              ))}
              {gallery.length > 5 && (
                <button type="button" onClick={() => setIdx(5)} className="grid aspect-square place-items-center rounded-[10px] bg-ivory-2 text-[14px] font-bold text-grey-1">
                  +{gallery.length - 5}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <Pill key={c} tone="violet">
                #{c}
              </Pill>
            ))}
            <Pill>
              {kind} · {year}
            </Pill>
          </div>
          <h1 className="mt-4 text-[40px] leading-[1.05] md:text-[48px]">
            {lead}
            <em>{accent}</em>
          </h1>
          {tags && (
            <p className="serif mt-2 text-[18px] italic text-grey-1">
              {[tags.style.join(", "), tags.garment_type?.toLowerCase(), tags.season.join(", ")].filter(Boolean).join(" · ")}
            </p>
          )}
          {work.description && <p className="mt-4 max-w-[600px] text-[14.5px] leading-relaxed text-grey-1">{work.description}</p>}
          <dl className="mt-5 grid max-w-[600px] grid-cols-3 gap-4">
            <div className="flex gap-2.5">
              <Layers className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} aria-hidden />
              <div>
                <dt className="text-[13.5px] font-bold">{kind}</dt>
                <dd className="text-[12.5px] text-grey-1">{gallery.length} obraz</dd>
              </div>
            </div>
            <div className="flex gap-2.5">
              <CalendarDays className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} aria-hidden />
              <div>
                <dt className="text-[13.5px] font-bold">
                  {tags?.season[0] ? tags.season[0][0].toUpperCase() + tags.season[0].slice(1) : "Mavsum"} {year + 1}
                </dt>
                <dd className="text-[12.5px] text-grey-1">Mavsum</dd>
              </div>
            </div>
            <div className="flex gap-2.5">
              <Leaf className="mt-0.5 size-5 shrink-0" strokeWidth={1.6} aria-hidden />
              <div>
                <dt className="text-[13.5px] font-bold">Barqaror moda</dt>
                <dd className="text-[12.5px] text-grey-1">{fabrics.length ? fabrics.join(", ") : "Tabiiy materiallar"}</dd>
              </div>
            </div>
          </dl>

          <h2 className="mt-7 text-[22px]">Ish jarayoni: eskizdan tayyor mahsulotgacha</h2>
          <ol className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {PROCESS.map((p, i) => (
              <li key={p} className="text-center">
                <Media src={`/media/process/${i + 1}.webp`} alt={p} className="aspect-[3/5] rounded-[10px]" sizes="100px" />
                <span className="relative mx-auto my-2 block h-0.5 bg-violet-line">
                  <span className="absolute left-1/2 top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-violet" />
                </span>
                <span className="text-[12px] font-semibold leading-tight">
                  {i + 1}. {p}
                </span>
              </li>
            ))}
          </ol>
          {story.length > 1 && (
            <details className="mt-4 rounded-[14px] border border-line bg-white px-4 py-3">
              <summary className="cursor-pointer text-[13.5px] font-bold">Studio tarixi: {story.length} bosqich</summary>
              <ol className="mt-3 grid gap-3 sm:grid-cols-2">
                {story.map((v, i) => (
                  <li key={v.id} className="flex gap-3">
                    <Media src={v.image_url} alt={STEP[v.kind]} className="size-16 shrink-0 rounded-[10px]" sizes="64px" />
                    <span className="text-[12.5px]">
                      <b className="block">
                        {i + 1}. {STEP[v.kind]}
                      </b>
                      <span className="text-grey-1">{caption(v)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:col-span-2 lg:grid lg:grid-cols-2 min-[1360px]:col-span-1 min-[1360px]:flex">
          {owner && (
            <div className="ml-card lift flex flex-col items-center p-5 text-center">
              <Face name={owner.full_name} src={owner.avatar_url} size={76} />
              <Link href={`/d/${owner.handle}`} className="serif mt-3 text-[21px] hover:underline">
                {owner.full_name}
                {owner.verified && <span className="ml-1 text-[17px] text-violet">✓</span>}
              </Link>
              <p className="text-[12.5px] text-grey-1">{[owner.specialties?.[0], owner.city].filter(Boolean).join(" · ")}</p>
              {ready && <ReadyPill size="md" className="mt-2.5" />}
              <div className="mt-4 grid w-full grid-cols-3 gap-1">
                <StatTile value={owner.works} label="Ish" />
                <StatTile value={compact(owner.follower_count)} label="Kuzatuvchi" />
                <StatTile value={`${matchPct}%`} label="Moslik" />
              </div>
              <Link href={`/d/${owner.handle}`} className={cn(buttonVariants({ variant: "secondary", size: "md" }), "mt-4 w-full")}>
                Profilni ko&apos;rish →
              </Link>
            </div>
          )}
          <div className="on-dark rounded-card bg-obsidian p-5 text-white">
            <p className="serif text-[22px] leading-tight">Hamkorlik qilmoqchimisiz?</p>
            <p className="mt-2 text-[12.5px] text-[#B5AFA6]">Shu loyiha asosida taklif yuboring — AI brifni tayyorlab beradi.</p>
            <Link href={viewer?.role === "business" ? "/takliflar/yangi" : "/kirish?rol=biznes&next=/takliflar/yangi"} className={cn(buttonVariants({ variant: "primary", size: "md" }), "mt-4 w-full")}>
              Hamkorlik taklifi →
            </Link>
            <div className="mt-2.5 grid grid-cols-2 gap-2 [&_button]:w-full">
              {owner && <ContactDialog toProfileId={owner.id} toName={owner.full_name} viewerRole={viewer?.role ?? null} label="Xabar" size="md" />}
              {contact ? (
                <a href={contact} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "on-dark", size: "md" })}>
                  <MessageCircle className="size-4" strokeWidth={1.7} aria-hidden /> Telegram
                </a>
              ) : (
                <Link href="/yarmarka" className={buttonVariants({ variant: "on-dark", size: "md" })}>
                  <CalendarDays className="size-4" strokeWidth={1.7} aria-hidden /> Uchrashuv
                </Link>
              )}
            </div>
          </div>
        </aside>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="ml-card lift p-5">
          <h3 className="flex items-center gap-2 text-[18px]">
            <Eye className="size-5" strokeWidth={1.6} aria-hidden /> Konsept
          </h3>
          <p className="mt-3 text-[13.5px] leading-relaxed text-grey-1">{work.description ?? "An'ana va zamonaviylik o'rtasidagi muloqot: erkin siluetlar va kundalik hayotga mos nafis kroylar."}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {[...(tags?.occasion ?? []), ...(tags?.style ?? [])].slice(0, 3).map((t) => (
              <Pill key={t}>{t[0].toUpperCase() + t.slice(1)}</Pill>
            ))}
          </div>
        </div>
        <div className="ml-card lift p-5">
          <h3 className="flex items-center gap-2 text-[18px]">
            <Layers className="size-5" strokeWidth={1.6} aria-hidden /> Materiallar
          </h3>
          <ul className="mt-3 space-y-3">
            {(fabrics.length ? fabrics : ["Ipak", "Paxta"]).slice(0, 3).map((f) => (
              <li key={f} className="flex items-center gap-3">
                <Media src={MATERIAL_IMG[f.toLowerCase()] ?? "/media/materials/paxta.webp"} alt="" className="h-9 w-12 shrink-0 rounded-lg" sizes="48px" />
                <span>
                  <b className="block text-[13.5px]">{f}</b>
                  <span className="text-[12px] text-grey-1">{f.toLowerCase() === "ipak" ? "Yumshoq, nafas oluvchi" : f.toLowerCase() === "paxta" ? "Qulay va barqaror" : "Qo'lda to'qilgan, Marg'ilon"}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <AIBox title="AI tahlili" right={<Pill tone="white" size="sm">ModaLink AI</Pill>}>
          <ul className="mt-3 space-y-2 text-[13.5px]">
            <li className="flex gap-2">
              {check}
              <span>
                <b>Uslub:</b> {tags?.style.join(", ") || "zamonaviy"}, {kind.toLowerCase()}
              </span>
            </li>
            {advice?.business_fit[0] && (
              <li className="flex gap-2">
                {check}
                <span>
                  <b>Bozor mosligi:</b> {advice.business_fit[0]}
                </span>
              </li>
            )}
            {advice?.strengths[0] && (
              <li className="flex gap-2">
                {check}
                <span>
                  <b>Kuchli tomoni:</b> {advice.strengths[0]}
                </span>
              </li>
            )}
            {advice?.improvements[0] && (
              <li className="flex gap-2">
                {check}
                <span>
                  <b>Tavsiya:</b> {advice.improvements[0]}
                </span>
              </li>
            )}
          </ul>
        </AIBox>
      </div>

      {more.length > 0 && owner && (
        <section>
          <SectionHeader title={`${owner.full_name}ning boshqa ishlari`} href={`/d/${owner.handle}?tab=ishlar`} />
          <div className="stagger grid grid-cols-2 gap-4 xl:grid-cols-4">
            {more.map((w) => (
              <WorkTile key={w.id} work={w} showDesigner={false} />
            ))}
          </div>
        </section>
      )}
      {similar.length > 0 && (
        <section>
          <SectionHeader
            title={
              <span className="inline-flex items-center gap-2">
                <Spark className="size-5 text-violet" /> O&apos;xshash ishlar
              </span>
            }
            href="/katalog"
          />
          <div className="stagger grid grid-cols-2 gap-4 xl:grid-cols-4">
            {similar.map((w) => (
              <WorkTile key={w.id} work={w} />
            ))}
          </div>
        </section>
      )}
      <p className="text-center text-[12.5px] text-grey-2">ModaLink Studio&apos;da yaratilgan</p>
    </article>
  );
}

// ---------- /d/[handle] — prototype 04 "Profil" ----------

const OPEN_BADGE: Record<string, string> = { freelance: "Frilansga ochiq", internship: "Amaliyotga ochiq", fulltime: "Doimiy ishga ochiq", contest: "Tanlovlarga ochiq" };
const SERVICE_ICONS = [PenLine, Layers, Eye];

export function DesignerPage() {
  return <PageData name="designer" route="/d/[handle]">{(d) => <DesignerView {...d} />}</PageData>;
}

function DesignerView({ profile, tab, viewer, works, followed, selectedCount, collabOffers, similar, editOpen }: PageDataOf<"designer">) {
  const isOwner = viewer?.id === profile.id;
  const favorite = works.find((w) => w.id === profile.favorite_work_id) ?? null;
  const summary = profile.style_summary;
  const contact = contactHref(profile.contact_url);
  const services = profile.services ?? [];
  const verified = (profile.badges ?? []).includes("verified");
  const ready = profile.open_to.some((o) => o === "freelance" || o === "fulltime");
  const firstName = profile.full_name.split(" ")[0];
  const top = summary?.styles[0];
  const picks = [...works].sort((a, b) => b.likes_count - a.likes_count).slice(0, 3);
  const skills = (profile.specialties ?? []).slice(1);
  const TABS = [
    { key: "umumiy", label: "Umumiy" },
    { key: "ishlar", label: "Ishlar", count: works.length },
    { key: "xizmatlar", label: "Xizmatlar" },
    { key: "tajriba", label: "Tajriba" },
    { key: "hamkorliklar", label: "Hamkorliklar", count: selectedCount || undefined },
  ];

  const summaryCard = summary && summary.styles.length > 0 && (
    <AIBox title="AI uslub xulosasi" right={top ? <Pill tone="white" size="sm">{top.share}% moslik</Pill> : null} data-testid="style-summary">
      <p className="mt-2.5 text-[13.5px] leading-relaxed">
        {firstName}ning uslubi — <b>{top?.name}</b>
        {summary.styles.length > 1 ? `, ${summary.styles.slice(1).map((s) => s.name).join(", ")}` : ""}: portfoliodagi {works.length} ta ish asosida.
      </p>
      <p className="mt-1.5 text-[13px] font-semibold capitalize text-violet-2">{summary.styles.map((s) => `${s.name} ${s.share}%`).join(" · ")}</p>
      <div className="mt-2.5 flex h-1.5 overflow-hidden rounded-full bg-white" aria-hidden>
        {summary.styles.map((s, i) => (
          <span key={s.name} style={{ width: `${s.share}%`, opacity: 1 - i * 0.3 }} className="bar-grow bg-violet" />
        ))}
      </div>
      {summary.palette.length > 0 && (
        <div className="mt-3 flex items-center gap-1.5">
          <span className="mr-1 text-[12px] text-grey-1">Palitra:</span>
          {summary.palette.map((h) => (
            <span key={h} title={h} className="size-5 rounded-full border-2 border-white shadow-card" style={{ background: h }} />
          ))}
        </div>
      )}
    </AIBox>
  );
  const servicesCard = (
    <div className="ml-card p-5" data-testid="services">
      <h3 className="text-[17px]">Xizmatlar</h3>
      {services.length ? (
        <ul className="mt-3 space-y-3.5">
          {services.map((s, i) => {
            const Icon = SERVICE_ICONS[i % 3];
            return (
              <li key={i} className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-ivory-2">
                  <Icon className="size-4" strokeWidth={1.7} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[13.5px]">{s.title_uz}</b>
                  <span className="text-[12px] text-grey-1">{s.days ? `${s.days} kun` : "Muddat kelishiladi"}</span>
                </span>
                <span className="shrink-0 text-right text-[12.5px] font-bold text-terracotta-2">
                  {s.price_from != null ? formatUzs(s.price_from) : ""}
                  {s.price_to != null && s.price_to !== s.price_from ? ` – ${formatUzs(s.price_to)}` : ""}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-[13.5px] text-grey-1">{isOwner ? "Xizmat qo'shing — bizneslar narx va muddatni darhol ko'radi." : "Xizmatlar ko'rsatilmagan."}</p>
      )}
    </div>
  );
  const skillsCard = (
    <div className="ml-card p-5">
      <h3 className="text-[17px]">Ko&apos;nikmalar</h3>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {(skills.length ? skills : ["Eskiz", "Kolleksiya dizayni"]).map((s) => (
          <Pill key={s}>{s}</Pill>
        ))}
      </div>
    </div>
  );
  const educationCard = (
    <div className="ml-card p-5">
      <h3 className="flex items-center gap-2 text-[17px]">
        <GraduationCap className="size-5" strokeWidth={1.6} aria-hidden /> Ta&apos;lim va tajriba
      </h3>
      <p className="mt-2 whitespace-pre-line text-[13.5px] text-grey-1">{profile.education_uz ?? [profile.school, profile.grad_year ? `${profile.grad_year}-yil bitiruvchisi` : null].filter(Boolean).join(", ")}</p>
    </div>
  );
  const allWorks = works.length ? (
    <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-4">
      {works.map((w) => (
        <WorkTile key={w.id} work={w} showDesigner={false} />
      ))}
    </div>
  ) : (
    <EmptyState
      title="Hali nashr qilingan ish yo'q"
      text={isOwner ? "Studio'da birinchi ishingizni yarating — eskizdan AI renderga bir necha daqiqada." : "Dizayner tez orada ishlarini joylaydi."}
      action={
        isOwner ? (
          <Link href="/studio" className={buttonVariants({ variant: "primary" })}>
            Studio&apos;ni ochish
          </Link>
        ) : undefined
      }
    />
  );

  return (
    <div className="page-rise flex flex-col gap-6">
      <title>{`${profile.full_name} · ModaLink`}</title>
      <section className="relative isolate overflow-hidden rounded-card border border-line bg-white">
        <div className="kb absolute inset-y-0 left-[28%] right-0 -z-10">
          <Media src="/media/hero/profil-banner.webp" alt="" className="h-full w-full" sizes="75vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-white from-30% via-white/85 to-white/0" aria-hidden />
        {profile.favorite_quote && <p className="serif absolute right-7 top-7 hidden max-w-[320px] text-right text-[20px] italic leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,.5)] xl:block">{profile.favorite_quote}</p>}
        <div className="flex flex-wrap items-center gap-6 p-6">
          <span className="rounded-[18px] border-4 border-white shadow-lift">
            <Face name={profile.full_name} src={profile.avatar_url} size={140} className="!rounded-[14px]" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[38px] leading-tight md:text-[44px]">
              {profile.full_name}
              {verified && (
                <span className="ml-2 align-middle text-[26px] text-violet" aria-label="Tasdiqlangan">
                  ✓
                </span>
              )}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-[14px] text-grey-1">
              {profile.specialties?.[0] && <span>{profile.specialties[0]}</span>}
              {profile.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" strokeWidth={1.7} aria-hidden /> {profile.city}, O&apos;zbekiston
                </span>
              )}
              {profile.school && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="size-3.5" strokeWidth={1.7} aria-hidden /> {profile.school}
                  {profile.grad_year ? `, ${profile.grad_year}` : ""}
                </span>
              )}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Pill tone="violet">Dizayner</Pill>
              {ready && <ReadyPill size="md" />}
              {top && (
                <Pill tone="line" className="capitalize">
                  {top.name}
                </Pill>
              )}
              {profile.open_to
                .filter((o) => !(ready && (o === "freelance" || o === "fulltime")))
                .map((o) => (
                  <Pill key={o} tone="line">
                    {OPEN_BADGE[o] ?? o}
                  </Pill>
                ))}
              {profile.badges?.includes("contest_winner") && (
                <span className="inline-flex h-[26px] items-center gap-1 rounded-pill bg-obsidian px-2.5 text-[12px] font-bold text-white" data-testid="winner-badge">
                  <Trophy className="size-3.5" strokeWidth={1.75} aria-hidden /> Tanlov g&apos;olibi
                </span>
              )}
            </div>
            <div className="mt-3">
              <ShareAndPdf handle={profile.handle} />
            </div>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex flex-wrap gap-x-10 gap-y-3">
          <StatTile value={works.length} label="Loyiha" />
          <StatTile value={selectedCount} label="Hamkor biznes" />
          <StatTile value={compact(profile.follower_count ?? 0)} label="Kuzatuvchilar" />
          <StatTile value={`${top?.share ?? 0}%`} label="AI moslik" />
        </div>
        <div className="no-print flex flex-wrap gap-2.5">
          {isOwner ? (
            <ProfileEditor
              autoOpen={editOpen}
              initial={{ services, favorite_work_id: profile.favorite_work_id ?? null, favorite_quote: profile.favorite_quote ?? null, education_uz: profile.education_uz ?? null, open_to: profile.open_to }}
              works={works.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url }))}
            />
          ) : (
            <>
              <FollowButton profileId={profile.id} initial={followed} signedIn={!!viewer} />
              {contact && (
                <a href={contact} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "secondary", size: "lg" })}>
                  <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> Telegram
                </a>
              )}
              <ContactDialog toProfileId={profile.id} toName={profile.full_name} viewerRole={viewer?.role ?? null} />
              {viewer?.role === "business" && (
                <Link href="/takliflar/yangi" className={buttonVariants({ variant: "primary", size: "lg" })}>
                  <Briefcase className="size-4" strokeWidth={1.7} aria-hidden /> Hamkorlik taklifi
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      <LinkTabs label="Profil bo'limlari" active={tab} items={TABS.map((t) => ({ ...t, href: `/d/${profile.handle}?tab=${t.key}` }))} className="no-print" />

      {tab === "umumiy" && (
        <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
          <aside className="stagger flex flex-col gap-4">
            {summaryCard}
            {servicesCard}
            {skillsCard}
            {favorite && (
              <div className="ml-card lift overflow-hidden" data-testid="favorite-work">
                <Link href={`/w/${favorite.slug}`} aria-label={favorite.title} className="zoom-img block">
                  <Media src={favorite.cover_url} alt="" className="aspect-[4/3]" sizes="360px" />
                </Link>
                <div className="p-5">
                  <h3 className="text-[16px]">Mening sevimli ishim</h3>
                  <p className="text-[12.5px] text-grey-1">{favorite.title}</p>
                  {profile.favorite_quote && <blockquote className="serif mt-2 border-l-2 border-violet pl-3 text-[15px] italic">&ldquo;{profile.favorite_quote}&rdquo;</blockquote>}
                </div>
              </div>
            )}
          </aside>
          <section className="flex min-w-0 flex-col gap-6">
            <div>
              <SectionHeader title="Tanlangan ishlar" href={`/d/${profile.handle}?tab=ishlar`} action={`Barchasi (${works.length})`} />
              {picks.length ? (
                <div className="grid h-[480px] grid-cols-[1.25fr_1fr_1fr] gap-3">
                  {picks.map((w) => (
                    <Link key={w.id} href={`/w/${w.slug}`} className="zoom-img group relative overflow-hidden rounded-card">
                      <Media src={w.cover_url} alt={w.title} className="absolute inset-0" sizes="400px" position="center 25%" />
                      <span className="absolute inset-0 bg-gradient-to-b from-transparent from-50% to-black/65" aria-hidden />
                      <span className="absolute inset-x-4 bottom-4 text-white">
                        <span className="serif block text-[22px] leading-tight">{w.title}</span>
                        <span className="text-[12px] text-white/80">
                          {workKind(w)} · {workYear(w)}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                allWorks
              )}
            </div>
            {works.length > 0 && (
              <div>
                <SectionHeader title="Barcha ishlar" action={<span className="text-[13px] text-grey-1">{works.length} ta</span>} />
                {allWorks}
              </div>
            )}
            {similar.length > 0 && (
              <div>
                <SectionHeader
                  title={
                    <span className="inline-flex items-center gap-2">
                      <Spark className="size-5 text-violet" /> O&apos;xshash dizaynerlar
                    </span>
                  }
                  href="/katalog"
                />
                <div className="stagger grid gap-4 md:grid-cols-3">
                  {similar.map((s) => (
                    <DesignerCard key={s.designer.id} d={s.designer} works={s.works} score={s.score} testId="similar-designer" />
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
      {tab === "ishlar" && allWorks}
      {tab === "xizmatlar" && (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {servicesCard}
          {summaryCard}
        </div>
      )}
      {tab === "tajriba" && (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {educationCard}
          {skillsCard}
        </div>
      )}
      {tab === "hamkorliklar" &&
        (collabOffers.length ? (
          <ul className="stagger grid gap-3 md:grid-cols-2">
            {collabOffers.map((o) => (
              <li key={o.id} className="ml-card lift flex items-center gap-3 p-4">
                {o.org && <OrgLogo org={o.org} size={44} />}
                <span className="min-w-0">
                  <b className="block truncate text-[14px]">{o.title_uz}</b>
                  {o.org && (
                    <Link href={`/t/${o.org.slug}`} className="text-[12.5px] font-semibold text-violet-2">
                      {o.org.name}
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Hozircha hamkorliklar yo'q" text="Bizneslar bilan tanlangan loyihalar shu yerda ko'rinadi." icon={<Briefcase className="size-5" strokeWidth={1.7} />} />
        ))}
    </div>
  );
}

// ---------- /t/[slug] — prototype 12 "Kompaniya" ----------

const daysLeft = (iso: string | null) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400_000)) : null);

export function OrgPage() {
  return <PageData name="org" route="/t/[slug]">{(d) => <OrgView {...d} />}</PageData>;
}

function OrgView({ org, news, isMember, viewer, ownerId, followed, followers, offers, team, collabs, stats }: PageDataOf<"org">) {
  const [tab, setTab] = useState("umumiy");
  const open = offers.filter((o) => o.status === "open");
  const tabs = [
    { key: "umumiy", label: "Umumiy" },
    { key: "takliflar", label: "Ochiq takliflar", count: open.length },
    { key: "hamkorliklar", label: "Hamkorliklar", count: collabs.length },
    { key: "jamoa", label: "Jamoa" },
    { key: "yangiliklar", label: "Yangiliklar", count: news.length || undefined },
  ];
  const offerList = (
    <ul className="space-y-2">
      {open.map((o) => {
        const d = daysLeft(o.deadline);
        return (
          <li key={o.id}>
            <Link href={`/takliflar/${o.id}`} className="group flex items-center gap-3 rounded-[12px] p-1.5 transition-colors hover:bg-ivory">
              <span className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-violet-soft text-violet">
                <Briefcase className="size-5" strokeWidth={1.6} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[13.5px] group-hover:underline">{o.title_uz}</b>
                <span className="text-[12px] text-grey-1">
                  {OFFER_TYPE_UZ[o.type]} · {o.budget_uzs ? formatUzs(o.budget_uzs) : "Kelishiladi"}
                </span>
              </span>
              {d != null && (
                <Pill tone="terracotta" size="sm">
                  {d} kun
                </Pill>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
  const collabGrid = collabs.length ? (
    <div className="stagger grid gap-4 md:grid-cols-3">
      {collabs.map((c) => (
        <Link key={c.id} href={`/w/${c.work.slug}`} className="ml-card lift block overflow-hidden">
          <div className="zoom-img">
            <Media src={c.work.cover_url} alt={c.title} className="aspect-[16/10]" sizes="33vw" position="center 25%" />
          </div>
          <div className="p-4">
            <b className="block truncate text-[14px]">&ldquo;{c.title}&rdquo;</b>
            <span className="mt-1.5 flex items-center gap-1.5 text-[12.5px] text-grey-1">
              <Face name={c.designer.full_name} src={c.designer.avatar_url} size={20} /> {workYear(c.work)} · {c.designer.full_name}
            </span>
          </div>
        </Link>
      ))}
    </div>
  ) : (
    <EmptyState title="Hamkorliklar tez orada" text="Tanlangan dizaynerlar bilan loyihalar shu yerda ko'rinadi." icon={<Users className="size-5" strokeWidth={1.7} />} />
  );
  const teamCard = (
    <div className="ml-card p-5">
      <h3 className="text-[17px]">Jamoa</h3>
      <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
        {team.map((t) => (
          <li key={t.id} className="flex flex-col items-center">
            <Face name={t.full_name} src={t.avatar_url} size={52} />
            <b className="mt-2 text-[12.5px]">
              {t.full_name.split(" ")[0]} {t.full_name.split(" ")[1]?.[0] ?? ""}.
            </b>
            {t.title && <span className="text-[11.5px] text-grey-1">{t.title}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
  const newsCard = (
    <div className="ml-card flex flex-col gap-4 p-5">
      <h3 className="text-[17px]">Yangiliklar</h3>
      {news.length ? (
        <ul className="space-y-3">
          {news.map((n) => (
            <li key={n.id} className="border-l-2 border-violet-line pl-3">
              <p className="text-[12px] text-grey-2">{formatDate(n.published_on)}</p>
              <p className="text-[13.5px]">{n.body_uz}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[13.5px] text-grey-1">Yangiliklar yo&apos;q.</p>
      )}
      {isMember && <NewsForm orgId={org.id} />}
    </div>
  );

  return (
    <div className="page-rise flex flex-col gap-6">
      <title>{`${org.name} · ModaLink`}</title>
      <section className="on-dark relative isolate overflow-hidden rounded-card bg-obsidian text-white">
        <div className="kb absolute inset-y-0 left-[30%] right-0 -z-10">
          <Media src="/media/hero/kompaniya.webp" alt="" className="h-full w-full" sizes="75vw" priority />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-obsidian from-25% via-obsidian/80 to-obsidian/10" aria-hidden />
        <div className="flex flex-wrap items-start gap-6 p-6 md:p-8">
          <span className="grid place-items-center rounded-[22px] border border-white/15 bg-white/5 p-3">
            <OrgLogo org={org} size={96} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[40px] leading-tight md:text-[48px]">{org.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[14px] text-white/85">
              {org.verified && <Pill tone="violet" size="sm">✓ Tasdiqlangan biznes</Pill>}
              {ORG_KIND_UZ[org.kind]} · O&apos;zbekiston{org.city ? `, ${org.city}` : ""}
              {org.founded_year ? ` · ${org.founded_year}-yildan` : ""}
            </p>
            {org.description_uz && <p className="mt-3 max-w-[560px] text-[13.5px] leading-relaxed text-[#B5AFA6]">{org.description_uz}</p>}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-2.5 px-6 pb-6 md:px-8">
          {!isMember ? (
            <>
              <FollowButton orgId={org.id} initial={followed} signedIn={!!viewer} />
              {ownerId && <ContactDialog toProfileId={ownerId} toName={org.name} viewerRole={viewer?.role ?? null} label="Xabar yozish" />}
            </>
          ) : (
            <Link href="/takliflar/yangi" className={buttonVariants({ variant: "primary", size: "lg" })}>
              <Spark className="size-4" /> Yangi taklif
            </Link>
          )}
        </div>
      </section>

      <LinkTabs label="Kompaniya bo'limlari" active={tab} items={tabs.map((t) => ({ ...t, onClick: () => setTab(t.key) }))} />

      {tab === "umumiy" && (
        <div className="grid items-start gap-5 xl:grid-cols-[1fr_330px]">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
              <div className="ml-card p-5">
                <h3 className="text-[17px]">Kompaniya haqida</h3>
                {org.looking_for_uz && (
                  <p className="mt-2 text-[13.5px] leading-relaxed text-grey-1">
                    <b className="text-ink">Qanday dizaynerlarni qidiramiz: </b>
                    {org.looking_for_uz}
                  </p>
                )}
                <ul className="mt-4 space-y-2.5 text-[13.5px]">
                  {org.founded_year && (
                    <li className="flex items-center gap-2.5">
                      <CalendarDays className="size-4 text-grey-1" strokeWidth={1.7} aria-hidden /> {org.founded_year}-yilda tashkil topgan
                    </li>
                  )}
                  {org.size && (
                    <li className="flex items-center gap-2.5">
                      <Users className="size-4 text-grey-1" strokeWidth={1.7} aria-hidden /> {org.size} nafar xodim
                    </li>
                  )}
                  {org.city && (
                    <li className="flex items-center gap-2.5">
                      <MapPin className="size-4 text-grey-1" strokeWidth={1.7} aria-hidden /> {org.city}, O&apos;zbekiston
                    </li>
                  )}
                  {org.website && (
                    <li className="flex items-center gap-2.5">
                      <Globe className="size-4 text-grey-1" strokeWidth={1.7} aria-hidden /> {org.website.replace(/^https?:\/\//, "")}
                    </li>
                  )}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <StatTile card value={stats.applications} label="Kelgan arizalar" icon={<Briefcase className="size-5" strokeWidth={1.6} />} />
                <StatTile card value={stats.designersWorked} label="Hamkor dizaynerlar" icon={<Users className="size-5" strokeWidth={1.6} />} />
                <StatTile card value={followers} label="Kuzatuvchilar" icon={<Star className="size-5" strokeWidth={1.6} />} />
                <StatTile card value={open.length} label="Ochiq takliflar" icon={<Layers className="size-5" strokeWidth={1.6} />} />
              </div>
            </div>
            <section>
              <SectionHeader title="So'nggi hamkorliklar" />
              {collabGrid}
            </section>
            {newsCard}
          </div>
          <aside className="flex flex-col gap-4">
            <div className="ml-card p-5">
              <div className="mb-3 flex items-baseline justify-between">
                <h3 className="text-[17px]">
                  Ochiq takliflar <span className="ml-1 text-grey-2">{open.length}</span>
                </h3>
                <button type="button" onClick={() => setTab("takliflar")} className="text-[12.5px] font-bold text-violet-2 hover:underline">
                  Barchasi →
                </button>
              </div>
              {open.length ? offerList : <p className="text-[13.5px] text-grey-1">Hozircha ochiq taklif yo&apos;q.</p>}
            </div>
            {team.length > 0 && teamCard}
            <AIBox title="AI xulosa">
              <p className="mt-2 text-[13.5px] leading-relaxed">
                Dizaynerlar {org.name}&apos;ni <b>aniq brif</b> va <b>o&apos;z vaqtida to&apos;lov</b> uchun yuqori baholaydi.
                {stats.applications ? ` So'nggi takliflarga ${stats.applications} ta ariza kelgan.` : ""}
              </p>
            </AIBox>
          </aside>
        </div>
      )}
      {tab === "takliflar" && (open.length ? <div className="ml-card p-5">{offerList}</div> : <EmptyState title="Hozircha ochiq taklif yo'q" text="Kompaniyani kuzating — yangi taklif chiqqanda xabar beramiz." />)}
      {tab === "hamkorliklar" && collabGrid}
      {tab === "jamoa" && (team.length ? teamCard : <EmptyState title="Jamoa ko'rsatilmagan" />)}
      {tab === "yangiliklar" && newsCard}
    </div>
  );
}
