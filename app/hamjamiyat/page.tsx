import type { Metadata } from "next";
import { CommunityPage } from "@/components/pages/community";

export const metadata: Metadata = { title: "Hamjamiyat" };

export default function Page() {
  return <CommunityPage />;
}
