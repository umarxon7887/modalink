import type { Metadata } from "next";
import { ContestsPage } from "@/components/pages/community";

export const metadata: Metadata = { title: "Tanlovlar" };

export default function Page() {
  return <ContestsPage />;
}
