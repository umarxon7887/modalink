"use client";
/** Client views: community feed, idea rooms, contests (formerly server pages). */
import { Hash, Sparkles, Trophy } from "lucide-react";
import Link from "next/link";
import { ChatView } from "@/components/chat/chat-view";
import { Composer, MeetButton } from "@/components/community/composer";
import { FinalizeButton, InfoPill, JudgeSelect, ScoreBar, VoteButton } from "@/components/community/contest";
import { PostCard } from "@/components/community/post-card";
import { AiMixer, JoinRoomButton, SharedProject } from "@/components/community/room-actions";
import { ReplyDialog } from "@/components/offers/reply-dialog";
import { PageData } from "@/components/page-data";
import { MatchBadge } from "@/components/platform/match";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Card } from "@/components/ui/misc";
import { assetUrl } from "@/lib/api-client";
import { MAX_VOTES_PER_CONTEST } from "@/lib/contest";
import { supabaseEnabled } from "@/lib/supabase/env";
import { cn, formatDate } from "@/lib/utils";

// ---------- /hamjamiyat — spec §4.5a feed ----------

const FILTERS = [
  { key: "all", label: "Hammasi" },
  { key: "following", label: "Kuzatayotganlarim" },
  { key: "seeking", label: "Hamkor izlayapti" },
  { key: "wip", label: "Jarayondagi ishlar" },
] as const;

