import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/misc";
import { getRepo } from "@/lib/data";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Yarmarka" };

export default async function FairsPage() {
  const events = await getRepo().listEvents();
  if (events.length === 1) redirect(`/yarmarka/${events[0].slug}`);
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 md:px-6">
      <h1 className="text-large-title">Yarmarkalar</h1>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/yarmarka/${e.slug}`}>
              <Card className="h-full p-5 hover:shadow-pop">
                <p className="text-footnote text-muted">
                  {formatDate(e.starts_at)} · {e.venue_uz}
                </p>
                <h2 className="mt-1 text-headline">{e.title_uz}</h2>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
      {!events.length && <Card className="mt-6 p-10 text-center text-subhead text-muted">Hozircha yarmarka yo&apos;q.</Card>}
    </div>
  );
}
