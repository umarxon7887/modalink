import type { Metadata } from "next";
import { OfferPage } from "@/components/pages/offers";

export const metadata: Metadata = { title: "Taklif" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ id: "_" }];

export default function Page() {
  return <OfferPage />;
}
