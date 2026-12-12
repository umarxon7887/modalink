import { notFound, redirect } from "next/navigation";
import { getRepo } from "@/lib/data";

/** Personal link modalink.uz/{handle} (spec §4.3) → designer profile or organization page. */
export default async function PersonalLink({ params }: PageProps<"/[handle]">) {
  const { handle } = await params;
  if (!/^[a-z0-9][a-z0-9-]{1,48}$/.test(handle)) notFound();
  const repo = getRepo();
  const p = await repo.getProfileByHandle(handle);
  if (p && p.role !== "business") redirect(`/d/${handle}`);
  const org = await repo.getOrgBySlug(handle);
  if (org) redirect(`/t/${handle}`);
  notFound();
}
