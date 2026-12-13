import type { Metadata } from "next";
import { RoomsPage } from "@/components/pages/community";

export const metadata: Metadata = { title: "G'oya xonalari" };

export default function Page() {
  return <RoomsPage />;
}
