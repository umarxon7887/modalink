import type { Metadata } from "next";
import { FairPage } from "@/components/pages/fair";

export const metadata: Metadata = { title: "Yarmarka" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ slug: "_" }];

export default function Page() {
  return <FairPage />;
}
