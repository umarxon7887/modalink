import type { Metadata } from "next";
import { KatalogPage } from "@/components/pages/discovery";

export const metadata: Metadata = { title: "Katalog" };

export default function Page() {
  return <KatalogPage />;
}
