import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/misc";
import { getRepo } from "@/lib/data";
import { withOrgs } from "@/lib/offers";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Tanlovlar" };

export default async function ContestsPage() {
  const repo = getRepo();
  const contests = await withOrgs(await repo.listOffers({ type: "contest", status: ["open", "judged"] }));
  return (
    <section aria-labelledby="contests-h">
      <h1 id="contests-h" className="text-title">Biznes tanlovlari</h1>
      <p className="mt-1 text-subhead text-muted">Brendlar topshiriq beradi — hakamlar va hamjamiyat g&apos;olibni tanlaydi.</p>
      <ul className="mt-5 grid items-stretch gap-4 md:grid-cols-2">
        {contests.map((c) => (
          <li key={c.id}>
            <Link href={`/hamjamiyat/tanlovlar/${c.id}`}>
              <Card className="flex h-full flex-col p-5 hover:shadow-pop">
                <p className="text-footnote text-muted">
                  {c.org?.name} · {c.status === "judged" ? "Yakunlangan" : `Muddat: ${formatDate(c.submissions_close_at)}`}
                </p>
                <h2 className="mt-1 text-headline">{c.title_uz}</h2>
                <p className="mt-1 line-clamp-2 text-subhead text-muted">{c.brief.description_uz}</p>
                {c.prize_uz && <p className="mt-auto pt-3 text-footnote font-semibold">Sovrin: {c.prize_uz}</p>}
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
