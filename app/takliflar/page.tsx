import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OfferCard } from "@/components/offers/offer-card";
import { buttonVariants } from "@/components/ui/button-variants";
import { getRepo } from "@/lib/data";
import { requireProfilePage } from "@/lib/data/session";
import { withOrgs } from "@/lib/offers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Takliflar" };

/** Business: own offers. Designer: open offers (stage 4 adds "Menga mos" and "Mening javoblarim"). */
export default async function OffersPage() {
  const profile = await requireProfilePage("/takliflar");
  const repo = getRepo();
  if (profile.role === "business") {
    const [m] = await repo.listMemberships(profile.id);
    const offers = m ? await withOrgs(await repo.listOffers({ orgId: m.org_id })) : [];
    return (
      <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-large-title">Mening takliflarim</h1>
            <p className="mt-1 text-body text-muted">Takliflar, javoblar va tanlovlar.</p>
          </div>
          <Link href={m ? "/takliflar/yangi" : "/tashkilot/yangi"} className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
            <Plus className="size-5" strokeWidth={1.75} aria-hidden /> Taklif berish
          </Link>
        </div>
        {offers.length ? (
          <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <OfferCard key={o.id} offer={o} />
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-card bg-surface p-10 text-center text-subhead text-muted shadow-card">Hali taklif yo&apos;q. Birinchi taklifni bering — AI mos dizaynerlarni topadi.</p>
        )}
      </div>
    );
  }
  const offers = await withOrgs(await repo.listOffers({ status: ["open"] }));
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
      <h1 className="text-large-title">Takliflar</h1>
      <p className="mt-1 text-body text-muted">Bizneslarning ochiq takliflari.</p>
      <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
        {offers.map((o) => (
          <OfferCard key={o.id} offer={o} />
        ))}
      </div>
    </div>
  );
}
