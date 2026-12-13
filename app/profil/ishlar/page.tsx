import type { Metadata } from "next";
import { FirstWorksPage } from "@/components/pages/account";

export const metadata: Metadata = { title: "Ishlaringiz" };

export default function Page() {
  return <FirstWorksPage />;
}
