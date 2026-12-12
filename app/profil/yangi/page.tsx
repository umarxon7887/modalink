import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/auth/profile-form";
import { StepLabel } from "@/components/platform/role-card";
import { getRepo } from "@/lib/data";
import { getSessionUser } from "@/lib/data/session";

export const metadata: Metadata = { title: "Profil" };

export default async function NewProfilePage({ searchParams }: PageProps<"/profil/yangi">) {
  const sp = await searchParams;
  const role = sp.rol === "biznes" ? "business" : "designer";
  const next = typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : null;
  const user = await getSessionUser();
  if (!user) redirect(`/kirish?next=${encodeURIComponent("/profil/yangi")}`);
  const repo = getRepo();
  const existing = await repo.getProfile(user.id);
  if (existing) {
    if (existing.role === "business" && !(await repo.listMemberships(user.id)).length) redirect("/tashkilot/yangi");
    redirect(next ?? (existing.role === "business" ? "/takliflar" : "/studio"));
  }
  const suggested = (user.email?.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24).padEnd(3, "0");
  const after = role === "business" ? "/tashkilot/yangi" : `/profil/ishlar?next=${encodeURIComponent(next ?? "/studio")}`;
  return (
    <div className="mx-auto w-full max-w-[640px] px-6 py-12">
      <StepLabel n={3} />
      <h1 className="mt-1 text-title">{role === "business" ? "Siz haqingizda" : "Profilingizni to'ldiring"}</h1>
      <p className="mb-6 mt-2 text-subhead text-muted">
        {role === "business" ? "Keyingi qadamda tashkilot sahifasini AI yordamida to'ldirasiz." : "Bizneslar sizni shu ma'lumotlar orqali topadi."}
      </p>
      <ProfileForm next={after} suggestedHandle={suggested} role={role} />
    </div>
  );
}
