import type { Metadata } from "next";
import { NewOrgPage } from "@/components/pages/account";

export const metadata: Metadata = { title: "Tashkilot" };

export default function Page() {
  return <NewOrgPage />;
}
