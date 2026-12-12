import { ArrowRight, BookOpen } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { NewWorkButton, ToolCards } from "@/components/studio/home/studio-actions";
import { WorkCard } from "@/components/work-card";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { requireProfilePage } from "@/lib/data/session";
import { LESSONS } from "@/lib/lessons";

export const metadata: Metadata = { title: "Studio" };

export default async function StudioPage() {
  const profile = await requireProfilePage("/studio");
  const works = await toWorkCards(await getRepo().listWorksByOwner(profile.id));
  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-12 px-4 py-8 md:px-6 md:py-10">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-large-title">Salom, {profile.full_name.split(" ")[0]}! Bugun nima yaratamiz?</h1>
          <p className="mt-2 text-body text-muted">Bu yangi dizaynerlar uchun bepul AI studiya. Kuniga 20 ta render bepul.</p>
        </div>
        <NewWorkButton />
      </section>

      <section aria-labelledby="tools-h">
        <h2 id="tools-h" className="mb-4 text-title2">Vositalar</h2>
        <ToolCards />
      </section>

      <section aria-labelledby="works-h">
        <h2 id="works-h" className="mb-4 text-title2">Mening ishlarim</h2>
        {works.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-5">
            {works.map((w) => (
              <WorkCard key={w.id} work={w} href={`/studio/${w.id}`} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-card border border-dashed border-separator bg-surface/60 px-6 py-14 text-center">
            <p className="text-headline">Hali ish yo&apos;q. Birinchi eskizingizni yuklang</p>
            <p className="mb-5 mt-1 text-subhead text-muted">Eskiz yuklang yoki shablondan boshlab chizing.</p>
            <NewWorkButton label="Eskiz yuklash" size="md" />
          </div>
        )}
      </section>

      <section aria-labelledby="learn-h">
        <h2 id="learn-h" className="mb-4 text-title2">O&apos;rganish</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {LESSONS.map((l) => (
            <Link key={l.slug} href={`/learn/${l.slug}`} className="pressable group flex flex-col rounded-card bg-surface p-5 shadow-card hover:shadow-pop">
              <BookOpen className="size-6 text-ink" strokeWidth={1.75} aria-hidden />
              <h3 className="mt-4 text-headline">{l.title}</h3>
              <p className="mt-1 flex-1 text-subhead text-muted">{l.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-footnote font-medium text-primary-text">
                {l.minutes} daqiqa o&apos;qish <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
