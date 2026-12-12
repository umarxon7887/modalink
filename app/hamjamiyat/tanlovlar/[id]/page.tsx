import { Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FinalizeButton, InfoPill, JudgeSelect, ScoreBar, VoteButton } from "@/components/community/contest";
import { ReplyDialog } from "@/components/offers/reply-dialog";
import { MatchBadge } from "@/components/platform/match";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Card } from "@/components/ui/misc";
import { MAX_VOTES_PER_CONTEST } from "@/lib/contest";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getCurrentProfile } from "@/lib/data/session";
import { cn, formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/hamjamiyat/tanlovlar/[id]">): Promise<Metadata> {
  const o = await getRepo().getOffer((await params).id);
  return { title: o?.title_uz ?? "Tanlov" };
}

const TABS = [
  { key: "ishlar", label: "Topshirilgan ishlar" },
  { key: "reyting", label: "Ommaviy ovoz reytingi" },
  { key: "mening", label: "Mening ishim" },
] as const;

/** Spec §4.5c contest page (ArtsThread pattern). */
export default async function ContestPage({ params, searchParams }: PageProps<"/hamjamiyat/tanlovlar/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "ishlar";
  const repo = getRepo();
  const offer = await repo.getOffer(id);
  if (!offer || offer.type !== "contest" || offer.status === "draft") notFound();
  const [org, members, apps, viewer] = await Promise.all([repo.getOrg(offer.org_id), repo.listOrgMembers(offer.org_id), repo.listApplications({ offerId: id }), getCurrentProfile().catch(() => null)]);
  const isMember = !!viewer && members.some((m) => m.user_id === viewer.id);
  const designers = new Map((await repo.listProfiles(apps.map((a) => a.designer_id))).map((p) => [p.id, p]));
  const works = new Map((await toWorkCards((await Promise.all(apps.flatMap((a) => a.work_ids).map((w) => repo.getWork(w)))).filter((w): w is NonNullable<typeof w> => !!w))).map((w) => [w.id, w]));
  const myVotes = viewer ? await repo.listVotes({ offerId: id, voterId: viewer.id }) : [];
  const myScores = isMember ? await repo.listJudgeScores(apps.map((a) => a.id)) : [];
  const judges = await repo.listProfiles(members.map((m) => m.user_id));
  const myMatch = viewer?.role === "designer" ? (await repo.listOfferMatches({ designerId: viewer.id })).find((m) => m.offer_id === id) : null;
  const myApp = viewer ? apps.find((a) => a.designer_id === viewer.id) : null;
  const myWorks = viewer?.role === "designer" && !myApp ? await toWorkCards(await repo.listWorksByOwner(viewer.id, { publishedOnly: true })) : [];
  const open = offer.status === "open";
  const judgePct = Math.round(offer.judge_weight * 100);
  const winner = offer.status === "judged" ? [...apps].sort((a, b) => (b.final_score ?? 0) - (a.final_score ?? 0))[0] : null;
  const list =
    tab === "reyting" ? [...apps].sort((a, b) => b.vote_count - a.vote_count) : tab === "mening" ? apps.filter((a) => a.designer_id === viewer?.id) : apps;

  return (
    <div className="space-y-6">
      <section className="grid overflow-hidden rounded-card bg-ink text-white shadow-card md:grid-cols-[1.4fr_1fr]" aria-labelledby="contest-h" data-testid="contest-hero">
        <div className="flex flex-col p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 items-center rounded-full bg-white/15 px-2.5 text-footnote font-medium">Biznes tanlovi</span>
            {org && <span className="inline-flex h-6 items-center rounded-full bg-white/15 px-2.5 text-footnote font-medium">{org.name}</span>}
            {myMatch && <MatchBadge score={myMatch.score} label="Uslubingizga" />}
          </div>
          <h1 id="contest-h" className="mt-3 text-large-title">{offer.title_uz}</h1>
          <p className="mt-2 text-body text-white/85">{offer.brief.description_uz}</p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <InfoPill label="Muddat" value={formatDate(offer.submissions_close_at ?? offer.deadline)} />
            <InfoPill label="Sovrin" value={offer.prize_uz ?? "—"} />
            <InfoPill label="Topshirildi" value={`${apps.length} ta ish`} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {open && viewer?.role === "designer" && !myApp && (
              <>
                <Link href={`/studio?for_offer=${id}`} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
                  Studio&apos;da yaratib topshirish
                </Link>
                <ReplyDialog offerId={id} contest works={myWorks.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url }))} />
              </>
            )}
            <a href="#shartlar" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
              Shartlarni o&apos;qish
            </a>
            {isMember && open && <FinalizeButton offerId={id} />}
          </div>
        </div>
        <div className="relative hidden min-h-[260px] md:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/demo/seed/04-chopon.png" alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
        </div>
      </section>

      {winner && designers.get(winner.designer_id) && (
        <Card className="flex items-center gap-3 p-4" data-testid="contest-winner">
          <Trophy className="size-6 text-ink" strokeWidth={1.75} aria-hidden />
          <p className="text-subhead">
            G&apos;olib: <strong>{designers.get(winner.designer_id)!.full_name}</strong> · yakuniy ball {(winner.final_score ?? 0).toFixed(2)}
          </p>
        </Card>
      )}

      <div className="grid items-stretch gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="flex flex-col gap-4">
          <Card className="p-5" id="shartlar">
            <h2 className="text-headline">Topshiriq</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-subhead">
              <li>{offer.brief.deliverables_uz}</li>
              <li>Kiyim turi: {offer.brief.garment_type}</li>
              {offer.brief.fabric.length > 0 && <li>Mato: {offer.brief.fabric.join(", ")}</li>}
              <li>Bitta nashr qilingan ish topshiriladi.</li>
            </ul>
          </Card>
          <Card className="space-y-3 p-5">
            <h2 className="text-headline">G&apos;olib qanday aniqlanadi</h2>
            <ScoreBar label="Biznes hakamlari" pct={judgePct} tone="ink" />
            <ScoreBar label="Hamjamiyat ovozi" pct={100 - judgePct} tone="ai" />
            <p className="text-footnote text-muted">Har bir foydalanuvchi {MAX_VOTES_PER_CONTEST} tagacha ovoz beradi, o&apos;z ishiga emas.</p>
          </Card>
          <Card className="flex-1 p-5">
            <h2 className="text-headline">Hakamlar</h2>
            <ul className="mt-2 space-y-2">
              {judges.map((j) => (
                <li key={j.id} className="flex items-center gap-2 text-subhead">
                  <Avatar name={j.full_name} src={j.avatar_url} size={28} /> {j.full_name}
                </li>
              ))}
            </ul>
          </Card>
        </aside>

        <section aria-label="Topshirilgan ishlar" className="flex flex-col">
          <nav aria-label="Tanlov bo'limlari" className="mb-4 flex w-fit flex-wrap rounded-[10px] bg-black/[0.06] p-0.5">
            {TABS.map((t) => (
              <Link
                key={t.key}
                href={`/hamjamiyat/tanlovlar/${id}?tab=${t.key}`}
                scroll={false}
                aria-current={tab === t.key ? "page" : undefined}
                className={cn("rounded-[8px] px-4 py-1.5 text-footnote font-medium", tab === t.key ? "bg-surface shadow-sm" : "hover:bg-black/[0.04]")}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          {list.length ? (
            <ul className="grid flex-1 auto-rows-fr items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="entries">
              {list.map((a, i) => {
                const d = designers.get(a.designer_id);
                const w = works.get(a.work_ids[0]);
                const own = viewer?.id === a.designer_id;
                const voted = myVotes.some((v) => v.application_id === a.id);
                const reason = !viewer ? "Ovoz berish uchun kiring" : viewer.role !== "designer" ? "Ovozni dizaynerlar beradi" : own ? "O'z ishingizga ovoz berib bo'lmaydi" : !voted && myVotes.length >= MAX_VOTES_PER_CONTEST ? "Ovozlar tugadi" : !open ? "Ovoz berish yopilgan" : null;
                return (
                  <li key={a.id}>
                    <Card className="flex h-full flex-col overflow-hidden" data-testid="entry">
                      {w && (
                        <Link href={`/w/${w.slug}`} aria-label={w.title}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full bg-canvas object-cover" />
                        </Link>
                      )}
                      <div className="flex flex-1 flex-col gap-2 p-3">
                        <p className="truncate text-subhead font-semibold">
                          {tab === "reyting" ? `${i + 1}. ` : ""}
                          {w?.title}
                        </p>
                        <p className="truncate text-footnote text-muted">{d?.full_name}</p>
                        <div className="mt-auto">
                          <VoteButton applicationId={a.id} initialCount={a.vote_count} initialVoted={voted} disabledReason={reason} />
                        </div>
                        {isMember && open && <JudgeSelect applicationId={a.id} initial={myScores.find((s) => s.application_id === a.id && s.judge_id === viewer!.id)?.score ?? null} />}
                      </div>
                    </Card>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Card className="flex flex-1 items-center justify-center p-10 text-subhead text-muted">{tab === "mening" ? "Siz hali ish topshirmagansiz." : "Hali ish topshirilmagan."}</Card>
          )}
        </section>
      </div>
    </div>
  );
}
