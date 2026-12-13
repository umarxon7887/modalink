import type { Metadata } from "next";
import { StudioPage } from "@/components/pages/account";

export const metadata: Metadata = { title: "Studio" };

export default function Page() {
  return <StudioPage />;
}
