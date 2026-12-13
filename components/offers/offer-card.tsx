import { CalendarDays, MapPin, Wallet } from "lucide-react";
import Link from "next/link";
import { MatchBadge } from "@/components/platform/match";
import { Pill, Spark } from "@/components/ui/ml";
import { formatUzs } from "@/lib/brief-parse";
import type { OfferCardDTO } from "@/lib/offers";
import { OFFER_TYPE_UZ } from "@/lib/schemas/platform";
import { cn, formatDate } from "@/lib/utils";

const STATUS_UZ: Record<string, string> = { draft: "Qoralama", open: "Ochiq", in_progress: "Jarayonda", closed: "Yopilgan", judged: "Yakunlangan" };
const STATUS_TONE: Record<string, "neutral" | "sage" | "terracotta" | "violet"> = {
  draft: "terracotta",
  open: "sage",
  in_progress: "violet",
  closed: "neutral",
  judged: "neutral",
};

/** Design v2 OfferCard: .ml-card lift, Playfair title, type/status pills, price · deadline · place, tags, optional match + action. */
export function OfferCard({ offer, score, why, action, className }: { offer: OfferCardDTO; score?: number | null; why?: string | null; action?: React.ReactNode; className?: string }) {
  const tags = offer.tags_uz ? [...offer.tags_uz.style, offer.tags_uz.garment_type, ...offer.tags_uz.season].filter(Boolean).slice(0, 4) : [];
  return (
    <article className={cn("ml-card lift flex h-full flex-col p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Pill tone="neutral" size="sm">
            {OFFER_TYPE_UZ[offer.type]}
          </Pill>
          {offer.status !== "open" && (
            <Pill tone={STATUS_TONE[offer.status] ?? "neutral"} size="sm">
              {STATUS_UZ[offer.status]}
            </Pill>
          )}
        </div>
        {score != null && <MatchBadge score={score} label="Sizga" />}
      </div>
      <h3 className="serif mt-3 text-[20px] leading-snug">
        <Link href={`/takliflar/${offer.id}`} className="hover:text-violet-2 hover:underline">
          {offer.title_uz}
        </Link>
      </h3>
      {offer.org && <p className="mt-0.5 text-[13px] font-semibold text-grey-1">{offer.org.name}</p>}
      <dl className="mt-3.5 grid grid-cols-3 gap-2 rounded-[12px] bg-ivory px-3 py-2.5 text-[12px]">
        <div className="flex min-w-0 items-center gap-1.5">
          <dt className="sr-only">Byudjet</dt>
          <Wallet className="size-3.5 shrink-0 text-grey-1" strokeWidth={1.75} aria-hidden />
          <dd className="truncate font-semibold text-ink">{formatUzs(offer.budget_uzs)}</dd>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <dt className="sr-only">Muddat</dt>
          <CalendarDays className="size-3.5 shrink-0 text-grey-1" strokeWidth={1.75} aria-hidden />
          <dd className="truncate font-semibold text-ink">{offer.deadline ? formatDate(offer.deadline) : "—"}</dd>
        </div>
        <div className="flex min-w-0 items-center gap-1.5">
          <dt className="sr-only">Joylashuv</dt>
          <MapPin className="size-3.5 shrink-0 text-grey-1" strokeWidth={1.75} aria-hidden />
          <dd className="truncate font-semibold text-ink">{offer.location_uz ?? "—"}</dd>
        </div>
      </dl>
      {tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Teglar">
          {tags.map((t) => (
            <li key={t} className="rounded-pill border border-line bg-white px-2.5 py-0.5 text-[12px] font-medium text-grey-1">
              {t}
            </li>
          ))}
        </ul>
      )}
      {why && (
        <p className="mt-3 flex items-start gap-1.5 rounded-[12px] bg-violet-soft/60 px-3 py-2 text-[12.5px] text-ink">
          <Spark className="mt-0.5 size-3.5 shrink-0 text-violet" />
          <span>
            <span className="font-bold text-violet-2">Nega mos: </span>
            {why}
          </span>
        </p>
      )}
      {action && <div className="mt-auto pt-4">{action}</div>}
    </article>
  );
}
