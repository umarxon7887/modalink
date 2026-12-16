import type { Metadata } from "next";
import { HandleLinkPage } from "@/components/pages/discovery";

export const metadata: Metadata = { title: "Andoza" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ handle: "_" }];

export default function Page() {
  return <HandleLinkPage />;
}
