import type { Metadata } from "next";
import { ChatPage } from "@/components/pages/messages";

export const metadata: Metadata = { title: "Suhbat" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ id: "_" }];

export default function Page() {
  return <ChatPage />;
}
