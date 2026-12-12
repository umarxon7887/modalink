import { CalendarDays, MapPin, Wallet } from "lucide-react";
import Link from "next/link";
import { MatchBadge } from "@/components/platform/match";
import { formatUzs } from "@/lib/brief-parse";
import type { OfferCardDTO } from "@/lib/offers";
import { OFFER_TYPE_UZ } from "@/lib/schemas/platform";
import { cn } from "@/lib/utils";

const STATUS_UZ: Record<string, string> = { draft: "Qoralama", open: "Ochiq", in_progress: "Jarayonda", closed: "Yopilgan", judged: "Yakunlangan" };

/** Spec §8 OfferCard: type badge, title, price · deadline · place, tags, optional match + action. */
export function OfferCard({ offer, score, why, action, className }: { offer: OfferCardDTO; score?: number | null; why?: string | null; action?: React.ReactNode; className?: string }) {
  const tags = offer.tags_uz ? [...offer.tags_uz.style, offer.tags_uz.garment_type, ...offer.tags_uz.season].filter(Boolean).slice(0, 4) : [];
  return (
    <article className={cn("flex h-full flex-col rounded-card bg-surface p-5 shadow-card", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex h-6 items-center rounded-full bg-black/[0.06] px-2.5 text-footnote font-medium">{OFFER_TYPE_UZ[offer.type]}</span>
          {offer.status !== "open" && <span className="inline-flex h-6 items-center rounded-full border border-separator px-2.5 text-footnote">{STATUS_UZ[offer.status]}</span>}
        </div>
        {score != null && <MatchBadge score={score} label="Sizga" />}
      </div>
      <h3 className="mt-3 text-headline">
        <Link href={`/takliflar/${offer.id}`} className="hover:underline">
          {offer.title_uz}
        </Link>
      </h3>
      {offer.org && <p className="text-footnote text-muted">{offer.org.name}</p>}
      <dl className="mt-3 grid grid-cols-3 gap-2 text-footnote">
        <div className="flex min-w-0 items-center gap-1">
          <dt className="sr-only">Byudjet</dt>
          <Wallet className="size-3.5 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
          <dd className="truncate">{formatUzs(offer.budget_uzs)}</dd>
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <dt className="sr-only">Muddat</dt>
          <CalendarDays className="size-3.5 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
          <dd className="truncate">{offer.deadline ? new Date(offer.deadline).toLocaleDateString("uz-UZ") : "—"}</dd>
        </div>
        <div className="flex min-w-0 items-center gap-1">
          <dt className="sr-only">Joylashuv</dt>
          <MapPin className="size-3.5 shrink-0 text-muted" strokeWidth={1.75} aria-hidden />
          <dd className="truncate">{offer.location_uz ?? "—"}</dd>
        </div>
      </dl>
      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Teglar">
          {tags.map((t) => (
            <li key={t} className="rounded-full border border-separator px-2 py-0.5 text-footnote">
              {t}
            </li>
          ))}
        </ul>
      )}
      {why && (
        <p className="mt-3 text-footnote">
          <span className="font-semibold text-ai">Nega mos: </span>
          {why}
        </p>
      )}
      {action && <div className="mt-auto pt-4">{action}</div>}
    </article>
  );
}
