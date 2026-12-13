import type { Metadata } from "next";
import { NewProfilePage } from "@/components/pages/account";

export const metadata: Metadata = { title: "Profil" };

export default function Page() {
  return <NewProfilePage />;
}
