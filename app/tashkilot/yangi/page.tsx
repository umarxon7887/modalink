import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OrgForm } from "@/components/org/org-form";
import { StepLabel } from "@/components/platform/role-card";
import { getRepo } from "@/lib/data";
import { requireProfilePage } from "@/lib/data/session";

export const metadata: Metadata = { title: "Tashkilot" };

export default async function NewOrgPage() {
  const profile = await requireProfilePage("/tashkilot/yangi");
  if (profile.role !== "business") redirect("/studio");
  const repo = getRepo();
  const [m] = await repo.listMemberships(profile.id);
  if (m) {
    const org = await repo.getOrg(m.org_id);
    if (org) redirect(`/t/${org.slug}`);
  }
  return (
    <div className="mx-auto w-full max-w-[1080px] px-4 py-10 md:px-6">
      <StepLabel n={3} />
      <h1 className="mt-1 text-title">Tashkilot sahifasi</h1>
      <p className="mb-6 mt-2 text-subhead text-muted">Dizaynerlar sizni shu sahifa orqali taniydi. AI 30 soniyada to&apos;ldirishga yordam beradi.</p>
      <OrgForm />
    </div>
  );
}
