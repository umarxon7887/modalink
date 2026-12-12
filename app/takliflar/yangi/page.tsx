import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OfferComposer } from "@/components/offers/offer-composer";
import { getRepo } from "@/lib/data";
import { requireProfilePage } from "@/lib/data/session";
import { OFFER_TYPES, type OfferType } from "@/lib/schemas/platform";

export const metadata: Metadata = { title: "Taklif berish" };

/** Spec §4.7 "Biznes — taklif berish". */
export default async function NewOfferPage({ searchParams }: PageProps<"/takliflar/yangi">) {
  const profile = await requireProfilePage("/takliflar/yangi");
  if (profile.role !== "business") redirect("/takliflar");
  if (!(await getRepo().listMemberships(profile.id)).length) redirect("/tashkilot/yangi");
  const t = (await searchParams).tur;
  const type = (OFFER_TYPES as readonly string[]).includes(String(t)) ? (t as OfferType) : "freelance";
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-8 md:px-6">
      <h1 className="text-large-title">Taklif berish</h1>
      <p className="mb-6 mt-2 text-body text-muted">Oddiy so&apos;z bilan yozing — AI uni dizaynerlar uchun aniq briefga aylantiradi va mos dizaynerlarni topadi.</p>
      <OfferComposer initialType={type} />
    </div>
  );
}
