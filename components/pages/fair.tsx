"use client";
/** Client views: fairs list and fair page (Design v2, prototype 13-yarmarka). */
import { ArrowRight, CalendarDays, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { CancelMeeting, Recommendations, RegisterButtons } from "@/components/fair/fair-actions";
import { OrgLogo } from "@/components/org/org-header";
import { PageData } from "@/components/page-data";
import { AIBox, Breadcrumbs, CountUp, EmptyState, HeroBanner, Media, PageHeader, Pill, SectionHeader } from "@/components/ui/ml";
import { formatDate } from "@/lib/utils";

function splitAccent(title: string): [string, string] {
  const parts = title.trim().split(/\s+/);
  if (parts.length < 2) return ["", title];
  return [`${parts.slice(0, -1).join(" ")} `, parts[parts.length - 1]];
}

export function FairsPage() {
  return (
    <PageData name="fairs">
      {({ events }) => (
        <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-6">
          <PageHeader
            eyebrow={<Breadcrumbs items={[{ label: "Yarmarka" }]} />}
            title={
              <>
                Yarmarkalar va <em>tadbirlar</em>
              </>
            }
            sub="Dizaynerlar, atelye va brendlar uchrashadigan jonli ko'rgazmalar."
          />
          {events.length ? (
            <ul className="stagger grid gap-5 md:grid-cols-2">
              {events.map((e) => (
                <li key={e.id}>
                  <Link href={`/yarmarka/${e.slug}`} className="ml-card lift group block overflow-hidden">
                    <div className="relative h-48 overflow-hidden">
                      <Media src="/media/hero/yarmarka.webp" alt={e.title_uz ?? "Yarmarka"} className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]" sizes="600px" />
                    </div>
                    <div className="p-5">
                      <p className="flex flex-wrap items-center gap-3 text-[12.5px] font-semibold text-grey-1">
                        {e.starts_at && (
                          <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" strokeWidth={1.7} aria-hidden /> {formatDate(e.starts_at)}
                          </span>
                        )}
                        {e.venue_uz && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" strokeWidth={1.7} aria-hidden /> {e.venue_uz}
                          </span>
                        )}
                      </p>
                      <h2 className="serif mt-2 text-[24px] leading-snug group-hover:text-violet-2">{e.title_uz}</h2>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Hozircha yarmarka yo'q" text="Yaqin kunlarda yangi moda yarmarkalari e'lon qilinadi." image="/media/hero/yarmarka.webp" />
          )}
        </div>
      )}
    </PageData>
  );
}

const hhmm = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

function countdownParts(startsAt: string | null) {
  if (!startsAt) return null;
  const diff = Math.max(0, new Date(startsAt).getTime() - Date.now());
  const mins = Math.floor(diff / 60_000);
  const days = Math.floor(mins / (60 * 24));
  const hours = Math.floor((mins % (60 * 24)) / 60);
  const remMins = mins % 60;
  return [
    [String(days), "kun"],
    [String(hours).padStart(2, "0"), "soat"],
    [String(remMins).padStart(2, "0"), "daqiqa"],
  ] as const;
}

/** Spec §4.9 "Yarmarka — tadbir sahifasi" (Design v2, prototype 13-yarmarka). */
export function FairPage() {
  return (
    <PageData name="fair" route="/yarmarka/[slug]">
      {({ event, viewerRole, registered, orgs, designerCount, openOfferCount, recs, mine }) => {
        const orgName = new Map(orgs.map((o) => [o.id, o.name]));
        const [lead, accent] = splitAccent(event.title_uz ?? "Yarmarka");
        const cd = countdownParts(event.starts_at);
        return (
          <div className="page-rise mx-auto flex w-full max-w-[1280px] flex-col gap-6">
            <title>{`${event.title_uz} · ModaLink`}</title>

            <HeroBanner tone="dark" image={event.cover_path ?? "/media/hero/yarmarka.webp"} imageFrom="left-[28%]" className="min-h-[260px]">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-[580px]">
                  <Pill tone={event.registration_open ? "sage" : "neutral"} size="md">
                    {event.registration_open && <span className="ready-dot size-[7px] rounded-full bg-sage" aria-hidden />}
                    {event.registration_open ? "Ro'yxatdan o'tish ochiq" : "Ro'yxat yopiq"}
                  </Pill>
                  <h1 id="fair-h" className="mt-3 text-[36px] leading-[1.08] text-white md:text-[44px]">
                    {lead}
                    <em className="text-[#C8B6F2]">{accent}</em>
                  </h1>
                  {event.description_uz && <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#CFCAC2]">{event.description_uz}</p>}
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[#CFCAC2]">
                    {event.starts_at && (
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="size-4" strokeWidth={1.7} aria-hidden /> {formatDate(event.starts_at)}
                      </span>
                    )}
                    {event.venue_uz && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-4" strokeWidth={1.7} aria-hidden /> {event.venue_uz}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="size-4" strokeWidth={1.7} aria-hidden /> {orgs.length} stend · {designerCount} dizayner
                    </span>
                  </p>
                  <div className="mt-5">
                    <RegisterButtons slug={event.slug} role={viewerRole} registered={registered} />
                  </div>
                </div>

                {cd && (
                  <div className="w-fit rounded-card bg-white/95 px-5 py-3.5 text-ink shadow-card">
                    <p className="eyebrow text-grey-1">Boshlanishiga</p>
                    <div className="mt-1 flex gap-4">
                      {cd.map(([v, l]) => (
                        <div key={l} className="text-center">
                          <span className="serif block text-[26px] leading-none text-ink">{v}</span>
                          <span className="text-[11.5px] font-medium text-grey-1">{l}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </HeroBanner>

            <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
              <div className="flex min-w-0 flex-col gap-5">
                <section aria-labelledby="biz-h">
                  <SectionHeader id="biz-h" title="Ishtirokchi bizneslar" count={orgs.length} />
                  {orgs.length ? (
                    <ul className="stagger grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2" data-testid="fair-businesses">
                      {orgs.map((o) => (
                        <li key={o.id}>
                          <article className="ml-card lift flex h-full flex-col gap-3 p-4">
                            <div className="flex items-center gap-3">
                              <OrgLogo org={o} size={46} />
                              <div className="min-w-0 flex-1">
                                <Link href={`/t/${o.slug}`} className="block truncate text-[15px] font-bold text-ink hover:text-violet-2 hover:underline">
                                  {o.name}
                                  {o.verified && <span className="ml-1 text-violet">✓</span>}
                                </Link>
                                <p className="truncate text-[12px] text-grey-1">{o.city ?? "O'zbekiston"}</p>
                              </div>
                            </div>
                            {o.description_uz && <p className="line-clamp-2 text-[13.5px] leading-relaxed text-grey-1">{o.description_uz}</p>}
                            <ul className="mt-auto flex flex-wrap gap-1.5">
                              {(o.tags ?? []).slice(0, 3).map((t) => (
                                <li key={t} className="rounded-pill border border-line bg-ivory px-2.5 py-0.5 text-[12px] font-medium text-grey-1">
                                  {t}
                                </li>
                              ))}
                            </ul>
                          </article>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <EmptyState title="Hali stendlar yo'q" text="Bizneslar ro'yxatdan o'tgach shu yerda ko'rinadi." image="/media/hero/yarmarka.webp" />
                  )}
                </section>

                {viewerRole === "designer" && recs.length > 0 && (
                  <AIBox className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-bold text-ink">AI sizga marshrut tuzdi</p>
                      <p className="text-[12.5px] text-grey-1">Uslubingizga mos {recs.length} ta biznes uchrashuvi va stendlar · har biri 10 daqiqa</p>
                    </div>
                    <a href="#fair-recs" className="btn-violet btn-lift inline-flex h-[34px] items-center gap-1.5 rounded-[10px] bg-violet px-3.5 text-[13px] font-bold text-white">
                      Marshrutni ko&apos;rish <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
                    </a>
                  </AIBox>
                )}
              </div>

              <aside className="flex flex-col gap-4">
                {viewerRole === "designer" && recs.length > 0 && <Recommendations recs={recs} />}

                {mine.length > 0 && (
                  <section className="ml-card p-5" data-testid="my-meetings">
                    <h2 className="serif text-[20px]">Mening uchrashuvlarim</h2>
                    <ul className="mt-3 divide-y divide-line">
                      {mine.map((s) => (
                        <li key={s.id} className="flex items-center justify-between gap-2 py-2.5 text-[13.5px]">
                          <span>
                            <strong className="font-bold text-violet-2">{hhmm(s.starts_at)}</strong> · {orgName.get(s.org_id)}
                          </span>
                          <CancelMeeting slotId={s.id} />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <section className="ml-card p-5">
                  <h2 className="serif text-[20px]">Dastur</h2>
                  {(event.program ?? []).length ? (
                    <ul className="mt-3.5 space-y-3">
                      {(event.program ?? []).map((p) => (
                        <li key={p.time + p.title_uz} className="flex items-start gap-3">
                          <span className="w-12 shrink-0 pt-0.5 text-[13px] font-bold text-violet-2">{p.time}</span>
                          <div className="min-w-0 flex-1 border-l-2 border-line pl-3">
                            <p className="text-[13.5px] font-bold text-ink">{p.title_uz}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[13px] text-grey-1">Dastur tez orada e&apos;lon qilinadi.</p>
                  )}
                </section>

                <section className="ml-card grid grid-cols-2 gap-4 p-5" aria-label="Yarmarka ko'rsatkichlari">
                  {[
                    [orgs.length, "Biznes"],
                    [designerCount, "Dizayner"],
                    [openOfferCount, "Ochiq taklif"],
                    ["10 daq", "Har bir suhbat"],
                  ].map(([v, l]) => (
                    <div key={String(l)}>
                      <CountUp value={v} className="serif block text-[26px] leading-[1.1] text-ink" />
                      <span className="text-[12.5px] text-grey-1">{l}</span>
                    </div>
                  ))}
                </section>

                {orgs.length > 0 && (
                  <section className="ml-card p-5">
                    <h2 className="serif text-[20px]">Hamkor brendlar</h2>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {orgs.slice(0, 4).map((o) => (
                        <Link key={o.id} href={`/t/${o.slug}`} className="serif truncate rounded-[10px] bg-ivory px-3 py-2.5 text-center text-[14.5px] text-ink transition-colors hover:bg-ivory-2 hover:text-violet-2">
                          {o.name}
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </aside>
            </div>
          </div>
        );
      }}
    </PageData>
  );
}
