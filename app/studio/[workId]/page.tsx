import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editor } from "@/components/studio/editor/editor";
import { getRepo } from "@/lib/data";
import { toWorkDetail } from "@/lib/data/dto";
import { requireProfilePage } from "@/lib/data/session";

export const metadata: Metadata = { title: "Muharrir" };

export default async function EditorPage({ params, searchParams }: PageProps<"/studio/[workId]">) {
  const { workId } = await params;
  const sp = await searchParams;
  const profile = await requireProfilePage(`/studio/${workId}`);
  if (!/^[0-9a-f-]{36}$/.test(workId)) notFound();
  const work = await getRepo().getWork(workId);
  if (!work || (work.owner_id !== profile.id && !(work.collaborators ?? []).includes(profile.id))) notFound();
  const detail = await toWorkDetail(work);
  return (
    <>
      {/* Spec §9: editing is desktop-only; small screens get a read-only view */}
      <div className="p-6 md:hidden">
        <h1 className="text-title2">{detail.title}</h1>
        <p className="mt-2 text-subhead text-muted">Tahrirlash kompyuterda ishlaydi. Telefonda faqat ko&apos;rish mumkin.</p>
        {detail.cover_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={detail.versions.find((v) => v.id === detail.current_version_id)?.image_url ?? detail.cover_url} alt={detail.title} className="mt-4 w-full rounded-card bg-canvas" />
        )}
      </div>
      <div className="hidden md:block">
        <Editor key={detail.id} initial={detail} startTool={typeof sp.tool === "string" ? sp.tool : undefined} forOffer={typeof sp.for_offer === "string" ? sp.for_offer : null} />
      </div>
    </>
  );
}
