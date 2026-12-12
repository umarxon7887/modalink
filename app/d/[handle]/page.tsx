import { GraduationCap, MapPin, MessageCircle, Sparkles, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactDialog } from "@/components/chat/contact-dialog";
import { StatCard } from "@/components/org/org-header";
import { FollowButton, ShareAndPdf } from "@/components/profile/profile-actions";
import { ProfileEditor } from "@/components/profile/profile-editor";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Badge, Card } from "@/components/ui/misc";
import { WorkCard } from "@/components/work-card";
import { formatUzs } from "@/lib/brief-parse";
import { contactHref } from "@/lib/contact";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getCurrentProfile } from "@/lib/data/session";
import { withOrgs } from "@/lib/offers";
import { cn } from "@/lib/utils";

const OPEN_BADGE: Record<string, string> = { freelance: "Frilansga ochiq", internship: "Amaliyotga ochiq", fulltime: "Doimiy ishga ochiq", contest: "Tanlovlarga ochiq" };
const TABS = [
  { key: "ishlar", label: "Ishlar" },
  { key: "kolleksiyalar", label: "Kolleksiyalar" },
  { key: "hamkorliklar", label: "Hamkorliklar" },
  { key: "sharhlar", label: "Biznes sharhlari" },
] as const;

export async function generateMetadata({ params }: PageProps<"/d/[handle]">): Promise<Metadata> {
  const p = await getRepo().getProfileByHandle((await params).handle);
  return { title: p?.full_name ?? "Dizayner" };
}

/** Spec §4.3 "Dizayner profili". */
export default async function ProfilePage({ params, searchParams }: PageProps<"/d/[handle]">) {
  const repo = getRepo();
  const profile = await repo.getProfileByHandle((await params).handle);
  if (!profile || profile.role === "business") notFound();
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "ishlar";
  const viewer = await getCurrentProfile().catch(() => null);
  const isOwner = viewer?.id === profile.id;
  const [works, follows, apps] = await Promise.all([
    toWorkCards(await repo.listWorksByOwner(profile.id, { publishedOnly: true, publicOnly: true })),
    viewer ? repo.listFollows({ followerId: viewer.id, profileId: profile.id }) : Promise.resolve([]),
    repo.listApplications({ designerId: profile.id }),
  ]);
  const selected = apps.filter((a) => a.stage === "selected");
  const collabOffers = tab === "hamkorliklar" ? await withOrgs(await repo.listOffers({ ids: selected.map((a) => a.offer_id) })) : [];
  const cover = [...works].sort((a, b) => b.likes_count - a.likes_count)[0];
  const favorite = works.find((w) => w.id === profile.favorite_work_id) ?? null;
  const summary = profile.style_summary;
  const contact = contactHref(profile.contact_url);
  const services = profile.services ?? [];

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-12 md:px-6">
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
              <FollowButton profileId={profile.id} initial={follows.length > 0} signedIn={!!viewer} />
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
        <StatCard value={selected.length} label="Bajarilgan buyurtmalar" />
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
            {TABS.map((t) => (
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
}
