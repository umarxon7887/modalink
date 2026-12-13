import type { Metadata } from "next";
import { OffersPage } from "@/components/pages/offers";

export const metadata: Metadata = { title: "Takliflar" };

export default function Page() {
  return <OffersPage />;
}
