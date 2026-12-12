import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewBeacon } from "@/components/work/view-beacon";
import { buttonVariants } from "@/components/ui/button-variants";
import { Avatar, Badge } from "@/components/ui/misc";
import { contactHref } from "@/lib/contact";
import { getRepo } from "@/lib/data";
import { toVersionDTOs } from "@/lib/data/dto";
import type { Version } from "@/lib/data/types";
import type { Tags } from "@/lib/schemas/analyze";
import { cn } from "@/lib/utils";

const STEP: Record<string, string> = { sketch: "Eskiz", render: "AI render", variant: "Rang varianti", edit: "Cho'tka bilan tahrir", fabric: "Mato va print" };

function caption(v: Version): string {
  if (v.kind === "sketch") return "Dizaynerning qo'lda chizgan eskizi.";
  if (v.kind === "render") return v.prompt_uz ? `Eskizdan render: "${v.prompt_uz}".` : "Eskiz fotorealistik renderga aylantirildi.";
  if (v.kind === "variant") return `Rang palitrasi: ${v.params?.palette?.hex?.join(", ") ?? ""}.`;
  if (v.kind === "edit") return v.prompt_uz ? `Belgilangan joyga o'zgarish: "${v.prompt_uz}".` : "Belgilangan joy tahrirlandi.";
  return v.prompt_uz ? `Mato: ${v.prompt_uz}.` : "Mato almashtirildi.";
}

async function load(slug: string) {
  const repo = getRepo();
  const work = await repo.getWorkBySlug(slug);
  if (!work || work.status !== "published") return null;
  const [owner, versions] = await Promise.all([repo.getProfile(work.owner_id), repo.listVersionsByIds([...new Set([...work.story_version_ids, work.cover_version_id ?? ""])].filter(Boolean))]);
  return { work, owner, versions: await toVersionDTOs(versions) };
}

export async function generateMetadata({ params }: PageProps<"/w/[slug]">): Promise<Metadata> {
  const d = await load((await params).slug);
  if (!d) return { title: "Topilmadi" };
  return {
    title: d.work.title,
    description: d.work.description ?? undefined,
    robots: d.work.visibility === "link" ? { index: false } : undefined,
  };
}

/** F8: public project story page (Behance-style vertical story), opens without an account. */
export default async function ProjectPage({ params }: PageProps<"/w/[slug]">) {
  const d = await load((await params).slug);
  if (!d) notFound();
  const { work, owner, versions } = d;
  const byId = new Map(versions.map((v) => [v.id, v]));
  const cover = byId.get(work.cover_version_id ?? "");
  const story = work.story_version_ids.map((id) => byId.get(id)).filter((v): v is NonNullable<typeof v> => Boolean(v));
  const tags = work.tags_uz as Tags | null;
  const contact = contactHref(owner?.contact_url);
  const chips = tags ? [...tags.style, tags.garment_type, ...tags.fabric, ...tags.season, ...tags.occasion].filter(Boolean) : [];

  return (
    <article className="mx-auto w-full max-w-[920px] px-4 py-8 md:px-6 md:py-12">
      <ViewBeacon workId={work.id} />
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cover.image_url} alt={work.title} className="aspect-square w-full rounded-card bg-canvas object-contain shadow-card md:aspect-[4/3]" />
      )}
      <header className="mt-8 flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="text-large-title">{work.title}</h1>
          {owner && (
            <Link href={`/d/${owner.handle}`} className="mt-3 inline-flex items-center gap-2.5">
              <Avatar name={owner.full_name} src={owner.avatar_url} size={36} />
              <span>
                <span className="block text-headline">{owner.full_name}</span>
                <span className="block text-footnote text-muted">{owner.city}</span>
              </span>
            </Link>
          )}
        </div>
        {contact && (
          <a href={contact} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "primary", size: "lg" }))}>
            <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> Dizayner bilan bog&apos;lanish
          </a>
        )}
      </header>
      {work.description && <p className="mt-5 max-w-[680px] text-body text-muted">{work.description}</p>}
      {chips.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Teglar">
          {chips.map((c, i) => (
            <li key={`${c}-${i}`}>
              <Badge tone="ai">{c}</Badge>
            </li>
          ))}
          {tags?.colors.map((c) => (
            <li key={c.hex}>
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full border border-separator bg-surface px-2 text-footnote">
                <span className="size-3 rounded-full" style={{ background: c.hex }} aria-hidden /> {c.name_uz}
              </span>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="story-h" className="mt-14">
        <h2 id="story-h" className="text-title2">Eskizdan tayyor ishgacha</h2>
        <ol className="mt-6 space-y-10">
          {story.map((v, i) => (
            <li key={v.id}>
              <p className="text-footnote font-medium text-muted">
                {i + 1}. {STEP[v.kind]}
              </p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.image_url} alt={`${STEP[v.kind]}`} className={cn("mt-2 aspect-square w-full rounded-card object-contain shadow-card md:aspect-[4/3]", v.kind === "sketch" ? "bg-white" : "bg-canvas")} loading="lazy" />
              <p className="mt-2 text-subhead text-muted">{caption(v)}</p>
            </li>
          ))}
        </ol>
      </section>
      <p className="mt-14 text-center text-footnote text-muted">ModaLink Studio&apos;da yaratilgan</p>
    </article>
  );
}
