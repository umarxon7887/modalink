import type { Metadata } from "next";
import { EditorPage } from "@/components/pages/account";

export const metadata: Metadata = { title: "Muharrir" };

/** Static export: one placeholder page; real URLs reach it through the 404 fallback (docs/pages-split-plan.md §3). */
export const generateStaticParams = () => [{ workId: "_" }];

export default function Page() {
  return <EditorPage />;
}
