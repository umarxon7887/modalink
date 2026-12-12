import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InfoPill } from "@/components/community/contest";
import { CancelMeeting, Recommendations, RegisterButtons } from "@/components/fair/fair-actions";
import { OrgLogo, StatCard } from "@/components/org/org-header";
import { Card } from "@/components/ui/misc";
import { getRepo } from "@/lib/data";
import { getCurrentProfile } from "@/lib/data/session";
import { recommendBusinesses } from "@/lib/fair-service";
import { formatDate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/yarmarka/[slug]">): Promise<Metadata> {
  const e = await getRepo().getEventBySlug((await params).slug);
  return { title: e?.title_uz ?? "Yarmarka" };
}

const hhmm = (iso: string) => {
  const d = new Date(new Date(iso).getTime() + 5 * 3600_000);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};

/** Spec §4.9 "Yarmarka — tadbir sahifasi". */
export default async function FairPage({ params }: PageProps<"/yarmarka/[slug]">) {
  const repo = getRepo();
  const event = await repo.getEventBySlug((await params).slug);
  if (!event) notFound();
  const viewer = await getCurrentProfile().catch(() => null);
  const [participants, slots, openOffers] = await Promise.all([repo.listParticipants(event.id), repo.listSlots(event.id), repo.listOffers({ status: ["open"] })]);
  const orgIds = [...new Set(participants.filter((p) => p.role === "business" && p.org_id).map((p) => p.org_id!))];
  const orgs = await repo.listOrgs(orgIds);
  const registered = !!viewer && participants.some((p) => p.profile_id === viewer.id);
  const recs = viewer?.role === "designer" ? await recommendBusinesses(viewer, event) : [];
  const mine = viewer ? slots.filter((s) => s.booked_by === viewer.id) : [];
  const orgName = new Map(orgs.map((o) => [o.id, o.name]));

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 md:px-6">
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
            <RegisterButtons slug={event.slug} role={viewer?.role ?? null} registered={registered} />
          </div>
        </div>
        <div className="relative hidden min-h-[280px] md:block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={event.cover_path ?? "/demo/seed/22-chopon.png"} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard value={orgs.length} label="Ishtirokchi bizneslar" />
        <StatCard value={participants.filter((p) => p.role === "designer").length} label="Ro'yxatdagi dizaynerlar" />
        <StatCard value={openOffers.filter((o) => orgIds.includes(o.org_id)).length} label="Ochiq takliflar" />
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
          {viewer?.role === "designer" && recs.length > 0 && <Recommendations recs={JSON.parse(JSON.stringify(recs))} />}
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
}
