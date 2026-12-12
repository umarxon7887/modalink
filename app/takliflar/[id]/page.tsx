import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrgLogo } from "@/components/org/org-header";
import { MatchBadge, WhyFit } from "@/components/platform/match";
import { Avatar } from "@/components/ui/misc";
import { Card } from "@/components/ui/misc";
import { formatUzs } from "@/lib/brief-parse";
import { getRepo } from "@/lib/data";
import { getSessionUser } from "@/lib/data/session";
import { withOrgs } from "@/lib/offers";
import { OFFER_TYPE_UZ } from "@/lib/schemas/platform";

export async function generateMetadata({ params }: PageProps<"/takliflar/[id]">): Promise<Metadata> {
  const o = await getRepo().getOffer((await params).id);
  return { title: o?.title_uz ?? "Taklif" };
}

/** Offer page. Stage 4 adds responses (compare / kanban / list) for org members and the reply dialog for designers. */
export default async function OfferPage({ params }: PageProps<"/takliflar/[id]">) {
  const { id } = await params;
  const repo = getRepo();
  const offer = await repo.getOffer(id);
  if (!offer) notFound();
  const user = await getSessionUser();
  const members = await repo.listOrgMembers(offer.org_id);
  const isMember = !!user && members.some((m) => m.user_id === user.id);
  if (offer.status === "draft" && !isMember) notFound();
  const [dto] = await withOrgs([offer]);
  const b = offer.brief;
  const matches = isMember ? await repo.listOfferMatches({ offerId: offer.id }) : [];
  const matchProfiles = new Map((await repo.listProfiles(matches.map((m) => m.designer_id))).map((p) => [p.id, p]));
  const rows: [string, string][] = [
    ["Turi", OFFER_TYPE_UZ[offer.type]],
    ["Natija", b.deliverables_uz],
    ["Kiyim turi", b.garment_type],
    ["Mato", b.fabric.join(", ") || "—"],
    ["Muddat", b.deadline ? new Date(b.deadline).toLocaleDateString("uz-UZ") : "—"],
    ["Byudjet", formatUzs(b.budget_uzs)],
    ["Joylashuv", b.location_uz],
  ];
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
      <nav aria-label="Non qatori" className="text-footnote text-muted">
        <Link href="/takliflar" className="hover:underline">Takliflar</Link> / {offer.title_uz}
      </nav>
      <div className="mt-3 flex flex-wrap items-start gap-4">
        {dto.org && <OrgLogo org={dto.org} size={56} />}
        <div className="min-w-0 flex-1">
          <h1 className="text-title">{offer.title_uz}</h1>
          {dto.org && (
            <Link href={`/t/${dto.org.slug}`} className="text-subhead text-primary-text">
              {dto.org.name}
            </Link>
          )}
        </div>
        {offer.status === "draft" && <span className="rounded-full border border-separator px-3 py-1 text-footnote">Qoralama</span>}
      </div>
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
        {offer.prize_uz && <p className="mt-4 text-subhead"><span className="font-semibold">Sovrin:</span> {offer.prize_uz}</p>}
      </Card>
      {isMember && matches.length > 0 && (
        <section aria-labelledby="matches-h" className="mt-8">
          <h2 id="matches-h" className="text-title2">AI {matches.length} ta mos dizayner topdi</h2>
          <p className="mt-1 text-subhead text-muted">Ularga bildirishnoma yuborildi.</p>
          <ul className="mt-4 grid items-stretch gap-3 md:grid-cols-2 lg:grid-cols-3" data-testid="offer-matches">
            {matches.map((m) => {
              const p = matchProfiles.get(m.designer_id);
              if (!p) return null;
              return (
                <li key={m.designer_id} className="flex h-full flex-col gap-3 rounded-card bg-surface p-4 shadow-card">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.full_name} src={p.avatar_url} size={40} />
                    <div className="min-w-0 flex-1">
                      <Link href={`/d/${p.handle}`} className="block truncate text-headline hover:underline">{p.full_name}</Link>
                      <p className="truncate text-footnote text-muted">{p.city}</p>
                    </div>
                    <MatchBadge score={m.score} />
                  </div>
                  {m.why_uz && <WhyFit text={m.why_uz} className="mt-auto" />}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