export function CommunityPage() {
  return (
    <PageData name="community">
      {({ news, filter, meId, posts, rooms, contest, suggestions, myWorks }) => (
        <div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]">
          <section aria-labelledby="feed-h" className="space-y-4">
            <h1 id="feed-h" className="text-title">{news ? "Moda yangiliklari" : "Lenta"}</h1>
            {!news && (
              <nav aria-label="Lenta filtri" className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <Link
                    key={f.key}
                    href={f.key === "all" ? "/hamjamiyat" : `/hamjamiyat?filter=${f.key}`}
                    aria-current={filter === f.key ? "page" : undefined}
                    className={cn("inline-flex h-8 items-center rounded-full border px-3 text-footnote font-medium", filter === f.key ? "border-ink bg-ink text-white" : "border-separator bg-surface hover:bg-bg")}
                  >
                    {f.label}
                  </Link>
                ))}
              </nav>
            )}
            {meId && !news && <Composer works={myWorks} />}
            {posts.length ? (
              posts.map((p) => (
                <div key={p.id} id={`post-${p.id}`}>
                  <PostCard post={p} meId={meId} />
                </div>
              ))
            ) : (
              <Card className="p-10 text-center text-subhead text-muted">Bu yerda hali post yo&apos;q.</Card>
            )}
          </section>

          <aside className="flex flex-col gap-4">
            {suggestions.length > 0 && (
              <Card className="border border-ai/40 p-5" data-testid="collab-suggestions">
                <h2 className="flex items-center gap-1.5 text-headline text-ai">
                  <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI hamkor tavsiyasi
                </h2>
                <ul className="mt-3 space-y-3">
                  {suggestions.map((s) => (
                    <li key={s.id} className="flex items-start gap-3">
                      <Avatar name={s.profile.full_name} src={s.profile.avatar_url} size={36} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/d/${s.profile.handle}`} className="text-subhead font-semibold hover:underline">
                          {s.profile.full_name}
                        </Link>
                        <p className="text-footnote">{s.why_uz}</p>
                      </div>
                      <MeetButton profileId={s.id} name={s.profile.full_name} />
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <Card className="p-5">
              <h2 className="text-headline">Eng faol g&apos;oya xonalari</h2>
              <ul className="mt-2 space-y-1">
                {rooms.map((r) => (
                  <li key={r.id}>
                    <Link href={`/hamjamiyat/xonalar/${r.slug}`} className="flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-subhead hover:bg-black/[0.04]">
                      <Hash className="size-4 text-muted" strokeWidth={1.75} aria-hidden />
                      <span className="flex-1 truncate">{r.slug}</span>
                      <span className="text-footnote text-muted">{r.members} a&apos;zo</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
            {contest && (
              <Link href={`/hamjamiyat/tanlovlar/${contest.id}`} className="block rounded-card bg-ink p-5 text-white shadow-card" data-testid="contest-banner">
                <p className="text-footnote text-white/85">Faol tanlov · {contest.orgName}</p>
                <p className="mt-1 text-headline">{contest.title_uz}</p>
                {contest.prize_uz && <p className="mt-1 text-footnote text-white/85">Sovrin: {contest.prize_uz}</p>}
              </Link>
            )}
          </aside>
        </div>
      )}
    </PageData>
  );
}

// ---------- /hamjamiyat/xonalar ----------

export function RoomsPage() {
  return (
    <PageData name="rooms">
      {({ rooms }) => (
        <section aria-labelledby="rooms-h">
          <h1 id="rooms-h" className="text-title">G&apos;oya xonalari</h1>
          <p className="mt-1 text-subhead text-muted">Mavzuli guruh suhbatlari: fikr almashing, birgalikda loyiha boshlang.</p>
          <ul className="mt-5 grid items-stretch gap-3 md:grid-cols-2" data-testid="rooms">
            {rooms.map((r) => (
              <li key={r.id}>
                <Link href={`/hamjamiyat/xonalar/${r.slug}`}>
                  <Card className="flex h-full items-center gap-3 p-4 hover:shadow-pop">
                    <Hash className="size-5 text-muted" strokeWidth={1.75} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-headline">{r.slug}</p>
                      <p className="truncate text-footnote text-muted">{r.title}</p>
                    </div>
                    <span className="text-footnote text-muted">{r.members} a&apos;zo</span>
                    {r.unread > 0 && <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[13px] font-semibold text-white">{r.unread}</span>}
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageData>
  );
}

// ---------- /hamjamiyat/xonalar/[slug] — spec §4.5b idea room ----------

export function RoomPage() {
  return (
    <PageData name="room" route="/hamjamiyat/xonalar/[slug]">
      {({ slug, room, memberCount, viewer, joined, messages, pinnedWorks, partners, myWorks }) => (
        <div className="grid items-stretch gap-4 xl:grid-cols-[1fr_300px]">
          <title>{`# ${slug} · ModaLink`}</title>
          <section className="flex h-[calc(100dvh-140px)] min-h-[480px] flex-col overflow-hidden rounded-card bg-bg shadow-card" aria-labelledby="room-h">
            <header className="flex items-center gap-2 border-b border-separator bg-surface px-4 py-3">
              <Hash className="size-5 text-muted" strokeWidth={1.75} aria-hidden />
              <div className="min-w-0 flex-1">
                <h1 id="room-h" className="truncate text-headline">{slug}</h1>
                <p className="truncate text-footnote text-muted">{room.description_uz ?? room.title_uz}</p>
              </div>
              <span className="text-footnote text-muted">{memberCount} a&apos;zo</span>
            </header>
            {joined && viewer ? (
              <ChatView key={room.id} conversationId={room.id} meId={viewer.id} initial={messages} myWorks={myWorks} realtime={supabaseEnabled()} />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="text-subhead text-muted">Xona suhbatini o&apos;qish va yozish uchun qo&apos;shiling.</p>
                {viewer ? (
                  <JoinRoomButton slug={slug} />
                ) : (
                  <Link href={`/kirish?next=/hamjamiyat/xonalar/${slug}`} className="text-primary-text">
                    Kirish
                  </Link>
                )}
              </div>
            )}
          </section>
          <aside className="flex flex-col gap-4">
            <Card className="p-4">
              <h2 className="text-headline">Pin qilingan moodboard</h2>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {pinnedWorks.map((w) => (
                  <Link key={w.id} href={`/w/${w.slug}`} aria-label={w.title} className="overflow-hidden rounded-[8px] bg-canvas">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full object-cover" />
                  </Link>
                ))}
              </div>
              {(room.pinned?.palette ?? []).length > 0 && (
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="text-footnote text-ai">AI palitrasi:</span>
                  {room.pinned!.palette!.map((h) => (
                    <span key={h} title={h} className="size-5 rounded-full border border-black/10" style={{ background: h }} />
                  ))}
                </div>
              )}
            </Card>
            {joined && (
              <Card className="p-4">
                <h2 className="text-headline">AI Mixer</h2>
                <p className="mb-3 mt-1 text-footnote text-muted">Ikki ishni aralashtiring: birinchisining silueti, ikkinchisining rangi va matosi. Natija suhbatda chiqadi.</p>
                <AiMixer
                  slug={slug}
                  works={[...pinnedWorks, ...myWorks.filter((w) => !pinnedWorks.some((p) => p.id === w.id))].slice(0, 9).map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url }))}
                />
              </Card>
            )}
            {joined && viewer?.role === "designer" && (
              <Card className="p-4">
                <h2 className="text-headline">Birgalikdagi loyiha</h2>
                <p className="mb-3 mt-1 text-footnote text-muted">Ikki dizayner uchun umumiy Studio ishi: hamkoringiz ko&apos;radi va o&apos;z versiyasini qo&apos;shadi.</p>
                <SharedProject slug={slug} members={partners} />
              </Card>
            )}
            <Card className="flex-1 p-4">
              <h2 className="text-headline">Xona qoidalari</h2>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-subhead">
                {(room.pinned?.rules_uz ?? ["Hurmat bilan yozing.", "Boshqalarning ishini ruxsatsiz ishlatmang.", "Reklama emas — fikr va ish ulashing."]).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ol>
            </Card>
          </aside>
        </div>
      )}
    </PageData>
  );
}

// ---------- /hamjamiyat/tanlovlar ----------

