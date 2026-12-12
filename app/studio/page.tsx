import { requireProfilePage } from "@/lib/data/session";

export default async function StudioPage() {
  const profile = await requireProfilePage("/studio");
  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-10">
      <h1 className="text-large-title">Salom, {profile.full_name.split(" ")[0]}! Bugun nima yaratamiz?</h1>
    </div>
  );
}
