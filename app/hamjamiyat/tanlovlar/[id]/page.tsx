import type { Metadata } from "next";
import { ContestPage } from "@/components/pages/community";

export const metadata: Metadata = { title: "Tanlov" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ id: "_" }];

export default function Page() {
  return <ContestPage />;
}
