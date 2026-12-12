import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LESSONS } from "@/lib/lessons";

export async function generateMetadata({ params }: PageProps<"/learn/[lesson]">): Promise<Metadata> {
  const { lesson } = await params;
  return { title: LESSONS.find((l) => l.slug === lesson)?.title ?? "Dars" };
}

export default async function LessonPage({ params }: PageProps<"/learn/[lesson]">) {
  const { lesson } = await params;
  const l = LESSONS.find((x) => x.slug === lesson);
  if (!l) notFound();
  return (
    <article className="mx-auto w-full max-w-[680px] px-6 py-10">
      <Link href="/studio" className="inline-flex items-center gap-1 text-subhead text-primary-text">
        <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden /> Studio
      </Link>
      <p className="mt-6 text-footnote text-muted">Dars · {l.minutes} daqiqa</p>
      <h1 className="mt-1 text-large-title">{l.title}</h1>
      <p className="mt-3 text-body text-muted">{l.summary}</p>
      {l.sections.map((s, i) => (
        <section key={s.heading} className="mt-8">
          <h2 className="text-title2">{i + 1}. {s.heading}</h2>
          <p className="mt-2 text-body leading-7">{s.body}</p>
        </section>
      ))}
    </article>
  );
}
