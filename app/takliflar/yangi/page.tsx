import type { Metadata } from "next";
import { NewOfferPage } from "@/components/pages/offers";

export const metadata: Metadata = { title: "Taklif berish" };

export default function Page() {
  return <NewOfferPage />;
}
