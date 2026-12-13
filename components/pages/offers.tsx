"use client";
/** Client views: offers list, new offer, offer page (Design v2). */
import { Briefcase, CalendarDays, Check, Layers, Plus } from "lucide-react";
import Link from "next/link";
import { OfferCard } from "@/components/offers/offer-card";
import { OfferComposer } from "@/components/offers/offer-composer";
import { ReplyDialog } from "@/components/offers/reply-dialog";
import { ResponsesView } from "@/components/offers/responses-view";
import { OrgLogo } from "@/components/org/org-header";
import { PageData } from "@/components/page-data";
import { MatchBadge, WhyFit } from "@/components/platform/match";
import { buttonVariants } from "@/components/ui/button-variants";
import { Breadcrumbs, EmptyState, Face, HeroBanner, LinkTabs, PageHeader, Pill, SectionHeader } from "@/components/ui/ml";
import { formatUzs } from "@/lib/brief-parse";
import { OFFER_TYPE_UZ, STAGE_UZ } from "@/lib/schemas/platform";
import { cn, formatDate } from "@/lib/utils";

const TABS = [
  { key: "mos", label: "Menga mos" },
  { key: "hammasi", label: "Hammasi" },
  { key: "javoblar", label: "Mening javoblarim" },
] as const;

/** Business: own offers. Designer: Menga mos · Hammasi · Mening javoblarim (spec §4.8). */
export function OffersPage() {
  return (
    <PageData name="offers">
      {(d) =>
        d.kind === "business" ? (
          <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-6">
            <PageHeader
              eyebrow={<Breadcrumbs items={[{ label: "Biznes" }, { label: "Mening takliflarim" }]} />}
              title={
                <>
                  Mening <em>takliflarim</em>
                </>
              }
              sub="Takliflar, dizayner javoblari va tanlovlar bir joyda."
              right={
                <Link href={d.hasOrg ? "/takliflar/yangi" : "/tashkilot/yangi"} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
                  <Plus className="size-4" strokeWidth={2} aria-hidden /> Taklif berish
                </Link>
              }
            />
            {d.offers.length ? (
              <div className="stagger grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
                {d.offers.map((o) => (
                  <OfferCard key={o.id} offer={o} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Hali taklif yo'q"
                text="Birinchi taklifingizni yarating — AI professional brif tuzib, eng mos dizaynerlarni topadi."
                icon={<Briefcase className="size-5" strokeWidth={1.7} />}
                image="/media/hero/taklif.webp"
                action={
                  <Link href={d.hasOrg ? "/takliflar/yangi" : "/tashkilot/yangi"} className={buttonVariants({ variant: "primary", size: "md" })}>
                    <Plus className="size-4" strokeWidth={2} aria-hidden /> Birinchi taklifni berish
                  </Link>
                }
              />
            )}
          </div>
        ) : (
          <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-5">
            <PageHeader
              eyebrow={<Breadcrumbs items={[{ label: "Katalog", href: "/katalog" }, { label: "Takliflar" }]} />}
              title={
                <>
                  Takliflar va <em>imkoniyatlar</em>
                </>
              }
              sub="Bizneslarning takliflari — AI sizning ishlaringizga qarab eng moslarini tanlaydi."
            />
            <LinkTabs
              label="Takliflar bo'limlari"
              active={d.tab}
              items={TABS.map((t) => ({ key: t.key, label: t.label, href: `/takliflar?tab=${t.key}` }))}
            />
            {d.offers.length ? (
              <div className="stagger grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="offer-list">
                {d.offers.map(({ offer: o, score, why, stage }) => (
                  <OfferCard
                    key={o.id}
                    offer={o}
                    score={score}
                    why={why}
                    action={
                      stage ? (
                        <Pill tone={stage === "selected" ? "sage" : "neutral"} size="md">
                          Javobingiz: {STAGE_UZ[stage]}
                        </Pill>
                      ) : (
                        <Link href={`/takliflar/${o.id}`} className={cn(buttonVariants({ variant: "primary", size: "sm" }))}>
                          Javob berish
                        </Link>
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                title={d.tab === "mos" ? "Hozircha sizga mos taklif yo'q" : d.tab === "javoblar" ? "Siz hali javob bermagansiz" : "Ochiq taklif yo'q"}
                text={
                  d.tab === "mos"
                    ? "Ko'proq ish nashr qiling — AI uslubingizni yaxshiroq tushunib, mos takliflarni tavsiya qiladi."
                    : "Barcha ochiq takliflar bo'limini ko'rib chiqing."
                }
                image="/media/hero/taklif.webp"
                action={
                  d.tab === "mos" ? (
                    <Link href="/studio" className={buttonVariants({ variant: "primary", size: "md" })}>
                      Studio&apos;ga o&apos;tish
                    </Link>
                  ) : (
                    <Link href="/takliflar?tab=hammasi" className={buttonVariants({ variant: "secondary", size: "md" })}>
                      Barcha takliflar
                    </Link>
                  )
                }
              />
            )}
          </div>
        )
      }
    </PageData>
  );
}

/** Spec §4.7 "Biznes — taklif berish". */
export function NewOfferPage() {
  return (
    <PageData name="new-offer">
      {({ type }) => (
        <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-5">
          <HeroBanner image="/media/hero/taklif.webp" className="min-h-[150px]" imageFrom="left-[40%]">
            <Breadcrumbs items={[{ label: "Biznes", href: "/takliflar" }, { label: "Taklif berish" }]} />
            <h1 className="mt-2 text-[36px] leading-[1.1] md:text-[42px]">
              Yangi taklif <em>yaratish</em>
            </h1>
            <p className="mt-2 max-w-[520px] text-[15px] text-grey-1">Loyihangizni oddiy matn bilan yozing — AI uni professional brifga aylantiradi va mos dizaynerlarni topadi.</p>
          </HeroBanner>
          <OfferComposer initialType={type} />
        </div>
      )}
    </PageData>
  );
}

/** Offer page: responses (compare / kanban / list) for org members, reply dialog for designers. */
export function OfferPage() {
  return (
    <PageData name="offer" route="/takliflar/[id]">
      {({ offer, isMember, isDesigner, myMatch, myStage, myWorks, responses, summary, matches }) => {
        const b = offer.brief;
        const rows: [string, string][] = [
          ["Turi", OFFER_TYPE_UZ[offer.type]],
          ["Natija", b.deliverables_uz],
          ["Kiyim turi", b.garment_type],
          ["Mato", b.fabric.join(", ") || "—"],
          ["Muddat", b.deadline ? formatDate(b.deadline) : "—"],
          ["Byudjet", formatUzs(b.budget_uzs)],
          ["Joylashuv", b.location_uz],
        ];
        const acceptedCount = responses ? responses.filter((r) => r.application.stage === "selected").length : 0;
        return (
          <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-6">
            <title>{`${offer.title_uz} · ModaLink`}</title>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Breadcrumbs items={[{ label: "Biznes", href: "/takliflar" }, { label: "Takliflar", href: "/takliflar" }, { label: offer.title_uz }]} />
                <h1 className="mt-2 text-[34px] leading-[1.1] md:text-[40px]">{offer.title_uz}</h1>
                {offer.org && (
                  <Link href={`/t/${offer.org.slug}`} className="mt-1 inline-block text-[14px] font-bold text-violet-2 hover:underline">
                    {offer.org.name}
                  </Link>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {offer.status === "draft" ? (
                  <Pill tone="terracotta" size="md">
                    Qoralama
                  </Pill>
                ) : (
                  <Pill tone="sage" size="md">
                    Ochiq
                  </Pill>
                )}
                {isDesigner && offer.status === "open" && !myStage && <ReplyDialog offerId={offer.id} contest={offer.type === "contest"} works={myWorks} />}
                {myStage && (
                  <Pill tone={myStage === "selected" ? "sage" : "neutral"} size="md" data-testid="my-application">
                    Javobingiz: {STAGE_UZ[myStage]}
                  </Pill>
                )}
              </div>
            </div>

            {myMatch && (
              <div className="flex flex-wrap items-start gap-3">
                <MatchBadge score={myMatch.score} label="Sizga" />
                {myMatch.why_uz && <WhyFit text={myMatch.why_uz} className="min-w-0 flex-1" />}
              </div>
            )}

            <section className="ml-card p-5">
              <div className="flex flex-wrap items-start gap-4">
                {offer.org && <OrgLogo org={offer.org} size={60} />}
                <div className="min-w-0 flex-1">
                  <p className="text-[14.5px] leading-relaxed text-ink">{b.description_uz}</p>
                  <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-grey-1">
                    {b.deadline && (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-3.5" strokeWidth={1.7} aria-hidden /> Muddat: {formatDate(b.deadline)}
                      </span>
                    )}
                    {responses && (
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="size-3.5" strokeWidth={1.7} aria-hidden /> {responses.length} ta ariza
                      </span>
                    )}
                    {acceptedCount > 0 && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-sage-2">
                        <Check className="size-3.5" strokeWidth={2} aria-hidden /> {acceptedCount} ta qabul
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
                {rows.map(([k, v]) => (
                  <div key={k} className="rounded-[12px] bg-ivory px-3 py-2.5">
                    <dt className="text-[11.5px] font-semibold text-grey-1">{k}</dt>
                    <dd className="mt-0.5 truncate text-[13px] font-bold text-ink" title={v}>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
              {offer.prize_uz && (
                <p className="mt-3 rounded-[12px] bg-terracotta-soft px-3.5 py-2 text-[13.5px] text-terracotta-2">
                  <span className="font-bold">Sovrin:</span> {offer.prize_uz}
                </p>
              )}
            </section>

            {isMember && responses && (
              <section aria-labelledby="resp-h">
                <h2 id="resp-h" className="sr-only">
                  Javoblar
                </h2>
                <ResponsesView initial={responses} summary={summary} />
              </section>
            )}

            {isMember && matches.length > 0 && (
              <section aria-labelledby="matches-h" className="mt-2">
                <SectionHeader
                  id="matches-h"
                  title={`AI ${matches.length} ta mos dizayner topdi`}
                  action={<span className="text-[12.5px] text-grey-1">Ularga bildirishnoma yuborildi</span>}
                />
                <ul className="stagger grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="offer-matches">
                  {matches.map((m) => (
                    <li key={m.designer_id} className="ml-card lift flex h-full flex-col gap-3 p-4">
                      <div className="flex items-center gap-3">
                        <Face name={m.full_name} src={m.avatar_url} size={44} />
                        <div className="min-w-0 flex-1">
                          <Link href={`/d/${m.handle}`} className="block truncate text-[14.5px] font-bold text-ink hover:text-violet-2 hover:underline">
                            {m.full_name}
                          </Link>
                          <p className="truncate text-[12px] text-grey-1">{m.city ?? "O'zbekiston"}</p>
                        </div>
                        <MatchBadge score={m.score} />
                      </div>
                      {m.why_uz && <WhyFit text={m.why_uz} className="mt-auto" />}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        );
      }}
    </PageData>
  );
}
