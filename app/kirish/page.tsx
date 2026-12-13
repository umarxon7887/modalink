import type { Metadata } from "next";
import { SignInPage } from "@/components/pages/account";

export const metadata: Metadata = { title: "Kirish" };

export default function Page() {
  return <SignInPage />;
}
