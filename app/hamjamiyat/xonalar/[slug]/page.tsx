import type { Metadata } from "next";
import { RoomPage } from "@/components/pages/community";

export const metadata: Metadata = { title: "G'oya xonasi" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ slug: "_" }];

export default function Page() {
  return <RoomPage />;
}
