"use client";
import { siteUrl } from "@/lib/api-client";
import { Columns2, Maximize, Minimize } from "lucide-react";
import dynamic from "next/dynamic";
import { useAppRouter } from "@/components/page-data";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useHeaderUser } from "@/components/layout/header";
import { ProgressBar } from "@/components/ui/ml";
import { cn } from "@/lib/utils";
import { toast } from "@/components/ui/toast";
import type { GarmentType } from "@/lib/demo-art/garment";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";
import { patchWork, postJson, uploadSketch } from "@/lib/editor/api";
import { type Tab, type Tool, useEditor } from "@/lib/editor/store";
import { useWork } from "@/lib/editor/use-work";
import { type EditorMode, type EditorPanel, resolveMode } from "@/lib/studio/doc";
import { useShellPrefs } from "@/lib/studio/shell-store";
import { AdvisorTab } from "./advisor-tab";
import { HistoryTab } from "./history-tab";
import { exportMask } from "./mask-canvas";
import { PromptBar } from "./prompt-bar";
import { PublishDialog } from "./publish-dialog";
import { RenderPanel } from "./render-panel";
import { EdgeSliders } from "./shell/edge-sliders";
import { FabricPanel, LayersPanel, LekaloEmpty, PiecesPanel } from "./shell/mode-panels";
import { SidePanels } from "./shell/side-panels";
import { StatusBar } from "./shell/status-bar";
import { useMedia, WIDE } from "./shell/ui";
import { exportSketch } from "./sketch-canvas";
import { TagsTab } from "./tags-tab";
import { Toolbar } from "./toolbar";
import { TopBar } from "./top-bar";
import { VariantsTab } from "./variants-tab";

const SketchCanvas = dynamic(() => import("./sketch-canvas"), { ssr: false, loading: () => <div className="skeleton h-full w-full" /> });

const AI_TABS: { value: Tab; label: string }[] = [
  { value: "variants", label: "Variantlar" },
  { value: "advisor", label: "AI maslahatchi" },
  { value: "history", label: "Tarix" },
  { value: "tags", label: "Teglar" },
];
type EskizTab = "layers" | "mato";
const ESKIZ_TABS: { value: EskizTab; label: string }[] = [
  { value: "layers", label: "Qatlamlar" },
  { value: "mato", label: "Mato" },
];
const LEKALO_TABS = [{ value: "pieces" as const, label: "Bo'laklar" }];

const PANEL_W = 340 + 24; // floating panel + its margin
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 4;

export type AiTask = "render" | "variants" | "edit" | "fabric" | "analyze";
export type RunFn = <T>(task: AiTask, fn: () => Promise<T>) => Promise<T | null>;

const isTyping = (el: HTMLElement) => el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable;

/** Writes ?mode=/&panel= without a navigation (PageData ignores these keys, so no refetch either). */
function writeUrl(mode: EditorMode, panel: EditorPanel | null) {
  const url = new URL(window.location.href);
  url.searchParams.set("mode", mode);
  url.searchParams.delete("tool");
  if (panel) url.searchParams.set("panel", panel);
  else url.searchParams.delete("panel");
  window.history.replaceState(window.history.state, "", url.pathname + url.search);
}

/**
 * Andoza Studio editor (docs/eskiz-studio/QURISH-TOPSHIRIQ.md, stage 1): one editor, three modes —
 * Eskiz · Lekalo · AI ko'rinish — in a dark shell. The AI tools of the former editor live in "AI ko'rinish".
 */
