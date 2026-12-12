import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { OfferCard } from "@/components/offers/offer-card";
import { buttonVariants } from "@/components/ui/button-variants";
import { getRepo } from "@/lib/data";
import { requireProfilePage } from "@/lib/data/session";
import { withOrgs } from "@/lib/offers";
import { STAGE_UZ } from "@/lib/schemas/platform";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Takliflar" };

const TABS = [
  { key: "mos", label: "Menga mos" },
  { key: "hammasi", label: "Hammasi" },
  { key: "javoblar", label: "Mening javoblarim" },
] as const;

/** Business: own offers. Designer: Menga mos · Hammasi · Mening javoblarim (spec §4.8). */
export default async function OffersPage({ searchParams }: PageProps<"/takliflar">) {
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

  const tab = (await searchParams).tab === "hammasi" ? "hammasi" : (await searchParams).tab === "javoblar" ? "javoblar" : "mos";
  const matches = await repo.listOfferMatches({ designerId: profile.id });
  const mmap = new Map(matches.map((m) => [m.offer_id, m]));
  const apps = await repo.listApplications({ designerId: profile.id });
  let offers =
    tab === "mos"
      ? await repo.listOffers({ ids: matches.map((m) => m.offer_id), status: ["open"] })
      : tab === "javoblar"
        ? await repo.listOffers({ ids: apps.map((a) => a.offer_id) })
        : await repo.listOffers({ status: ["open"] });
  if (tab === "mos") offers = offers.sort((a, b) => (mmap.get(b.id)?.score ?? 0) - (mmap.get(a.id)?.score ?? 0));
  const cards = await withOrgs(offers);
  const appBy = new Map(apps.map((a) => [a.offer_id, a]));
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
      <h1 className="text-large-title">Takliflar</h1>
      <p className="mt-1 text-body text-muted">Bizneslarning takliflari — AI sizning ishlaringizga qarab moslarini tanlaydi.</p>
      <nav aria-label="Takliflar bo'limlari" className="mt-5 flex w-fit rounded-[10px] bg-black/[0.06] p-0.5">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/takliflar?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("rounded-[8px] px-4 py-1.5 text-footnote font-medium", tab === t.key ? "bg-surface shadow-sm" : "hover:bg-black/[0.04]")}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {cards.length ? (
        <div className="mt-6 grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="offer-list">
          {cards.map((o) => {
            const m = mmap.get(o.id);
            const a = appBy.get(o.id);
            return (
              <OfferCard
                key={o.id}
                offer={o}
                score={m?.score ?? null}
                why={m?.why_uz ?? null}
                action={
                  a ? (
                    <span className="text-footnote text-muted">Javobingiz: {STAGE_UZ[a.stage]}</span>
                  ) : (
                    <Link href={`/takliflar/${o.id}`} className={cn(buttonVariants({ variant: "primary", size: "sm" }))}>
                      Javob berish
                    </Link>
                  )
                }
              />
            );
          })}
        </div>
      ) : (
        <p className="mt-10 rounded-card bg-surface p-10 text-center text-subhead text-muted shadow-card">
          {tab === "mos" ? "Hozircha sizga mos taklif yo'q. Ko'proq ish nashr qiling — AI uslubingizni yaxshiroq tushunadi." : tab === "javoblar" ? "Siz hali javob bermagansiz." : "Ochiq taklif yo'q."}
        </p>
      )}
    </div>
  );
}
