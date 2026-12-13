import type { Metadata } from "next";
import { OrgPage } from "@/components/pages/discovery";

export const metadata: Metadata = { title: "Tashkilot" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ slug: "_" }];

export default function Page() {
  return <OrgPage />;
}