export function Editor({
  initial,
  startTool,
  forOffer = null,
  startMode,
  startPanel,
}: {
  initial: WorkDetailDTO;
  startTool?: string;
  forOffer?: string | null;
  startMode?: string;
  startPanel?: string;
}) {
  const router = useAppRouter();
  const { work, sketch, result, current, byId, aiIndex, upsertVersions, update } = useWork(initial);
  const s = useEditor();
  const doc = work.studio_doc ?? null;
  const wide = useMedia(WIDE);
  const toolSide = useShellPrefs((p) => p.toolSide);
  const panelSide = toolSide === "left" ? "right" : "left";

  // null = not being edited; shows the server title (which AI analysis may fill in)
  const [titleDraft, setTitle] = useState<string | null>(null);
  const title = titleDraft ?? work.title;
  const [bgUrl, setBgUrl] = useState<string | null>(sketch?.image_url ?? null);
  const [publishOpen, setPublishOpen] = useState(startTool === "publish" && !!result);
  const credits = useHeaderUser()?.creditsLeft ?? 20;

  // ---------- mode, panels, zoom, Zen ----------
  const [boot] = useState(() => {
    const hasResult = initial.versions.some((v) => v.id === initial.current_version_id && v.kind !== "sketch");
    const mode = resolveMode({ query: startMode, lastMode: initial.last_mode, legacyTool: startTool, hasResult });
    const tool: Tool = mode === "eskiz" ? "pen" : mode === "ai" && startTool === "brush" && hasResult ? "brush" : null;
    const tab: Tab = startTool === "variants" || startTool === "fabric" ? "variants" : startTool === "advisor" ? "advisor" : initial.tags_uz ? "tags" : "history";
    const hasDrawing = initial.versions.some((v) => v.kind === "sketch");
    const garment = (initial.garment_type as GarmentType) || initial.studio_doc?.garment || "dress";
    return {
      mode,
      tool,
      tab,
      garment,
      // stage 1 stands in the garment silhouette for the chosen croquis (stage 2 brings the figure templates)
      template: initial.studio_doc?.template && !hasDrawing ? garment : null,
      eskizTab: (startPanel === "mato" ? "mato" : "layers") as EskizTab,
    };
  });
  const [mode, setMode] = useState<EditorMode>(boot.mode);
  const [eskizTab, setEskizTab] = useState<EskizTab>(boot.eskizTab);
  const [panelOpenWide, setPanelOpenWide] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(boot.eskizTab === "mato");
  const panelsOpen = wide ? panelOpenWide : drawerOpen;
  const setPanelsOpen = wide ? setPanelOpenWide : setDrawerOpen;
  const [zoom, setZoomRaw] = useState(1);
  const setZoom = useCallback((z: number) => setZoomRaw(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100))), []);
  const [zen, setZen] = useState(false);

  useEffect(() => {
    useEditor.getState().set({
      strokes: [], redo: [], mask: [], sketchDirty: false, busy: null, compare: false, instruction: "",
      garment: boot.garment, tool: boot.tool, tab: boot.tab, template: boot.template,
    });
  }, [boot]);

  // ---------- canvas fit ----------
  const canvasRef = useRef<HTMLDivElement>(null);
  const [area, setArea] = useState({ w: 900, h: 700 });
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setArea({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const panelGap = !zen && wide && panelOpenWide ? PANEL_W : 0;
  const sliderGap = !zen && mode === "eskiz" ? 76 : 0;
  const availW = Math.max(200, area.w - panelGap - sliderGap - 48);
  const fit = mode === "ai" ? Math.max(200, Math.min((availW - 16) / 2, area.h - 210, 620)) : Math.max(240, Math.min(availW, area.h - 48, 900));
  const size = Math.round(fit * zoom);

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

  // ---------- mode switch ----------
  const switchMode = useCallback(
    (m: EditorMode) => {
      if (m === mode) return;
      // the sketch canvas unmounts in Lekalo: grab unsaved strokes first (the export starts synchronously)
      if (mode === "eskiz" && useEditor.getState().sketchDirty) saveDrawing().catch((e) => toast.error(e.message));
      setMode(m);
      useEditor.getState().set({ tool: m === "eskiz" ? "pen" : null, compare: false, mask: [] });
      writeUrl(m, m === "eskiz" && eskizTab === "mato" ? "mato" : null);
      update((x) => ({ ...x, last_mode: m }));
      patchWork(work.id, { last_mode: m }).catch(() => undefined); // best-effort: the mode itself already switched
    },
    [mode, eskizTab, saveDrawing, update, work.id],
  );

  const onEskizTab = useCallback((t: EskizTab) => {
    setEskizTab(t);
    writeUrl("eskiz", t === "mato" ? "mato" : null);
  }, []);
  const openMato = useCallback(() => {
    onEskizTab(eskizTab === "mato" && panelsOpen ? "layers" : "mato");
    setPanelsOpen(true);
  }, [onEskizTab, eskizTab, panelsOpen, setPanelsOpen]);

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
      useEditor.getState().set({ mask: [], instruction: "", tool: null, compare: true });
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

  const onExport = useCallback(async () => {
    const save = (blob: Blob, name: string) => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    try {
      if (mode === "lekalo") return toast.info("Lekalo eksporti (PDF 1:1) keyingi bosqichda.");
      if (mode === "ai" && result) return save(await (await fetch(result.image_url)).blob(), `${work.title || "andoza"}-render.png`);
      const blob = await exportSketch();
      if (!blob) return toast.info("Eksport uchun avval eskiz chizing yoki yuklang.");
      save(blob, `${work.title || "andoza"}-eskiz.png`);
    } catch {
      toast.error("Eksport qilib bo'lmadi. Qaytadan urinib ko'ring.");
    }
  }, [mode, result, work.title]);

  // ---------- keyboard (Cmd/Ctrl+Z, P, E, B, Enter; Tab/F Zen) ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = isTyping(el);
      const st = useEditor.getState();
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (mode !== "eskiz") return;
        if (e.shiftKey) st.redoStroke();
        else st.undo();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || el.closest("[role=dialog]")) return;
      // Tab toggles Zen only from the page/canvas, so keyboard users can still tab through the controls
      if (e.key === "Tab" && (el === document.body || el === canvasRef.current)) {
        e.preventDefault();
        setZen((z) => !z);
        return;
      }
      if (e.key === "Escape" && zen) return setZen(false);
      const k = e.key.toLowerCase();
      if (k === "f") {
        e.preventDefault();
        setZen((z) => !z);
        return;
      }
      if (mode === "eskiz") {
        if (k === "p") st.set({ tool: "pen" });
        else if (k === "e") st.set({ tool: "eraser" });
        return;
      }
      if (mode !== "ai") return;
      if (k === "b" && result) {
        // the brush prompt autofocuses on switch; keep the shortcut letter from being typed into it
        e.preventDefault();
        st.set({ tool: st.tool === "brush" ? null : "brush", compare: false });
      } else if (e.key === "Enter" && el.tagName !== "BUTTON") {
        e.preventDefault();
        if (st.tool === "brush") void onEdit();
        else void onRender();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, zen, result, onEdit, onRender]);

  const pickHistory = (v: VersionDTO) => {
    if (v.kind === "sketch") {
      useEditor.getState().clearSketch();
      setBgUrl(v.image_url);
    }
    void setCurrent(v);
  };

  const reference = doc?.reference?.image_url ? { url: doc.reference.image_url, opacity: doc.reference.opacity } : null;

  const sketchPanel = (
    <section aria-label="Eskiz" className="relative shrink-0">
      <h2 className="sr-only">Eskiz</h2>
      <div className="relative overflow-hidden rounded-[6px] bg-white shadow-[0_12px_40px_rgba(23,23,23,.14)]" style={{ width: size, height: size }} data-testid="sketch-panel">
        <SketchCanvas backgroundUrl={bgUrl} size={size} reference={reference} readOnly={mode !== "eskiz"} />
        {mode === "ai" && (
          <span className="pointer-events-none absolute left-3 top-3 inline-flex h-[26px] items-center gap-1.5 rounded-pill bg-white/95 px-2.5 text-[12px] font-bold shadow-card">
            Eskiz{s.sketchDirty ? " · saqlanmoqda…" : ""}
          </span>
        )}
      </div>
    </section>
  );

  const panel =
    mode === "ai" ? (
      <SidePanels
        wide={wide}
        open={panelsOpen}
        onOpen={setPanelsOpen}
        side={panelSide}
        label="Yon panel bo'limlari"
        tabs={AI_TABS}
        tab={s.tab}
        onTab={(t) => s.set({ tab: t })}
        footer={
          <>
            <p className="flex justify-between text-[12.5px] text-grey-1">
              <span>Bugungi bepul AI renderlar</span>
              <b className="text-ink">{credits} / 20</b>
            </p>
            <ProgressBar value={(credits / 20) * 100} className="mt-1.5" label="Bepul renderlar" />
          </>
        }
      >
        {s.tab === "variants" && <VariantsTab work={work} result={result} byId={byId} aiIndex={aiIndex} run={run} upsertVersions={upsertVersions} setCurrent={setCurrent} update={update} />}
        {s.tab === "advisor" && <AdvisorTab work={work} result={result} run={run} update={update} />}
        {s.tab === "history" && <HistoryTab versions={work.versions} currentId={current?.id ?? null} aiIndex={aiIndex} onPick={pickHistory} />}
        {s.tab === "tags" && <TagsTab work={work} update={update} />}
      </SidePanels>
    ) : mode === "eskiz" ? (
      <SidePanels wide={wide} open={panelsOpen} onOpen={setPanelsOpen} side={panelSide} label="Eskiz panellari" tabs={ESKIZ_TABS} tab={eskizTab} onTab={onEskizTab}>
        {eskizTab === "layers" ? <LayersPanel doc={doc} garment={s.garment} /> : <FabricPanel />}
      </SidePanels>
    ) : (
      <SidePanels wide={wide} open={panelsOpen} onOpen={setPanelsOpen} side={panelSide} label="Lekalo panellari" tabs={LEKALO_TABS} tab="pieces" onTab={() => undefined}>
        <PiecesPanel />
      </SidePanels>
    );

  return (
    <div className="flex h-dvh min-h-[560px] w-full flex-col overflow-hidden bg-ed-bg text-ed-text" data-testid="studio-editor" data-mode={mode} data-zen={zen || undefined}>
      {!zen && (
        <TopBar
          title={title}
          onTitle={setTitle}
          version={work.versions.length}
          status={work.status}
          saving={s.sketchDirty}
          mode={mode}
          onMode={switchMode}
          canUndo={mode === "eskiz" ? s.strokes.length > 0 : mode === "ai" && canUndoAi}
          canRedo={mode === "eskiz" && s.redo.length > 0}
          onUndo={mode === "ai" ? onUndoAi : s.undo}
          onRedo={s.redoStroke}
          zoom={zoom}
          onZoom={setZoom}
          onShare={onShare}
          onExport={onExport}
          onPublish={() => setPublishOpen(true)}
          canPublish={!!result}
          wide={wide}
          panelsOpen={panelsOpen}
          onPanels={() => setPanelsOpen(!panelsOpen)}
        />
      )}

      <div className={cn("flex min-h-0 flex-1", toolSide === "right" && "flex-row-reverse")}>
        {!zen && (
          <Toolbar
            mode={mode}
            side={toolSide}
            onUpload={onUpload}
            hasResult={!!result}
            onUndoAi={onUndoAi}
            canUndoAi={canUndoAi}
            onMato={openMato}
            matoOpen={mode === "eskiz" && eskizTab === "mato" && panelsOpen}
          />
        )}

        <div className="relative min-w-0 flex-1">
          <div
            ref={canvasRef}
            tabIndex={-1}
            aria-label="Kanvas"
            className="ed-canvas absolute inset-0 overflow-auto text-ink focus:outline-none"
            style={{ "--ed-zoom": zoom } as React.CSSProperties}
            data-testid="canvas-area"
          >
            <div
              className="flex min-h-full w-max min-w-full items-center justify-center p-6"
              style={{
                paddingRight: 24 + (panelSide === "right" ? panelGap : 0) + (toolSide === "right" ? sliderGap : 0),
                paddingLeft: 24 + (panelSide === "left" ? panelGap : 0) + (toolSide === "left" ? sliderGap : 0),
              }}
            >
              {mode === "eskiz" && sketchPanel}
              {mode === "lekalo" && <LekaloEmpty />}
              {mode === "ai" && (
                <div className="flex flex-col items-center gap-4">
                  <div className="flex items-start gap-4">
                    {sketchPanel}
                    <section aria-label="Render" className="relative shrink-0">
                      <h2 className="sr-only">Render</h2>
                      <RenderPanel result={result} sketch={sketch} label={result ? aiIndex.get(result.id) ?? null : null} size={size} />
                      {result && sketch && (
                        <Button
                          size="sm"
                          variant={s.compare ? "ai-plain" : "secondary"}
                          onClick={() => s.set({ compare: !s.compare, tool: s.tool === "brush" ? null : s.tool })}
                          aria-pressed={s.compare}
                          className="absolute bottom-3 right-3 z-20"
                        >
                          <Columns2 className="size-4" strokeWidth={1.75} aria-hidden /> Oldin / keyin
                        </Button>
                      )}
                    </section>
                  </div>
                  <div style={{ width: Math.max(size * 2 + 16, 560) }} className="max-w-full">
                    <PromptBar onRender={onRender} onEdit={onEdit} hasResult={!!result} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {mode === "eskiz" && !zen && <EdgeSliders side={toolSide} />}
          {!zen && panel}

          <button
            type="button"
            onClick={() => setZen((z) => !z)}
            aria-label={zen ? "Zen rejimidan chiqish" : "Zen rejimi"}
            title={zen ? "Zen rejimidan chiqish (Tab, F, Esc)" : "Zen rejimi (Tab yoki F)"}
            className={cn(
              "absolute bottom-3 z-30 grid size-11 place-items-center rounded-full border border-ed-line bg-ed-panel text-ed-text shadow-[0_8px_24px_rgba(43,38,34,.08)] hover:bg-ed-hover",
              toolSide === "left" ? "left-3" : "right-3",
            )}
            data-testid="zen-toggle"
          >
            {zen ? <Minimize className="size-5" strokeWidth={1.75} aria-hidden /> : <Maximize className="size-5" strokeWidth={1.75} aria-hidden />}
          </button>
        </div>
      </div>

      {!zen && <StatusBar mode={mode} doc={doc} garment={s.garment} tool={s.tool} zoom={zoom} />}

      <PublishDialog open={publishOpen} onOpenChange={setPublishOpen} work={work} run={run} update={update} forOffer={forOffer} />
    </div>
  );
}
