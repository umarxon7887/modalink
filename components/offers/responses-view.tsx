"use client";
import { apiFetch } from "@/lib/api-client";
import { DndContext, type DragEndEvent, type KeyboardCoordinateGetter, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AiSummaryBar, MatchBadge, WhyFit } from "@/components/platform/match";
import { Button } from "@/components/ui/button";
import { Avatar, SegmentedControl } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { ResponseDTO } from "@/lib/applications";
import { formatUzs } from "@/lib/brief-parse";
import type { ApplicationStage } from "@/lib/data/types";
import { STAGE_UZ } from "@/lib/schemas/platform";
import { cn, formatDate } from "@/lib/utils";

const COLUMNS: ApplicationStage[] = ["new", "reviewed", "interview", "selected"];

/** Keyboard drag: Left/Right jump to the centre of the neighbouring column (dnd-kit's default steps only 25 px). */
const columnJump: KeyboardCoordinateGetter = (event, { context, currentCoordinates }) => {
  if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return undefined;
  event.preventDefault();
  const rects = [...context.droppableRects.values()].sort((a, b) => a.left - b.left);
  const x = currentCoordinates.x;
  const target = event.code === "ArrowRight" ? rects.find((r) => r.left > x + 1) : [...rects].reverse().find((r) => r.left + r.width < x - 1);
  if (!target) return currentCoordinates;
  return { x: target.left + 8, y: target.top + 40 };
};