export function ContestsPage() {
  return (
    <PageData name="contests">
      {({ contests }) => (
        <section aria-labelledby="contests-h">
          <h1 id="contests-h" className="text-title">Biznes tanlovlari</h1>
          <p className="mt-1 text-subhead text-muted">Brendlar topshiriq beradi — hakamlar va hamjamiyat g&apos;olibni tanlaydi.</p>
          <ul className="mt-5 grid items-stretch gap-4 md:grid-cols-2">
            {contests.map((c) => (
              <li key={c.id}>
                <Link href={`/hamjamiyat/tanlovlar/${c.id}`}>
                  <Card className="flex h-full flex-col p-5 hover:shadow-pop">
                    <p className="text-footnote text-muted">
                      {c.org?.name} · {c.status === "judged" ? "Yakunlangan" : `Muddat: ${formatDate(c.submissions_close_at)}`}
                    </p>
                    <h2 className="mt-1 text-headline">{c.title_uz}</h2>
                    <p className="mt-1 line-clamp-2 text-subhead text-muted">{c.brief.description_uz}</p>
                    {c.prize_uz && <p className="mt-auto pt-3 text-footnote font-semibold">Sovrin: {c.prize_uz}</p>}
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageData>
  );
}

// ---------- /hamjamiyat/tanlovlar/[id] — spec §4.5c contest ----------

const CONTEST_TABS = [
  { key: "ishlar", label: "Topshirilgan ishlar" },
  { key: "reyting", label: "Ommaviy ovoz reytingi" },
  { key: "mening", label: "Mening ishim" },
] as const;

export function ContestPage() {
  return (
    <PageData name="contest" route="/hamjamiyat/tanlovlar/[id]">
      {(d) => {
        const { id, tab, offer, viewer, apps, isMember } = d;
        const designers = new Map(d.designers.map((p) => [p.id, p]));
        const works = new Map(d.works.map((w) => [w.id, w]));
        const open = offer.status === "open";
        const judgePct = Math.round(offer.judge_weight * 100);
        const winner = offer.status === "judged" ? [...apps].sort((a, b) => (b.final_score ?? 0) - (a.final_score ?? 0))[0] : null;
        const list = tab === "reyting" ? [...apps].sort((a, b) => b.vote_count - a.vote_count) : tab === "mening" ? apps.filter((a) => a.designer_id === viewer?.id) : apps;
        return (
          <div className="space-y-6">
            <title>{`${offer.title_uz} · ModaLink`}</title>
            <section className="grid overflow-hidden rounded-card bg-ink text-white shadow-card md:grid-cols-[1.4fr_1fr]" aria-labelledby="contest-h" data-testid="contest-hero">
              <div className="flex flex-col p-6 md:p-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 items-center rounded-full bg-white/15 px-2.5 text-footnote font-medium">Biznes tanlovi</span>
                  {d.orgName && <span className="inline-flex h-6 items-center rounded-full bg-white/15 px-2.5 text-footnote font-medium">{d.orgName}</span>}
                  {d.myMatchScore != null && <MatchBadge score={d.myMatchScore} label="Uslubingizga" />}
                </div>
                <h1 id="contest-h" className="mt-3 text-large-title">{offer.title_uz}</h1>
                <p className="mt-2 text-body text-white/85">{offer.brief.description_uz}</p>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  <InfoPill label="Muddat" value={formatDate(offer.submissions_close_at ?? offer.deadline)} />
                  <InfoPill label="Sovrin" value={offer.prize_uz ?? "—"} />
                  <InfoPill label="Topshirildi" value={`${apps.length} ta ish`} />
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {open && viewer?.role === "designer" && !d.hasApplied && (
                    <>
                      <Link href={`/studio?for_offer=${id}`} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
                        Studio&apos;da yaratib topshirish
                      </Link>
                      <ReplyDialog offerId={id} contest works={d.myWorks} />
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
                <img src={assetUrl("/demo/seed/04-chopon.png")} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90" />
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
                    {d.judges.map((j) => (
                      <li key={j.id} className="flex items-center gap-2 text-subhead">
                        <Avatar name={j.full_name} src={j.avatar_url} size={28} /> {j.full_name}
                      </li>
                    ))}
                  </ul>
                </Card>
              </aside>

              <section aria-label="Topshirilgan ishlar" className="flex flex-col">
                <nav aria-label="Tanlov bo'limlari" className="mb-4 flex w-fit flex-wrap rounded-[10px] bg-black/[0.06] p-0.5">
                  {CONTEST_TABS.map((t) => (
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
                      const dz = designers.get(a.designer_id);
                      const w = works.get(a.work_ids[0]);
                      const own = viewer?.id === a.designer_id;
                      const voted = d.myVoteIds.includes(a.id);
                      const reason = !viewer
                        ? "Ovoz berish uchun kiring"
                        : viewer.role !== "designer"
                          ? "Ovozni dizaynerlar beradi"
                          : own
                            ? "O'z ishingizga ovoz berib bo'lmaydi"
                            : !voted && d.myVoteIds.length >= MAX_VOTES_PER_CONTEST
                              ? "Ovozlar tugadi"
                              : !open
                                ? "Ovoz berish yopilgan"
                                : null;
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
                              <p className="truncate text-footnote text-muted">{dz?.full_name}</p>
                              <div className="mt-auto">
                                <VoteButton applicationId={a.id} initialCount={a.vote_count} initialVoted={voted} disabledReason={reason} />
                              </div>
                              {isMember && open && <JudgeSelect applicationId={a.id} initial={d.myScores.find((s) => s.application_id === a.id)?.score ?? null} />}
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
      }}
    </PageData>
  );
}
