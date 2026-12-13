"use client";
/** Client views of the public discovery pages (formerly server pages; data from lib/page-data/loaders.ts). */
import { GraduationCap, MapPin, MessageCircle, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import { ContactDialog } from "@/components/chat/contact-dialog";
import { Katalog } from "@/components/katalog/katalog";
import { OfferCard } from "@/components/offers/offer-card";
import { NewsForm } from "@/components/org/news-form";
import { OrgHeader, StatCard } from "@/components/org/org-header";
import { PageData } from "@/components/page-data";
import { FollowButton, ShareAndPdf } from "@/components/profile/profile-actions";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Badge, Card } from "@/components/ui/misc";
import { ViewBeacon } from "@/components/work/view-beacon";
import { WorkCard } from "@/components/work-card";
import { formatUzs } from "@/lib/brief-parse";
import { contactHref } from "@/lib/contact";
import type { VersionDTO } from "@/lib/data/types";
import type { Tags } from "@/lib/schemas/analyze";
import { cn, formatDate } from "@/lib/utils";

export function KatalogPage() {
  return <PageData name="katalog">{(d) => <Katalog initial={d.initial} savedIds={d.savedIds} signedIn={d.signedIn} curated={d.curated} />}</PageData>;
}

/** modalink.uz/{handle} (spec §4.3): the loader redirects to /d/{handle} or /t/{handle}. */
export function HandleLinkPage() {
  return <PageData name="handle-link" route="/[handle]">{() => null}</PageData>;
}

// ---------- /w/[slug] — F8 public project story ----------

const STEP: Record<string, string> = { sketch: "Eskiz", render: "AI render", variant: "Rang varianti", edit: "Cho'tka bilan tahrir", fabric: "Mato va print" };

function caption(v: VersionDTO): string {
  if (v.kind === "sketch") return "Dizaynerning qo'lda chizgan eskizi.";
  if (v.kind === "render") return v.prompt_uz ? `Eskizdan render: "${v.prompt_uz}".` : "Eskiz fotorealistik renderga aylantirildi.";
  if (v.kind === "variant") return `Rang palitrasi: ${v.params?.palette?.hex?.join(", ") ?? ""}.`;
  if (v.kind === "edit") return v.prompt_uz ? `Belgilangan joyga o'zgarish: "${v.prompt_uz}".` : "Belgilangan joy tahrirlandi.";
  return v.prompt_uz ? `Mato: ${v.prompt_uz}.` : "Mato almashtirildi.";
}