async function moveStage(id: string, stage: ApplicationStage): Promise<{ conversation_id?: string | null } | null> {
  const res = await apiFetch(`/api/applications/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ stage }) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    toast.error(data.error?.message_uz ?? "O'zgartirib bo'lmadi");
    return null;
  }
  return data;
}

/** Spec §8 ApplicationCompareCard. Rows are a subgrid so price/deadline/rating line up across cards. */
function CompareCard({ r, onSelect, onChat }: { r: ResponseDTO; onSelect: () => void; onChat: () => void }) {
  return (
    <article className="row-span-6 grid grid-rows-subgrid gap-3 rounded-card bg-surface p-5 shadow-card" data-testid="compare-card">
      <div className="flex items-start gap-3">
        <Avatar name={r.designer.full_name} src={r.designer.avatar_url} size={44} />
        <div className="min-w-0 flex-1">
          <Link href={`/d/${r.designer.handle}`} className="block truncate text-headline hover:underline">
            {r.designer.full_name}
          </Link>
          <p className="truncate text-footnote text-muted">
            {r.designer.city}
            {r.designer.grad_year ? ` · ${r.designer.grad_year}-bitiruvchi` : ""}
          </p>
        </div>
        <MatchBadge score={r.score} />
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {r.works.slice(0, 3).map((w) => (
          <Link key={w.id} href={`/w/${w.slug}`} aria-label={w.title} className="overflow-hidden rounded-[10px] bg-canvas">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full object-cover" />
          </Link>
        ))}
      </div>
      {r.why_uz ? <WhyFit text={r.why_uz} /> : <div />}
      <blockquote className="line-clamp-2 text-subhead text-ink">&ldquo;{r.application.message_uz}&rdquo;</blockquote>
      <dl className="grid grid-cols-3 gap-2 border-t border-separator/70 pt-3 text-footnote">
        <div className="min-w-0">
          <dt className="text-muted">Narx</dt>
          <dd className="truncate font-semibold">{formatUzs(r.application.price_uzs)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">Muddat</dt>
          <dd className="truncate font-semibold">{r.application.days ? `${r.application.days} kun` : "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">Reyting</dt>
          <dd className="truncate font-semibold">Yangi</dd>
        </div>
      </dl>
      <div className="flex gap-2 self-end">
        <Button variant="primary" className="flex-1" onClick={onSelect} disabled={r.application.stage === "selected"}>
          {r.application.stage === "selected" ? "Tanlangan" : "Tanlash"}
        </Button>
        <Button className="flex-1" onClick={onChat}>
          <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> Suhbat
        </Button>
      </div>
    </article>
  );
}

function KanbanCard({ r, onNext }: { r: ResponseDTO; onNext: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: r.application.id });
  return (
    <li
      ref={setNodeRef}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={cn("rounded-[14px] bg-surface p-3 shadow-card transition-shadow", isDragging && "z-10 shadow-pop")}
      data-testid="kanban-card"
    >
      <div {...listeners} {...attributes} aria-label={`${r.designer.full_name}: sudrab boshqa ustunga o'tkazing (Bo'sh joy bilan oling, strelkalar bilan suring)`} className="cursor-grab touch-none rounded-[10px] focus-visible:outline-2">
        <div className="flex items-center gap-2">
          <Avatar name={r.designer.full_name} src={r.designer.avatar_url} size={28} />
          <span className="min-w-0 flex-1 truncate text-subhead font-semibold">{r.designer.full_name}</span>
          <span className="text-footnote font-semibold text-ai">{r.score}%</span>
        </div>
        <p className="mt-1 text-footnote text-muted">
          {formatUzs(r.application.price_uzs)} · {r.application.days ? `${r.application.days} kun` : "—"}
        </p>
      </div>
      {r.application.stage !== "selected" && (
        <button type="button" onClick={onNext} className="mt-2 inline-flex items-center gap-1 text-footnote font-medium text-primary-text hover:underline">
          Keyingi bosqichga o&apos;tkazish <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </li>
  );
}

function KanbanColumn({ stage, items, onNext }: { stage: ApplicationStage; items: ResponseDTO[]; onNext: (r: ResponseDTO) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section ref={setNodeRef} aria-label={STAGE_UZ[stage]} className={cn("flex min-h-[320px] flex-col rounded-card bg-black/[0.04] p-3 transition-colors", isOver && "bg-black/[0.08]")} data-testid={`column-${stage}`}>
      <h3 className="mb-2 flex items-center justify-between px-1 text-subhead font-semibold">
        {STAGE_UZ[stage]} <span className="text-footnote font-normal text-muted">{items.length}</span>
      </h3>
      <ul className="flex flex-col gap-2">
        {items.map((r) => (
          <KanbanCard key={r.application.id} r={r} onNext={() => onNext(r)} />
        ))}
      </ul>
    </section>
  );
}

export function ResponsesView({ initial, summary }: { initial: ResponseDTO[]; summary: string | null }) {
  const router = useRouter();
  const [view, setView] = useState<"compare" | "kanban" | "list">("compare");
  const [items, setItems] = useState(initial);
  const [sortKey, setSortKey] = useState<"score" | "price" | "days" | "date">("score");
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: columnJump }));

  async function setStage(r: ResponseDTO, stage: ApplicationStage) {
    const prev = items;
    setItems((xs) => xs.map((x) => (x.application.id === r.application.id ? { ...x, application: { ...x.application, stage } } : x)));
    const res = await moveStage(r.application.id, stage);
    if (!res) return setItems(prev);
    toast.success(`${r.designer.full_name}: ${STAGE_UZ[stage]}`);
    if (stage === "selected" && res.conversation_id) router.push(`/xabarlar/${res.conversation_id}`);
  }

  async function chat(r: ResponseDTO) {
    const res = await apiFetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "direct", to_profile_id: r.designer.id }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error?.message_uz ?? "Suhbat ochilmadi");
    router.push(`/xabarlar/${data.conversation.id}`);
  }

  function onDragEnd(e: DragEndEvent) {
    const r = items.find((x) => x.application.id === e.active.id);
    const to = e.over?.id as ApplicationStage | undefined;
    if (r && to && to !== r.application.stage) void setStage(r, to);
  }

  const next = (s: ApplicationStage): ApplicationStage => COLUMNS[Math.min(COLUMNS.indexOf(s) + 1, COLUMNS.length - 1)];
  const sorted = useMemo(() => {
    const k = sortKey;
    return [...items].sort((a, b) =>
      k === "score" ? b.score - a.score : k === "price" ? (a.application.price_uzs ?? 9e15) - (b.application.price_uzs ?? 9e15) : k === "days" ? (a.application.days ?? 999) - (b.application.days ?? 999) : b.application.created_at.localeCompare(a.application.created_at),
    );
  }, [items, sortKey]);

  if (!items.length) return <p className="rounded-card bg-surface p-10 text-center text-subhead text-muted shadow-card">Hali javob yo&apos;q. Mos dizaynerlarga bildirishnoma yuborilgan.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-headline" data-testid="response-count">
          {items.length} ta javob keldi
        </p>
        <SegmentedControl
          label="Ko'rinish"
          value={view}
          onChange={setView}
          options={[
            { value: "compare", label: "Solishtirish" },
            { value: "kanban", label: "Kanban" },
            { value: "list", label: "Ro'yxat" },
          ]}
          className="w-80"
        />
      </div>
      {summary && <AiSummaryBar>{summary}</AiSummaryBar>}

      {view === "compare" && (
        <div className="grid items-stretch gap-4 md:grid-cols-3" data-testid="compare">
          {sorted.slice(0, 3).map((r) => (
            <CompareCard key={r.application.id} r={r} onSelect={() => setStage(r, "selected")} onChat={() => chat(r)} />
          ))}
        </div>
      )}

      {view === "kanban" && (
        <DndContext sensors={sensors} onDragEnd={onDragEnd} accessibility={{ screenReaderInstructions: { draggable: "Ariza kartasini olish uchun Bo'sh joyni bosing, strelkalar bilan suring, qo'yish uchun yana Bo'sh joyni bosing." } }}>
          <div className="grid items-stretch gap-3 md:grid-cols-4" data-testid="kanban">
            {COLUMNS.map((c) => (
              <KanbanColumn key={c} stage={c} items={items.filter((r) => r.application.stage === c)} onNext={(r) => setStage(r, next(r.application.stage))} />
            ))}
          </div>
        </DndContext>
      )}

      {view === "list" && (
        <div className="overflow-x-auto rounded-card bg-surface shadow-card">
          <table className="w-full text-left text-subhead">
            <thead className="border-b border-separator text-footnote text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Dizayner</th>
                {(
                  [
                    ["score", "Moslik"],
                    ["price", "Narx"],
                    ["days", "Muddat"],
                  ] as const
                ).map(([k, l]) => (
                  <th key={k} className="px-4 py-3 font-medium" aria-sort={sortKey === k ? "descending" : "none"}>
                    <button type="button" onClick={() => setSortKey(k)} className="hover:text-ink">
                      {l}
                    </button>
                  </th>
                ))}
                <th className="px-4 py-3 font-medium">Holat</th>
                <th className="px-4 py-3 font-medium" aria-sort={sortKey === "date" ? "descending" : "none"}>
                  <button type="button" onClick={() => setSortKey("date")} className="hover:text-ink">
                    Sana
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.application.id} className="border-b border-separator/60 last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/d/${r.designer.handle}`} className="font-medium hover:underline">
                      {r.designer.full_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-semibold text-ai">{r.score}%</td>
                  <td className="px-4 py-3">{formatUzs(r.application.price_uzs)}</td>
                  <td className="px-4 py-3">{r.application.days ? `${r.application.days} kun` : "—"}</td>
                  <td className="px-4 py-3">{STAGE_UZ[r.application.stage]}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(r.application.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
