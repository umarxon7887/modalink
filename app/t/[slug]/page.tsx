import { formatDate } from "@/lib/utils";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OfferCard } from "@/components/offers/offer-card";
import { NewsForm } from "@/components/org/news-form";
import { FollowButton } from "@/components/profile/profile-actions";
import { ContactDialog } from "@/components/chat/contact-dialog";
import { OrgHeader } from "@/components/org/org-header";
import { Card } from "@/components/ui/misc";
import { getRepo } from "@/lib/data";
import { getCurrentProfile, getSessionUser } from "@/lib/data/session";
import { withOrgs } from "@/lib/offers";

export async function generateMetadata({ params }: PageProps<"/t/[slug]">): Promise<Metadata> {
  const org = await getRepo().getOrgBySlug((await params).slug);
  return { title: org?.name ?? "Tashkilot" };
}

/** Spec §4.6 "Biznes — kompaniya sahifasi". Offers and collaborators are filled in by later stages. */
export default async function OrgPage({ params }: PageProps<"/t/[slug]">) {
  const repo = getRepo();
  const org = await repo.getOrgBySlug((await params).slug);
  if (!org) notFound();
  const [members, news, user] = await Promise.all([repo.listOrgMembers(org.id), repo.listOrgNews(org.id), getSessionUser()]);
  const isMember = !!user && members.some((m) => m.user_id === user.id);
  const viewer = user ? await getCurrentProfile() : null;
  const owner = members.find((m) => m.role === "owner");
  const followed = viewer ? (await repo.listFollows({ followerId: viewer.id, orgId: org.id })).length > 0 : false;
  const followers = (await repo.listFollows({ orgId: org.id })).length;
  const offers = await withOrgs(await repo.listOffers({ orgId: org.id, status: ["open", "in_progress"] }));

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
      <OrgHeader
        org={org}
        actions={
          !isMember ? (
            <>
              <FollowButton orgId={org.id} initial={followed} signedIn={!!viewer} />
              {owner && <ContactDialog toProfileId={owner.user_id} toName={org.name} viewerRole={viewer?.role ?? null} label="Xabar yozish" />}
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
              {isMember && <div className="mt-auto"><NewsForm orgId={org.id} /></div>}
            </Card>
          </section>
        </aside>
      </div>
    </div>
  );
}