export function WorkPage() {
  return (
    <PageData name="work" route="/w/[slug]">
      {({ work, owner, versions }) => {
        const byId = new Map(versions.map((v) => [v.id, v]));
        const cover = byId.get(work.cover_version_id ?? "");
        const story = work.story_version_ids.map((id) => byId.get(id)).filter((v): v is NonNullable<typeof v> => Boolean(v));
        const tags = work.tags_uz as Tags | null;
        const contact = contactHref(owner?.contact_url);
        const chips = tags ? [...tags.style, tags.garment_type, ...tags.fabric, ...tags.season, ...tags.occasion].filter(Boolean) : [];
        return (
          <article className="mx-auto w-full max-w-[920px] px-4 py-8 md:px-6 md:py-12">
            <title>{`${work.title} · ModaLink`}</title>
            <ViewBeacon workId={work.id} />
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover.image_url} alt={work.title} className="aspect-square w-full rounded-card bg-canvas object-contain shadow-card md:aspect-[4/3]" />
            )}
            <header className="mt-8 flex flex-wrap items-start justify-between gap-6">
              <div>
                <h1 className="text-large-title">{work.title}</h1>
                {owner && (
                  <Link href={`/d/${owner.handle}`} className="mt-3 inline-flex items-center gap-2.5">
                    <Avatar name={owner.full_name} src={owner.avatar_url} size={36} />
                    <span>
                      <span className="block text-headline">{owner.full_name}</span>
                      <span className="block text-footnote text-muted">{owner.city}</span>
                    </span>
                  </Link>
                )}
              </div>
              {contact && (
                <a href={contact} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
                  <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> Dizayner bilan bog&apos;lanish
                </a>
              )}
            </header>
            {work.description && <p className="mt-5 max-w-[680px] text-body text-muted">{work.description}</p>}
            {chips.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Teglar">
                {chips.map((c, i) => (
                  <li key={`${c}-${i}`}>
                    <Badge tone="ai">{c}</Badge>
                  </li>
                ))}
                {tags?.colors.map((c) => (
                  <li key={c.hex}>
                    <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-separator bg-surface px-2 text-footnote">
                      <span className="size-3 rounded-full" style={{ background: c.hex }} aria-hidden /> {c.name_uz}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <section aria-labelledby="story-h" className="mt-14">
              <h2 id="story-h" className="text-title2">Eskizdan tayyor ishgacha</h2>
              <ol className="mt-6 space-y-10">
                {story.map((v, i) => (
                  <li key={v.id}>
                    <p className="text-footnote font-medium text-muted">
                      {i + 1}. {STEP[v.kind]}
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={v.image_url} alt={`${STEP[v.kind]}`} className={cn("mt-2 aspect-square w-full rounded-card object-contain shadow-card md:aspect-[4/3]", v.kind === "sketch" ? "bg-white" : "bg-canvas")} loading="lazy" />
                    <p className="mt-2 text-subhead text-muted">{caption(v)}</p>
                  </li>
                ))}
              </ol>
            </section>
            <p className="mt-14 text-center text-footnote text-muted">ModaLink Studio&apos;da yaratilgan</p>
          </article>
        );
      }}
    </PageData>
  );
}

// ---------- /d/[handle] — spec §4.3 designer profile ----------

const OPEN_BADGE: Record<string, string> = { freelance: "Frilansga ochiq", internship: "Amaliyotga ochiq", fulltime: "Doimiy ishga ochiq", contest: "Tanlovlarga ochiq" };
const PROFILE_TABS = [
  { key: "ishlar", label: "Ishlar" },
  { key: "kolleksiyalar", label: "Kolleksiyalar" },
  { key: "hamkorliklar", label: "Hamkorliklar" },
  { key: "sharhlar", label: "Biznes sharhlari" },
] as const;

export function DesignerPage() {
  return (
    <PageData name="designer" route="/d/[handle]">
      {({ profile, tab, viewer, works, followed, selectedCount, collabOffers }) => {
        const isOwner = viewer?.id === profile.id;
        const cover = [...works].sort((a, b) => b.likes_count - a.likes_count)[0];
        const favorite = works.find((w) => w.id === profile.favorite_work_id) ?? null;
        const summary = profile.style_summary;
        const contact = contactHref(profile.contact_url);
        const services = profile.services ?? [];
        return (
          <div className="mx-auto w-full max-w-[1200px] px-4 pb-12 md:px-6">
            <title>{`${profile.full_name} · ModaLink`}</title>
            <div className="relative -mx-4 h-44 overflow-hidden bg-canvas md:mx-0 md:mt-6 md:h-56 md:rounded-card">
              {cover?.cover_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cover.cover_url} alt="" className="h-full w-full object-cover opacity-90" />
              )}
            </div>
            <header className="-mt-12 flex flex-wrap items-end gap-5 px-2">
              <span className="rounded-full ring-4 ring-bg">
                <Avatar name={profile.full_name} src={profile.avatar_url} size={104} />
              </span>
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-large-title">{profile.full_name}</h1>
                  {profile.open_to.map((o) => (
                    <Badge key={o} tone="ready">
                      {OPEN_BADGE[o] ?? o}
                    </Badge>
                  ))}
                  {profile.badges?.includes("contest_winner") && (
                    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-ink px-2.5 text-footnote font-medium text-white" data-testid="winner-badge">
                      <Trophy className="size-3.5" strokeWidth={1.75} aria-hidden /> Tanlov g&apos;olibi
                    </span>
                  )}
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-subhead text-muted">
                  {profile.city && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-4" strokeWidth={1.75} aria-hidden /> {profile.city}
                    </span>
                  )}
                  {profile.school && (
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="size-4" strokeWidth={1.75} aria-hidden /> {profile.school}
                      {profile.grad_year ? `, ${profile.grad_year}` : ""}
                    </span>
                  )}
                </p>
                <div className="mt-2">
                  <ShareAndPdf handle={profile.handle} />
                </div>
              </div>
              <div className="no-print flex flex-wrap gap-2 pb-1">
                {isOwner ? (
                  <ProfileEditor
                    initial={{ services, favorite_work_id: profile.favorite_work_id ?? null, favorite_quote: profile.favorite_quote ?? null, education_uz: profile.education_uz ?? null, open_to: profile.open_to }}
                    works={works.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url }))}
                  />
                ) : (
                  <>
                    <FollowButton profileId={profile.id} initial={followed} signedIn={!!viewer} />
                    {contact && (
                      <a href={contact} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                        <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> Telegram
                      </a>
                    )}
                    <ContactDialog toProfileId={profile.id} toName={profile.full_name} viewerRole={viewer?.role ?? null} />
                  </>
                )}
              </div>
            </header>

            <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard value={works.length} label="Ishlar" />
              <StatCard value={profile.follower_count ?? 0} label="Kuzatuvchilar" />
              <StatCard value={selectedCount} label="Bajarilgan buyurtmalar" />
              <StatCard value="—" label="Biznes bahosi" />
            </div>

            <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-[340px_1fr]">
              <aside className="flex flex-col gap-4">
                {summary && summary.styles.length > 0 && (
                  <Card className="p-5" data-testid="style-summary">
                    <h2 className="flex items-center gap-1.5 text-headline text-ai">
                      <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI uslub xulosasi
                    </h2>
                    <p className="mt-2 text-headline capitalize">{summary.styles.map((s) => `${s.name} ${s.share}%`).join(" · ")}</p>
                    <div className="mt-3 flex h-2 overflow-hidden rounded-full" aria-hidden>
                      {summary.styles.map((s, i) => (
                        <span key={s.name} style={{ width: `${s.share}%`, opacity: 1 - i * 0.3 }} className="bg-ai" />
                      ))}
                    </div>
                    {summary.palette.length > 0 && (
                      <div className="mt-3 flex items-center gap-2">
                        <span className="text-footnote text-muted">Palitra:</span>
                        {summary.palette.map((h) => (
                          <span key={h} title={h} className="size-5 rounded-full border border-black/10" style={{ background: h }} />
                        ))}
                      </div>
                    )}
                  </Card>
                )}
                {favorite && (
                  <Card className="overflow-hidden" data-testid="favorite-work">
                    <Link href={`/w/${favorite.slug}`} aria-label={favorite.title}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={favorite.cover_url ?? ""} alt="" className="aspect-[4/3] w-full bg-canvas object-cover" />
                    </Link>
                    <div className="p-5">
                      <h2 className="text-headline">Mening sevimli ishim</h2>
                      <p className="text-footnote text-muted">{favorite.title}</p>
                      {profile.favorite_quote && <blockquote className="mt-2 border-l-2 border-separator pl-3 text-subhead">&ldquo;{profile.favorite_quote}&rdquo;</blockquote>}
                    </div>
                  </Card>
                )}
                <Card className="p-5" data-testid="services">
                  <h2 className="text-headline">Xizmatlar</h2>
                  {services.length ? (
                    <ul className="mt-3 space-y-3">
                      {services.map((s, i) => (
                        <li key={i} className="rounded-[12px] border border-separator p-3">
                          <p className="text-subhead font-semibold">{s.title_uz}</p>
                          <p className="text-footnote text-muted">
                            {s.price_from != null ? formatUzs(s.price_from) : ""}
                            {s.price_to != null && s.price_to !== s.price_from ? ` – ${formatUzs(s.price_to)}` : ""}
                            {s.days ? ` · ${s.days} kun` : ""}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-subhead text-muted">{isOwner ? "Xizmat qo'shing — bizneslar narx va muddatni darhol ko'radi." : "Xizmatlar ko'rsatilmagan."}</p>
                  )}
                </Card>
                <Card className="flex-1 p-5">
                  <h2 className="text-headline">Ta&apos;lim va tajriba</h2>
                  <p className="mt-2 whitespace-pre-line text-subhead">
                    {profile.education_uz ?? [profile.school, profile.grad_year ? `${profile.grad_year}-yil bitiruvchisi` : null].filter(Boolean).join(", ") ?? "—"}
                  </p>
                </Card>
              </aside>

              <section aria-label="Ishlar va hamkorliklar" className="flex flex-col">
                <nav aria-label="Profil bo'limlari" className="no-print mb-4 flex w-fit flex-wrap rounded-[10px] bg-black/[0.06] p-0.5">
                  {PROFILE_TABS.map((t) => (
                    <Link
                      key={t.key}
                      href={`/d/${profile.handle}?tab=${t.key}`}
                      scroll={false}
                      aria-current={tab === t.key ? "page" : undefined}
                      className={cn("rounded-[8px] px-4 py-1.5 text-footnote font-medium", tab === t.key ? "bg-surface shadow-sm" : "hover:bg-black/[0.04]")}
                    >
                      {t.label}
                    </Link>
                  ))}
                </nav>
                {tab === "ishlar" &&
                  (works.length ? (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                      {works.map((w) => (
                        <WorkCard key={w.id} work={w} href={`/w/${w.slug}`} />
                      ))}
                    </div>
                  ) : (
                    <Card className="flex flex-1 items-center justify-center p-10 text-subhead text-muted">Hali nashr qilingan ish yo&apos;q.</Card>
                  ))}
                {tab === "hamkorliklar" &&
                  (collabOffers.length ? (
                    <ul className="grid gap-3 md:grid-cols-2">
                      {collabOffers.map((o) => (
                        <li key={o.id}>
                          <Card className="h-full p-4">
                            <p className="text-subhead font-semibold">{o.title_uz}</p>
                            {o.org && (
                              <Link href={`/t/${o.org.slug}`} className="text-footnote text-primary-text">
                                {o.org.name}
                              </Link>
                            )}
                          </Card>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Card className="flex flex-1 items-center justify-center p-10 text-subhead text-muted">Hozircha hamkorliklar yo&apos;q.</Card>
                  ))}
                {(tab === "kolleksiyalar" || tab === "sharhlar") && (
                  <Card className="flex flex-1 items-center justify-center p-10 text-subhead text-muted">
                    {tab === "kolleksiyalar" ? "Kolleksiyalar tez orada." : "Biznes sharhlari hamkorlikdan keyin paydo bo'ladi."}
                  </Card>
                )}
              </section>
            </div>
          </div>
        );
      }}
    </PageData>
  );
}

// ---------- /t/[slug] — spec §4.6 organization page ----------

export function OrgPage() {
  return (
    <PageData name="org" route="/t/[slug]">
      {({ org, news, isMember, viewer, ownerId, followed, followers, offers }) => (
        <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
          <title>{`${org.name} · ModaLink`}</title>
          <OrgHeader
            org={org}
            actions={
              !isMember ? (
                <>
                  <FollowButton orgId={org.id} initial={followed} signedIn={!!viewer} />
                  {ownerId && <ContactDialog toProfileId={ownerId} toName={org.name} viewerRole={viewer?.role ?? null} label="Xabar yozish" />}
                </>
              ) : undefined
            }
            stats={[
              { value: offers.filter((o) => o.status === "open").length, label: "Ochiq takliflar" },
              { value: 0, label: "Ishlagan dizaynerlar" },
              { value: "—", label: "Dizaynerlar bahosi" },
              { value: followers, label: "Kuzatuvchilar" },
            ]}
          />
          {org.looking_for_uz && (
            <p className="mt-6 rounded-card bg-surface p-4 text-subhead shadow-card">
              <span className="font-semibold">Qanday dizaynerlarni qidiramiz: </span>
              {org.looking_for_uz}
            </p>
          )}
          <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-[1fr_380px]">
            <section aria-labelledby="offers-h" className="flex flex-col">
              <h2 id="offers-h" className="mb-3 text-title2">Ochiq takliflar</h2>
              {offers.length ? (
                <div className="grid flex-1 auto-rows-fr items-stretch gap-4 md:grid-cols-2">
                  {offers.map((o) => (
                    <OfferCard key={o.id} offer={o} />
                  ))}
                </div>
              ) : (
                <Card className="flex flex-1 items-center justify-center p-8 text-subhead text-muted">Hozircha ochiq taklif yo&apos;q.</Card>
              )}
            </section>
            <aside className="flex flex-col gap-6">
              <section aria-labelledby="news-h" className="flex flex-1 flex-col">
                <h2 id="news-h" className="mb-3 text-title2">Yangiliklar</h2>
                <Card className="flex flex-1 flex-col gap-4 p-5">
                  {news.length ? (
                    <ul className="space-y-3">
                      {news.map((n) => (
                        <li key={n.id}>
                          <p className="text-footnote text-muted">{formatDate(n.published_on)}</p>
                          <p className="text-subhead">{n.body_uz}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-subhead text-muted">Yangiliklar yo&apos;q.</p>
                  )}
                  {isMember && (
                    <div className="mt-auto">
                      <NewsForm orgId={org.id} />
                    </div>
                  )}
                </Card>
              </section>
            </aside>
          </div>
        </div>
      )}
    </PageData>
  );
}
