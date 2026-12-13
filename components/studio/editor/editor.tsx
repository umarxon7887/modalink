"use client";
import { siteUrl } from "@/lib/api-client";
import { Columns2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useAppRouter } from "@/components/page-data";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { GarmentType } from "@/lib/demo-art/garment";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";
import { patchWork, postJson, uploadSketch } from "@/lib/editor/api";
import { type Tab, useEditor } from "@/lib/editor/store";
import { useWork } from "@/lib/editor/use-work";
import { AdvisorTab } from "./advisor-tab";
import { HistoryTab } from "./history-tab";
import { exportMask } from "./mask-canvas";
import { PromptBar } from "./prompt-bar";
import { PublishDialog } from "./publish-dialog";
import { RenderPanel } from "./render-panel";
import { exportSketch } from "./sketch-canvas";
import { TagsTab } from "./tags-tab";
import { Toolbar } from "./toolbar";
import { TopBar } from "./top-bar";
import { VariantsTab } from "./variants-tab";

const SketchCanvas = dynamic(() => import("./sketch-canvas"), { ssr: false, loading: () => <div className="skeleton h-full w-full" /> });

const TABS: { value: Tab; label: string }[] = [
  { value: "variants", label: "Variantlar" },
  { value: "advisor", label: "AI maslahatchi" },
  { value: "history", label: "Tarix" },
  { value: "tags", label: "Teglar" },
];

export type AiTask = "render" | "variants" | "edit" | "fabric" | "analyze";
export type RunFn = <T>(task: AiTask, fn: () => Promise<T>) => Promise<T | null>;

