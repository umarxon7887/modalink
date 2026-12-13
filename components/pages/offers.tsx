"use client";
/** Client views: offers list, new offer, offer page (formerly server pages). */
import { Plus } from "lucide-react";
import Link from "next/link";
import { OfferCard } from "@/components/offers/offer-card";
import { OfferComposer } from "@/components/offers/offer-composer";
import { ReplyDialog } from "@/components/offers/reply-dialog";
import { ResponsesView } from "@/components/offers/responses-view";
import { OrgLogo } from "@/components/org/org-header";
import { PageData } from "@/components/page-data";
import { MatchBadge, WhyFit } from "@/components/platform/match";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Card } from "@/components/ui/misc";
import { Breadcrumbs, HeroBanner } from "@/components/ui/ml";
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
          <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="text-large-title">Mening takliflarim</h1>
                <p className="mt-1 text-body text-muted">Takliflar, javoblar va tanlovlar.</p>
              </div>
              <Link href={d.hasOrg ? "/takliflar/yangi" : "/tashkilot/yangi"} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
                <Plus className="size-5" strokeWidth={1.75} aria-hidden /> Taklif berish
              </Link>
            </div>
            {d.offers.length ? (
              <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
                {d.offers.map((o) => (
                  <OfferCard key={o.id} offer={o} />
                ))}
              </div>
            ) : (
              <p className="mt-10 rounded-card bg-surface p-10 text-center text-subhead text-muted shadow-card">Hali taklif yo&apos;q. Birinchi taklifni bering — AI mos dizaynerlarni topadi.</p>
            )}
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
            <h1 className="text-large-title">Takliflar</h1>
            <p className="mt-1 text-body text-muted">Bizneslarning takliflari — AI sizning ishlaringizga qarab moslarini tanlaydi.</p>
            <nav aria-label="Takliflar bo'limlari" className="mt-5 flex w-fit rounded-[10px] bg-black/[0.06] p-0.5">
              {TABS.map((t) => (
                <Link
                  key={t.key}
                  href={`/takliflar?tab=${t.key}`}
                  aria-current={d.tab === t.key ? "page" : undefined}
                  className={cn("rounded-[8px] px-4 py-1.5 text-footnote font-medium", d.tab === t.key ? "bg-surface shadow-sm" : "hover:bg-black/[0.04]")}
                >
                  {t.label}
                </Link>
              ))}
            </nav>
            {d.offers.length ? (
              <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="offer-list">
                {d.offers.map(({ offer: o, score, why, stage }) => (
                  <OfferCard
                    key={o.id}
                    offer={o}
                    score={score}
                    why={why}
                    action={
                      stage ? (
                        <span className="text-footnote text-muted">Javobingiz: {STAGE_UZ[stage]}</span>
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
              <p className="mt-10 rounded-card bg-surface p-10 text-center text-subhead text-muted shadow-card">
                {d.tab === "mos" ? "Hozircha sizga mos taklif yo'q. Ko'proq ish nashr qiling — AI uslubingizni yaxshiroq tushunadi." : d.tab === "javoblar" ? "Siz hali javob bermagansiz." : "Ochiq taklif yo'q."}
              </p>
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
        <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 py-6 md:px-6">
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
        return (
          <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
            <title>{`${offer.title_uz} · ModaLink`}</title>
            <nav aria-label="Non qatori" className="text-footnote text-muted">
              <Link href="/takliflar" className="hover:underline">
                Takliflar
              </Link>{" "}
              / {offer.title_uz}
            </nav>
            <div className="mt-3 flex flex-wrap items-start gap-4">
              {offer.org && <OrgLogo org={offer.org} size={56} />}
              <div className="min-w-0 flex-1">
                <h1 className="text-title">{offer.title_uz}</h1>
                {offer.org && (
                  <Link href={`/t/${offer.org.slug}`} className="text-subhead text-primary-text">
                    {offer.org.name}
                  </Link>
                )}
              </div>
              {offer.status === "draft" && <span className="rounded-full border border-separator px-3 py-1 text-footnote">Qoralama</span>}
              {isDesigner && offer.status === "open" && !myStage && <ReplyDialog offerId={offer.id} contest={offer.type === "contest"} works={myWorks} />}
              {myStage && (
                <span className="rounded-full bg-black/[0.06] px-3 py-1.5 text-subhead" data-testid="my-application">
                  Javobingiz: {STAGE_UZ[myStage]}
                </span>
              )}
            </div>
            {myMatch && (
              <div className="mt-4 flex max-w-[760px] flex-wrap items-start gap-3">
                <MatchBadge score={myMatch.score} label="Sizga" />
                {myMatch.why_uz && <WhyFit text={myMatch.why_uz} className="min-w-0 flex-1" />}
              </div>
            )}
            <Card className="mt-6 max-w-[760px] p-6">
              <p className="text-body">{b.description_uz}</p>
              <dl className="mt-4 divide-y divide-separator/70">
                {rows.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[140px_1fr] gap-3 py-2 text-subhead">
                    <dt className="text-muted">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {offer.prize_uz && (
                <p className="mt-4 text-subhead">
                  <span className="font-semibold">Sovrin:</span> {offer.prize_uz}
                </p>
              )}
            </Card>
            {isMember && responses && (
              <section aria-labelledby="resp-h" className="mt-8">
                <h2 id="resp-h" className="sr-only">Javoblar</h2>
                <ResponsesView initial={responses} summary={summary} />
              </section>
            )}
            {isMember && matches.length > 0 && (
              <section aria-labelledby="matches-h" className="mt-8">
                <h2 id="matches-h" className="text-title2">AI {matches.length} ta mos dizayner topdi</h2>
                <p className="mt-1 text-subhead text-muted">Ularga bildirishnoma yuborildi.</p>
                <ul className="mt-4 grid items-stretch gap-3 md:grid-cols-2 lg:grid-cols-3" data-testid="offer-matches">
                  {matches.map((m) => (
                    <li key={m.designer_id} className="flex h-full flex-col gap-3 rounded-card bg-surface p-4 shadow-card">
                      <div className="flex items-center gap-3">
                        <Avatar name={m.full_name} src={m.avatar_url} size={40} />
                        <div className="min-w-0 flex-1">
                          <Link href={`/d/${m.handle}`} className="block truncate text-headline hover:underline">
                            {m.full_name}
                          </Link>
                          <p className="truncate text-footnote text-muted">{m.city}</p>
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
