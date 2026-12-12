import { BadgeCheck, MapPin } from "lucide-react";
import type { Organization } from "@/lib/data/types";
import { ORG_KIND_UZ } from "@/lib/schemas/platform";

export function OrgLogo({ org, size = 72 }: { org: Pick<Organization, "name" | "logo_url">; size?: number }) {
  const initials = org.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return org.logo_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={org.logo_url} alt={org.name} width={size} height={size} className="rounded-[18px] object-cover" style={{ width: size, height: size }} />
  ) : (
    <span role="img" aria-label={org.name} className="inline-flex shrink-0 items-center justify-center rounded-[18px] bg-ink font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {initials}
    </span>
  );
}

/** Spec §8 StatCard: equal-width trust number. */
export function StatCard({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-[14px] bg-surface p-4 shadow-card">
      <span className="truncate text-title2 font-semibold">{value}</span>
      <span className="truncate text-footnote text-muted">{label}</span>
    </div>
  );
}

/** Spec §8 OrgHeader. */
export function OrgHeader({ org, actions, stats }: { org: Organization; actions?: React.ReactNode; stats: { value: string | number; label: string }[] }) {
  return (
    <header>
      <div className="flex flex-wrap items-start gap-5">
        <OrgLogo org={org} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-large-title">{org.name}</h1>
            {org.verified && (
              <span className="inline-flex h-6 items-center gap-1 rounded-full bg-black/[0.06] px-2.5 text-footnote font-medium text-ink">
                <BadgeCheck className="size-3.5" strokeWidth={1.75} aria-hidden /> Tasdiqlangan biznes
              </span>
            )}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-subhead text-muted">
            <span>{ORG_KIND_UZ[org.kind]}</span>
            {org.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" strokeWidth={1.75} aria-hidden /> {org.city}
              </span>
            )}
            {org.founded_year && <span>{org.founded_year}-yildan</span>}
            {org.size && <span>{org.size} xodim</span>}
          </p>
          {org.description_uz && <p className="mt-3 max-w-[720px] text-body text-ink">{org.description_uz}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>
    </header>
  );
}
