"use client";
import { apiFetch } from "@/lib/api-client";
import { DndContext, type DragEndEvent, type KeyboardCoordinateGetter, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { ArrowRight, Eye, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AiSummaryBar, MatchBadge, WhyFit } from "@/components/platform/match";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/misc";
import { AIBox, AvatarStack, EmptyState, Face, Media, Pill } from "@/components/ui/ml";
import { toast } from "@/components/ui/toast";
import type { ResponseDTO } from "@/lib/applications";
import { formatUzs } from "@/lib/brief-parse";
import type { ApplicationStage } from "@/lib/data/types";
import { STAGE_UZ } from "@/lib/schemas/platform";
import { cn, formatDate } from "@/lib/utils";

const COLUMNS: ApplicationStage[] = ["new", "reviewed", "interview", "selected"];
const STAGE_DOT: Record<ApplicationStage, string> = {
  new: "bg-grey-2",
  reviewed: "bg-terracotta",
  interview: "bg-violet",
  selected: "bg-sage",
  rejected: "bg-danger",
};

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

/** Design v2 ApplicationCompareCard. Rows are a subgrid so price/deadline/rating line up across cards. */
function CompareCard({ r, onSelect, onChat }: { r: ResponseDTO; onSelect: () => void; onChat: () => void }) {
  return (
    <article className="ml-card lift row-span-6 grid grid-rows-subgrid gap-3 p-5" data-testid="compare-card">
      <div className="flex items-start gap-3">
        <Face name={r.designer.full_name} src={r.designer.avatar_url} size={44} />
        <div className="min-w-0 flex-1">
          <Link href={`/d/${r.designer.handle}`} className="block truncate text-[15px] font-bold hover:text-violet-2 hover:underline">
            {r.designer.full_name}
          </Link>
          <p className="truncate text-[12px] text-grey-1">
            {r.designer.city ?? "O'zbekiston"}
            {r.designer.grad_year ? ` · ${r.designer.grad_year}-bitiruvchi` : ""}
          </p>
        </div>
        <MatchBadge score={r.score} />
      </div>
      <div className="grid grid-cols-3 gap-1.5">
        {r.works.slice(0, 3).map((w) => (
          <Link key={w.id} href={`/w/${w.slug}`} aria-label={w.title} className="zoom-img block overflow-hidden rounded-[10px]">
            <Media src={w.cover_url} alt="" className="aspect-square w-full" sizes="140px" />
          </Link>
        ))}
      </div>
      {r.why_uz ? <WhyFit text={r.why_uz} /> : <div />}
      <blockquote className="line-clamp-2 text-[13.5px] leading-relaxed text-ink">&ldquo;{r.application.message_uz}&rdquo;</blockquote>
      <dl className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-[12px]">
        <div className="min-w-0">
          <dt className="text-grey-1">Narx</dt>
          <dd className="truncate font-bold text-ink">{formatUzs(r.application.price_uzs)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-grey-1">Muddat</dt>
          <dd className="truncate font-bold text-ink">{r.application.days ? `${r.application.days} kun` : "—"}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-grey-1">Holat</dt>
          <dd className="truncate font-bold text-ink">{STAGE_UZ[r.application.stage]}</dd>
        </div>
      </dl>
      <div className="flex gap-2 self-end">
        <Button variant="primary" className="flex-1" onClick={onSelect} disabled={r.application.stage === "selected"}>
          {r.application.stage === "selected" ? "Tanlangan" : "Tanlash"}
        </Button>
        <Button variant="secondary" className="flex-1" onClick={onChat}>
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
      className={cn("ml-card p-3.5 transition-shadow", isDragging && "z-20 shadow-pop")}
      data-testid="kanban-card"
    >
      <div
        {...listeners}
        {...attributes}
        aria-label={`${r.designer.full_name}: sudrab boshqa ustunga o'tkazing (Bo'sh joy bilan oling, strelkalar bilan suring)`}
        className="cursor-grab touch-none rounded-[10px] focus-visible:outline-2 focus-visible:outline-violet"
      >
        <div className="flex items-center gap-2.5">
          <Face name={r.designer.full_name} src={r.designer.avatar_url} size={32} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-bold text-ink">{r.designer.full_name}</p>
            <Pill tone="violet" size="sm" className="mt-0.5">
              {r.score}% mos
            </Pill>
          </div>
        </div>
        {r.works.length > 0 && (
          <div className="mt-2.5 grid grid-cols-3 gap-1">
            {r.works.slice(0, 3).map((w) => (
              <Media key={w.id} src={w.cover_url} alt="" className="h-12 rounded-[7px]" sizes="80px" />
            ))}
          </div>
        )}
        <div className="mt-2.5 flex items-center justify-between text-[12px] text-grey-1">
          <span className="truncate">
            {formatUzs(r.application.price_uzs)} · {r.application.days ? `${r.application.days} kun` : "—"}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Eye className="size-3.5" strokeWidth={1.7} aria-hidden /> {formatDate(r.application.created_at)}
          </span>
        </div>
      </div>
      {r.application.stage !== "selected" && (
        <button type="button" onClick={onNext} className="mt-2.5 inline-flex items-center gap-1 text-[12.5px] font-bold text-violet-2 hover:underline">
          Keyingi bosqichga o&apos;tkazish <ArrowRight className="size-3.5" strokeWidth={1.8} aria-hidden />
        </button>
      )}
    </li>
  );
}

function KanbanColumn({ stage, items, onNext }: { stage: ApplicationStage; items: ResponseDTO[]; onNext: (r: ResponseDTO) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <section
      ref={setNodeRef}
      aria-label={STAGE_UZ[stage]}
      className={cn("flex min-h-[380px] flex-col rounded-card bg-ivory-2 p-3 transition-colors", isOver && "ring-2 ring-violet-line")}
      data-testid={`column-${stage}`}
    >
      <h3 className="mb-3 flex items-center gap-2 px-1 text-[13.5px] font-bold text-ink">
        <span className={cn("size-2 rounded-full", STAGE_DOT[stage])} aria-hidden />
        <span>{STAGE_UZ[stage]}</span>
        <span className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-pill bg-white px-2 text-[12px] font-bold text-ink">
          {items.length}
        </span>
      </h3>
      <ul className="flex flex-col gap-2.5">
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

  if (!items.length) {
    return (
      <EmptyState
        title="Hali javob yo'q"
        text="Mos dizaynerlarga bildirishnoma yuborilgan — birinchi javoblar shu yerda paydo bo'ladi."
        image="/media/hero/taklif.webp"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="serif text-[22px] text-ink" data-testid="response-count">
          {items.length} ta javob keldi
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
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
          <select
            aria-label="Saralash"
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
            className="h-10 rounded-button border border-line bg-white px-3 text-[13px] font-semibold text-ink focus:border-violet-line focus:outline-none"
          >
            <option value="score">Saralash: Moslik</option>
            <option value="price">Saralash: Narx</option>
            <option value="days">Saralash: Muddat</option>
            <option value="date">Saralash: Sana</option>
          </select>
        </div>
      </div>

      {summary && <AiSummaryBar>{summary}</AiSummaryBar>}

      {view === "compare" && (
        <div className="stagger grid items-stretch gap-4 md:grid-cols-3" data-testid="compare">
          {sorted.slice(0, 3).map((r) => (
            <CompareCard key={r.application.id} r={r} onSelect={() => setStage(r, "selected")} onChat={() => chat(r)} />
          ))}
        </div>
      )}

      {view === "kanban" && (
        <div className="space-y-4">
          <DndContext
            sensors={sensors}
            onDragEnd={onDragEnd}
            accessibility={{ screenReaderInstructions: { draggable: "Ariza kartasini olish uchun Bo'sh joyni bosing, strelkalar bilan suring, qo'yish uchun yana Bo'sh joyni bosing." } }}
          >
            <div className="grid items-stretch gap-3 md:grid-cols-4" data-testid="kanban">
              {COLUMNS.map((c) => (
                <KanbanColumn key={c} stage={c} items={items.filter((r) => r.application.stage === c)} onNext={(r) => setStage(r, next(r.application.stage))} />
              ))}
            </div>
          </DndContext>
          {sorted.length >= 2 && (
            <AIBox className="flex flex-wrap items-center gap-4 px-5 py-3.5 shadow-card">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-bold text-ink">AI solishtirish tayyor</p>
                <p className="text-[12.5px] text-grey-1">Saralangan {Math.min(3, sorted.length)} dizaynerni portfolio, uslub va narx bo&apos;yicha yonma-yon ko&apos;ring</p>
              </div>
              <AvatarStack people={sorted.slice(0, 3).map((r) => ({ name: r.designer.full_name, src: r.designer.avatar_url }))} size={32} />
              <Button variant="primary" size="sm" onClick={() => setView("compare")}>
                Solishtirish <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden />
              </Button>
            </AIBox>
          )}
        </div>
      )}

      {view === "list" && (
        <div className="ml-card overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="border-b border-line bg-ivory text-[12px] font-bold uppercase tracking-wider text-grey-1">
              <tr>
                <th className="px-4 py-3">Dizayner</th>
                {(
                  [
                    ["score", "Moslik"],
                    ["price", "Narx"],
                    ["days", "Muddat"],
                  ] as const
                ).map(([k, l]) => (
                  <th key={k} className="px-4 py-3" aria-sort={sortKey === k ? "descending" : "none"}>
                    <button type="button" onClick={() => setSortKey(k)} className="hover:text-ink">
                      {l}
                    </button>
                  </th>
                ))}
                <th className="px-4 py-3">Holat</th>
                <th className="px-4 py-3" aria-sort={sortKey === "date" ? "descending" : "none"}>
                  <button type="button" onClick={() => setSortKey("date")} className="hover:text-ink">
                    Sana
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sorted.map((r) => (
                <tr key={r.application.id} className="hover:bg-ivory/60">
                  <td className="px-4 py-3">
                    <Link href={`/d/${r.designer.handle}`} className="inline-flex items-center gap-2.5 font-bold text-ink hover:text-violet-2 hover:underline">
                      <Face name={r.designer.full_name} src={r.designer.avatar_url} size={30} />
                      {r.designer.full_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Pill tone="violet" size="sm">
                      {r.score}% mos
                    </Pill>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatUzs(r.application.price_uzs)}</td>
                  <td className="px-4 py-3">{r.application.days ? `${r.application.days} kun` : "—"}</td>
                  <td className="px-4 py-3">
                    <Pill tone={r.application.stage === "selected" ? "sage" : r.application.stage === "interview" ? "violet" : "neutral"} size="sm">
                      {STAGE_UZ[r.application.stage]}
                    </Pill>
                  </td>
                  <td className="px-4 py-3 text-grey-1">{formatDate(r.application.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
