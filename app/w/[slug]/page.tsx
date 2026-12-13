import type { Metadata } from "next";
import { WorkPage } from "@/components/pages/discovery";

export const metadata: Metadata = { title: "Ish" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ slug: "_" }];

export default function Page() {
  return <WorkPage />;
}
