"use client";
/** Client views: fairs list and fair page (formerly server pages). */
import Link from "next/link";
import { InfoPill } from "@/components/community/contest";
import { CancelMeeting, Recommendations, RegisterButtons } from "@/components/fair/fair-actions";
import { OrgLogo, StatCard } from "@/components/org/org-header";
import { PageData } from "@/components/page-data";
import { Card } from "@/components/ui/misc";
import { assetUrl } from "@/lib/api-client";
import { formatDate } from "@/lib/utils";

export function FairsPage() {
  return (
    <PageData name="fairs">
      {({ events }) => (
        <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
          <h1 className="text-large-title">Yarmarkalar</h1>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {events.map((e) => (
              <li key={e.id}>
                <Link href={`/yarmarka/${e.slug}`}>
                  <Card className="h-full p-5 hover:shadow-pop">
                    <p className="text-footnote text-muted">
                      {formatDate(e.starts_at)} · {e.venue_uz}
                    </p>
                    <h2 className="mt-1 text-headline">{e.title_uz}</h2>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
          {!events.length && <Card className="mt-6 p-10 text-center text-subhead text-muted">Hozircha yarmarka yo&apos;q.</Card>}
        </div>
      )}
    </PageData>
  );
}

const hhmm = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

/** Spec §4.9 "Yarmarka — tadbir sahifasi". */
export function FairPage() {
  return (
    <PageData name="fair" route="/yarmarka/[slug]">
      {({ event, viewerRole, registered, orgs, designerCount, openOfferCount, recs, mine }) => {
        const orgName = new Map(orgs.map((o) => [o.id, o.name]));
        return (
          <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 md:px-6">
            <title>{`${event.title_uz} · ModaLink`}</title>
            <section className="grid overflow-hidden rounded-card bg-ink text-white shadow-card md:grid-cols-[1.3fr_1fr]" aria-labelledby="fair-h">
              <div className="flex flex-col p-6 md:p-8">
                <span className="w-fit rounded-full bg-white/15 px-2.5 py-0.5 text-footnote font-medium">Yarmarka · {event.registration_open ? "Ro'yxat ochiq" : "Ro'yxat yopiq"}</span>
                <h1 id="fair-h" className="mt-3 text-large-title">{event.title_uz}</h1>
                <p className="mt-2 text-body text-white/85">{event.description_uz}</p>
                <div className="mt-5 grid grid-cols-3 gap-2">
                  <InfoPill label="Sana" value={formatDate(event.starts_at)} />
                  <InfoPill label="Joy" value={event.venue_uz ?? "—"} />
                  <InfoPill label="Ishtirok" value="Bepul" />
                </div>
                <div className="mt-5">
                  <RegisterButtons slug={event.slug} role={viewerRole} registered={registered} />
                </div>
              </div>
              <div className="relative hidden min-h-[280px] md:block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={event.cover_path ?? assetUrl("/demo/seed/22-chopon.png")} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard value={orgs.length} label="Ishtirokchi bizneslar" />
              <StatCard value={designerCount} label="Ro'yxatdagi dizaynerlar" />
              <StatCard value={openOfferCount} label="Ochiq takliflar" />
              <StatCard value="10 daq" label="Har bir suhbat" />
            </div>

            <div className="grid items-stretch gap-6 lg:grid-cols-[1fr_380px]">
              <section aria-labelledby="biz-h" className="flex flex-col">
                <h2 id="biz-h" className="mb-3 text-title2">Ishtirokchi bizneslar</h2>
                <ul className="grid flex-1 auto-rows-fr items-stretch gap-4 sm:grid-cols-2" data-testid="fair-businesses">
                  {orgs.map((o) => (
                    <li key={o.id}>
                      <Card className="flex h-full flex-col gap-2 p-4">
                        <div className="flex items-center gap-3">
                          <OrgLogo org={o} size={44} />
                          <div className="min-w-0">
                            <Link href={`/t/${o.slug}`} className="block truncate text-headline hover:underline">
                              {o.name}
                            </Link>
                            <p className="truncate text-footnote text-muted">{o.city}</p>
                          </div>
                        </div>
                        <p className="line-clamp-2 text-subhead">{o.description_uz}</p>
                        <ul className="mt-auto flex flex-wrap gap-1.5">
                          {(o.tags ?? []).slice(0, 3).map((t) => (
                            <li key={t} className="rounded-full border border-separator px-2 py-0.5 text-footnote">
                              {t}
                            </li>
                          ))}
                        </ul>
                      </Card>
                    </li>
                  ))}
                </ul>
              </section>
              <aside className="flex flex-col gap-4">
                {viewerRole === "designer" && recs.length > 0 && <Recommendations recs={recs} />}
                {mine.length > 0 && (
                  <Card className="p-5" data-testid="my-meetings">
                    <h2 className="text-headline">Mening uchrashuvlarim</h2>
                    <ul className="mt-2 divide-y divide-separator/70">
                      {mine.map((s) => (
                        <li key={s.id} className="flex items-center justify-between py-2 text-subhead">
                          <span>
                            <strong>{hhmm(s.starts_at)}</strong> · {orgName.get(s.org_id)}
                          </span>
                          <CancelMeeting slotId={s.id} />
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
                <Card className="flex-1 p-5">
                  <h2 className="text-headline">Dastur</h2>
                  <ul className="mt-2 space-y-2">
                    {(event.program ?? []).map((p) => (
                      <li key={p.time + p.title_uz} className="grid grid-cols-[56px_1fr] gap-2 text-subhead">
                        <span className="font-semibold">{p.time}</span>
                        <span>{p.title_uz}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </aside>
            </div>
          </div>
        );
      }}
    </PageData>
  );
}
