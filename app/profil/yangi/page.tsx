import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/auth/profile-form";
import { getRepo } from "@/lib/data";
import { getSessionUser } from "@/lib/data/session";

export const metadata: Metadata = { title: "Profil" };

export default async function NewProfilePage({ searchParams }: PageProps<"/profil/yangi">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/studio";
  const user = await getSessionUser();
  if (!user) redirect(`/kirish?next=${encodeURIComponent("/profil/yangi")}`);
  if (await getRepo().getProfile(user.id)) redirect(next);
  const suggested = (user.email?.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24).padEnd(3, "0");
  return (
    <div className="mx-auto w-full max-w-[640px] px-6 py-12">
      <h1 className="text-title">Profilingizni to&apos;ldiring</h1>
      <p className="mb-6 mt-2 text-subhead text-muted">Bizneslar sizni shu ma&apos;lumotlar orqali topadi.</p>
      <ProfileForm next={next} suggestedHandle={suggested} />
    </div>
  );
}
