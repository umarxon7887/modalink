import type { Metadata } from "next";
import { FairsPage } from "@/components/pages/fair";

export const metadata: Metadata = { title: "Yarmarka" };

export default function Page() {
  return <FairsPage />;
}
