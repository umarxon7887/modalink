import type { Metadata } from "next";
import { LessonPage } from "@/components/pages/account";
import { LESSONS } from "@/lib/lessons";

export const metadata: Metadata = { title: "Dars" };

/** Lessons are static content: every one is pre-rendered (no API call). */
export const generateStaticParams = () => LESSONS.map((l) => ({ lesson: l.slug }));
export const dynamicParams = false;

export default function Page() {
  return <LessonPage />;
}
