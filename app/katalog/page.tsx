import type { Metadata } from "next";
import { Katalog } from "@/components/katalog/katalog";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getSessionUser } from "@/lib/data/session";
import { curated } from "@/lib/katalog";

export const metadata: Metadata = { title: "Katalog" };

export default async function KatalogPage() {
  const repo = getRepo();
  const [works, user, cur] = await Promise.all([repo.listPublicWorks(60), getSessionUser(), curated()]);
  const saved = user ? await repo.listSaves(user.id) : [];
  return <Katalog initial={await toWorkCards(works)} savedIds={saved} signedIn={!!user} curated={cur} />;
}