export function Editor({ initial, startTool, forOffer = null }: { initial: WorkDetailDTO; startTool?: string; forOffer?: string | null }) {
  const router = useAppRouter();
  const { work, sketch, result, current, byId, aiIndex, upsertVersions, update } = useWork(initial);
  const s = useEditor();
  // null = not being edited; shows the server title (which AI analysis may fill in)
  const [titleDraft, setTitle] = useState<string | null>(null);
  const title = titleDraft ?? work.title;
  const [bgUrl, setBgUrl] = useState<string | null>(sketch?.image_url ?? null);
  const [publishOpen, setPublishOpen] = useState(false);
  const centerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(480);

  // ---------- init from work + ?tool= (once per work; router.refresh() must not reset UI state) ----------
  const [boot] = useState(() => ({
    id: initial.id,
    garment: (initial.garment_type as GarmentType) || "dress",
    tool: startTool === "brush" && initial.current_version_id ? ("brush" as const) : ("pen" as const),
    tab: (startTool === "variants" || startTool === "fabric" ? "variants" : startTool === "advisor" ? "advisor" : initial.tags_uz ? "tags" : "history") as Tab,
  }));
  useEffect(() => {
    useEditor.getState().set({
      strokes: [], redo: [], mask: [], template: null, sketchDirty: false, busy: null, compare: false, instruction: "",
      garment: boot.garment, tool: boot.tool, tab: boot.tab,
    });
  }, [boot]);

  // ---------- responsive square panels ----------
  useEffect(() => {
    const el = centerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize(Math.max(240, Math.floor(Math.min((width - 16) / 2, height - 40))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ---------- autosave: title (debounce 1 s) ----------
  useEffect(() => {
    if (titleDraft === null || !titleDraft.trim() || titleDraft === work.title) return;
    const t = setTimeout(() => {
      const next = titleDraft.trim();
      patchWork(work.id, { title: next })
        .then(() => {
          update((x) => ({ ...x, title: next }));
          setTitle((d) => (d === titleDraft ? null : d));
        })
        .catch((e) => toast.error(e.message));
    }, 1000);
    return () => clearTimeout(t);
  }, [titleDraft, work.title, work.id, update]);

  const setCurrent = useCallback(
    async (v: VersionDTO) => {
      update((x) => ({ ...x, current_version_id: v.id }));
      try {
        await patchWork(work.id, { current_version_id: v.id });
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    [update, work.id],
  );

  // ---------- sketch save (drawing autosave, before render) ----------
  const saveDrawing = useCallback(async (): Promise<VersionDTO | null> => {
    if (!useEditor.getState().sketchDirty) return sketch;
    const blob = await exportSketch();
    if (!blob) return sketch;
    const { version } = await uploadSketch(work.id, blob, sketch?.id);
    useEditor.getState().set({ sketchDirty: false });
    const isNew = version.id !== sketch?.id;
    upsertVersions([version], isNew ? { current_version_id: version.id } : {});
    if (isNew) await patchWork(work.id, { current_version_id: version.id });
    return version;
  }, [sketch, work.id, upsertVersions]);

  useEffect(() => {
    if (!s.sketchDirty || !s.strokes.length || s.busy) return;
    const t = setTimeout(() => {
      saveDrawing().catch((e) => toast.error(e.message));
    }, 2000);
    return () => clearTimeout(t);
  }, [s.strokes, s.sketchDirty, s.busy, saveDrawing]);

  const onUpload = useCallback(
    async (file: File) => {
      if (!/^image\/(png|jpeg)$/.test(file.type)) return toast.error("Faqat PNG yoki JPG rasm yuklang.");
      if (file.size > 10 * 1024 * 1024) return toast.error("Rasm 10 MB dan oshmasligi kerak.");
      try {
        const { version } = await uploadSketch(work.id, file);
        useEditor.getState().clearSketch();
        setBgUrl(version.image_url);
        upsertVersions([version], { current_version_id: version.id });
        await patchWork(work.id, { current_version_id: version.id });
        toast.success("Eskiz saqlandi");
      } catch (e) {
        toast.error((e as Error).message);
      }
    },
    [work.id, upsertVersions],
  );

  // ---------- AI actions ----------
  const run: RunFn = useCallback(
    async (task, fn) => {
      if (useEditor.getState().busy) return null;
      useEditor.getState().set({ busy: { task, startedAt: Date.now() } });
      try {
        return await fn();
      } catch (e) {
        toast.error((e as Error).message);
        return null;
      } finally {
        useEditor.getState().set({ busy: null });
        router.refresh(); // header credit counter
      }
    },
    [router],
  );

  const onRender = useCallback(async () => {
    await run("render", async () => {
      const sk = await saveDrawing();
      if (!sk) throw new Error("Avval eskiz yuklang yoki chizing.");
      const st = useEditor.getState();
      const { version, warning_uz } = await postJson<{ version: VersionDTO; warning_uz?: string }>("/api/ai/render", {
        work_id: work.id,
        sketch_version_id: sk.id,
        description_uz: st.description,
        style: st.style,
        garment_type: st.garment,
      });
      upsertVersions([version], { current_version_id: version.id, garment_type: st.garment });
      useEditor.getState().set({ compare: false });
      toast.success("Render tayyor — qoralama sifatida saqlandi");
      if (warning_uz) toast.info(warning_uz);
    });
  }, [run, saveDrawing, work.id, upsertVersions]);

  const onEdit = useCallback(async () => {
    if (!result) return;
    const mask = exportMask();
    if (!mask) return toast.error("Avval cho'tka bilan joyni belgilang.");
    await run("edit", async () => {
      const { version, warning_uz } = await postJson<{ version: VersionDTO; warning_uz?: string }>("/api/ai/edit", {
        work_id: work.id,
        base_version_id: result.id,
        mask_png: mask,
        instruction_uz: useEditor.getState().instruction,
      });
      upsertVersions([version], { current_version_id: version.id });
      useEditor.getState().set({ mask: [], instruction: "", tool: "pen", compare: true });
      toast.success("Belgilangan joy o'zgartirildi");
      if (warning_uz) toast.info(warning_uz);
    });
  }, [result, run, work.id, upsertVersions]);

  /** "Qaytarish": undo the last AI change → current_version_id = parent_id (spec §8). */
  const canUndoAi = !!result?.parent_id;
  const onUndoAi = useCallback(async () => {
    if (!result?.parent_id) return;
    try {
      const { work: updated } = await postJson<{ work: { current_version_id: string } }>(`/api/works/${work.id}/revert`, {});
      update((x) => ({ ...x, current_version_id: updated.current_version_id }));
      toast.info("Oldingi versiyaga qaytildi");
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [result, work.id, update]);

  const onShare = useCallback(async () => {
    if (work.status !== "published" || !work.slug) return toast.info("Ulashish havolasi nashrdan keyin paydo bo'ladi.");
    await navigator.clipboard?.writeText(siteUrl(`/w/${work.slug}`)).catch(() => undefined);
    toast.success("Havola nusxalandi — akkauntsiz ochiladi");
  }, [work.status, work.slug]);

  // ---------- keyboard (spec §8: Cmd/Ctrl+Z, B, Enter) ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable;
      const st = useEditor.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) st.redoStroke();
        else st.undo();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || el.closest("[role=dialog]")) return;
      const k = e.key.toLowerCase();
      if (k === "b" && result) st.set({ tool: st.tool === "brush" ? "pen" : "brush", compare: false });
      else if (k === "p") st.set({ tool: "pen" });
      else if (k === "e") st.set({ tool: "eraser" });
      else if (e.key === "Enter" && el.tagName !== "BUTTON") {
        e.preventDefault();
        if (st.tool === "brush") void onEdit();
        else void onRender();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [result, onEdit, onRender]);

  const pickHistory = (v: VersionDTO) => {
    if (v.kind === "sketch") {
      useEditor.getState().clearSketch();
      setBgUrl(v.image_url);
    }
    void setCurrent(v);
  };

  return (
    <div className="mx-auto flex h-[calc(100dvh-57px)] w-full max-w-[1600px] flex-col gap-3 p-3 md:p-4">
      <TopBar title={title} onTitle={setTitle} status={work.status} onShare={onShare} onPublish={() => setPublishOpen(true)} canPublish={!!result} />

      <div className="flex min-h-0 flex-1 gap-3">
        <Toolbar onUpload={onUpload} hasResult={!!result} onUndoAi={onUndoAi} canUndoAi={canUndoAi} />

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div ref={centerRef} className="flex min-h-0 flex-1 items-start justify-center gap-4">
            <section aria-label="Eskiz" className="flex flex-col gap-2">
              <div className="flex h-8 items-center justify-between">
                <h2 className="text-headline">Eskiz</h2>
                {s.sketchDirty && <span className="text-footnote text-muted">Saqlanmoqda…</span>}
              </div>
              <div className="overflow-hidden rounded-[14px] bg-surface shadow-card" style={{ width: size, height: size }} data-testid="sketch-panel">
                <SketchCanvas backgroundUrl={bgUrl} size={size} />
              </div>
            </section>
            <section aria-label="Render" className="flex flex-col gap-2">
              <div className="flex h-8 items-center justify-between">
                <h2 className="text-headline">Render</h2>
                {result && sketch && (
                  <Button
                    size="sm"
                    variant={s.compare ? "ai-plain" : "plain"}
                    onClick={() => s.set({ compare: !s.compare, tool: s.tool === "brush" ? "pen" : s.tool })}
                    aria-pressed={s.compare}
                  >
                    <Columns2 className="size-4" strokeWidth={1.75} aria-hidden /> Oldin / keyin
                  </Button>
                )}
              </div>
              <RenderPanel result={result} sketch={sketch} label={result ? aiIndex.get(result.id) ?? null : null} size={size} />
            </section>
          </div>
          <PromptBar onRender={onRender} onEdit={onEdit} hasResult={!!result} />
        </div>

        <aside aria-label="Yon panel" className="material flex w-[340px] shrink-0 flex-col gap-3 overflow-hidden rounded-card p-3 shadow-card">
          <SegmentedControl label="Yon panel bo'limlari" value={s.tab} onChange={(t) => s.set({ tab: t })} options={TABS} />
          <div className="min-h-0 flex-1 overflow-y-auto pr-0.5" role="tabpanel">
            {s.tab === "variants" && (
              <VariantsTab work={work} result={result} byId={byId} aiIndex={aiIndex} run={run} upsertVersions={upsertVersions} setCurrent={setCurrent} update={update} />
            )}
            {s.tab === "advisor" && <AdvisorTab work={work} result={result} run={run} update={update} />}
            {s.tab === "history" && <HistoryTab versions={work.versions} currentId={current?.id ?? null} aiIndex={aiIndex} onPick={pickHistory} />}
            {s.tab === "tags" && <TagsTab work={work} update={update} />}
          </div>
        </aside>
      </div>

      <PublishDialog open={publishOpen} onOpenChange={setPublishOpen} work={work} run={run} update={update} forOffer={forOffer} />
    </div>
  );
}
