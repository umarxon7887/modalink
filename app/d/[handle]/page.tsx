import { GraduationCap, MapPin, MessageCircle, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Badge } from "@/components/ui/misc";
import { ContactDialog } from "@/components/chat/contact-dialog";
import { WorkCard } from "@/components/work-card";
import { getCurrentProfile } from "@/lib/data/session";
import { contactHref } from "@/lib/contact";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { cn } from "@/lib/utils";

const OPEN: Record<string, string> = { freelance: "Frilans", internship: "Amaliyot", fulltime: "Doimiy ish" };

export async function generateMetadata({ params }: PageProps<"/d/[handle]">): Promise<Metadata> {
  const p = await getRepo().getProfileByHandle((await params).handle);
  return { title: p?.full_name ?? "Dizayner" };
}

export default async function ProfilePage({ params }: PageProps<"/d/[handle]">) {
  const repo = getRepo();
  const profile = await repo.getProfileByHandle((await params).handle);
  if (!profile) notFound();
  const works = await toWorkCards(await repo.listWorksByOwner(profile.id, { publishedOnly: true, publicOnly: true }));
  const summary = profile.style_summary;
  const contact = contactHref(profile.contact_url);
  const ready = profile.open_to.length > 0;
  const viewer = await getCurrentProfile().catch(() => null);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6 md:py-12">
      <header className="flex flex-wrap items-start gap-6">
        <Avatar name={profile.full_name} src={profile.avatar_url} size={96} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-large-title">{profile.full_name}</h1>
            {ready && <Badge tone="ready">Ishga tayyor</Badge>}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-subhead text-muted">
            {profile.city && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-4" strokeWidth={1.75} aria-hidden /> {profile.city}
              </span>
            )}
            {profile.school && (
              <span className="inline-flex items-center gap-1">
                <GraduationCap className="size-4" strokeWidth={1.75} aria-hidden /> {profile.school}
                {profile.grad_year ? `, ${profile.grad_year}` : ""}
              </span>
            )}
          </p>
          {ready && <p className="mt-2 text-footnote text-muted">Ochiq: {profile.open_to.map((o) => OPEN[o] ?? o).join(", ")}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {contact && (
            <a href={contact} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
              <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> Telegram
            </a>
          )}
          {viewer?.id !== profile.id && <ContactDialog toProfileId={profile.id} toName={profile.full_name} viewerRole={viewer?.role ?? null} />}
        </div>
      </header>

      {summary && summary.styles.length > 0 && (
        <section aria-labelledby="style-h" className="mt-8 rounded-card bg-ai-soft p-5" data-testid="style-summary">
          <h2 id="style-h" className="flex items-center gap-1.5 text-headline text-ai">
            <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI uslub xulosasi
          </h2>
          <p className="mt-2 text-title2 font-semibold capitalize">{summary.styles.map((s) => `${s.name} ${s.share}%`).join(" · ")}</p>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full" aria-hidden>
            {summary.styles.map((s, i) => (
              <span key={s.name} style={{ width: `${s.share}%`, opacity: 1 - i * 0.3 }} className="bg-ai" />
            ))}
          </div>
          {summary.palette.length > 0 && (
            <div className="mt-4 flex items-center gap-2">
              <span className="text-footnote text-muted">Umumiy palitra:</span>
              {summary.palette.map((h) => (
                <span key={h} title={h} className="size-6 rounded-full border border-black/10" style={{ background: h }} />
              ))}
            </div>
          )}
        </section>
      )}

      <section aria-labelledby="works-h" className="mt-10">
        <h2 id="works-h" className="mb-4 text-title2">Ishlar</h2>
        {works.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {works.map((w) => (
              <WorkCard key={w.id} work={w} href={`/w/${w.slug}`} />
            ))}
          </div>
        ) : (
          <p className="text-subhead text-muted">Hali nashr qilingan ish yo&apos;q.</p>
        )}
      </section>
    </div>
  );
}
