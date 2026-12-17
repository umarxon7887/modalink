"use client";
import type Konva from "konva";
import { useEffect, useRef, useState } from "react";
import { Image as KImage, Layer, Line, Rect, Stage } from "react-konva";
import { garmentSvg } from "@/lib/demo-art/garment";
import { useEditor } from "@/lib/editor/store";
import { TOKENS } from "@/lib/tokens";

export const SKETCH_SIZE = 1024;

/** Module-level exporter so the prompt bar can grab the drawing as PNG (canvas → /sketch). */
let exporter: (() => Promise<Blob | null>) | null = null;
export const exportSketch = () => (exporter ? exporter() : Promise.resolve(null));

function useHtmlImage(src: string | null) {
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement } | null>(null);
  useEffect(() => {
    if (!src) return;
    const i = new window.Image();
    i.crossOrigin = "anonymous";
    i.onload = () => setLoaded({ src, img: i });
    i.src = src;
  }, [src]);
  return src && loaded?.src === src ? loaded.img : null;
}

export default function SketchCanvas({
  backgroundUrl,
  size,
  reference = null,
  readOnly = false,
}: {
  backgroundUrl: string | null;
  size: number;
  /** light reference picture under the drawing (AI idea at 30 %); never exported */
  reference?: { url: string; opacity: number } | null;
  readOnly?: boolean;
}) {
  const stageRef = useRef<Konva.Stage>(null);
  const refNode = useRef<Konva.Image>(null);
  const drawing = useRef(false);
  const { tool, penSize, penOpacity, strokes, template, addStroke, extendStroke } = useEditor();
  const bg = useHtmlImage(backgroundUrl);
  const refImg = useHtmlImage(reference?.url || null);
  const tplUrl = template ? `data:image/svg+xml;utf8,${encodeURIComponent(garmentSvg({ garment: template, colors: [] }, "template"))}` : null;
  const tpl = useHtmlImage(tplUrl);
  const scale = size / SKETCH_SIZE;
  const canDraw = !readOnly && (tool === "pen" || tool === "eraser");

  useEffect(() => {
    exporter = () =>
      new Promise((resolve) => {
        const stage = stageRef.current;
        if (!stage) return resolve(null);
        const r = refNode.current;
        r?.hide();
        stage.toBlob({
          pixelRatio: 1 / scale,
          mimeType: "image/png",
          callback: (b) => {
            r?.show();
            resolve(b);
          },
        });
      });
    return () => {
      exporter = null;
    };
  }, [scale]);

  const pos = () => {
    const p = stageRef.current?.getPointerPosition();
    return p ? { x: p.x / scale, y: p.y / scale } : null;
  };

  const fit = (img: HTMLImageElement) => {
    const r = Math.min(SKETCH_SIZE / img.width, SKETCH_SIZE / img.height);
    return { width: img.width * r, height: img.height * r, x: (SKETCH_SIZE - img.width * r) / 2, y: (SKETCH_SIZE - img.height * r) / 2 };
  };

  // fit the background image inside the square
  let bgBox = { x: 0, y: 0, w: SKETCH_SIZE, h: SKETCH_SIZE };
  if (bg) {
    const r = Math.min(SKETCH_SIZE / bg.width, SKETCH_SIZE / bg.height);
    bgBox = { w: bg.width * r, h: bg.height * r, x: (SKETCH_SIZE - bg.width * r) / 2, y: (SKETCH_SIZE - bg.height * r) / 2 };
  }

  return (
    <Stage
      ref={stageRef}
      width={size}
      height={size}
      scaleX={scale}
      scaleY={scale}
      style={{ cursor: canDraw ? "crosshair" : "default", touchAction: "none" }}
      onPointerDown={() => {
        if (!canDraw) return;
        const p = pos();
        if (!p) return;
        drawing.current = true;
        addStroke({ tool: tool as "pen" | "eraser", size: tool === "eraser" ? penSize * 6 : penSize, opacity: tool === "eraser" ? 1 : penOpacity, points: [p.x, p.y, p.x + 0.1, p.y] });
      }}
      onPointerMove={() => {
        if (!drawing.current) return;
        const p = pos();
        if (p) extendStroke(p.x, p.y);
      }}
      onPointerUp={() => {
        drawing.current = false;
      }}
      onPointerLeave={() => {
        drawing.current = false;
      }}
    >
      <Layer listening={false}>
        <Rect width={SKETCH_SIZE} height={SKETCH_SIZE} fill={TOKENS.surface} />
      </Layer>
      <Layer>
        {refImg && <KImage ref={refNode} image={refImg} {...fit(refImg)} opacity={reference?.opacity ?? 0.3} listening={false} />}
        {bg && <KImage image={bg} x={bgBox.x} y={bgBox.y} width={bgBox.w} height={bgBox.h} listening={false} />}
        {tpl && <KImage image={tpl} width={SKETCH_SIZE} height={SKETCH_SIZE} listening={false} />}
        {strokes.map((s, i) => (
          <Line
            key={i}
            points={s.points}
            stroke={TOKENS.ink}
            strokeWidth={s.size}
            opacity={s.opacity ?? 1}
            lineCap="round"
            lineJoin="round"
            tension={0.4}
            globalCompositeOperation={s.tool === "eraser" ? "destination-out" : "source-over"}
            listening={false}
          />
        ))}
      </Layer>
    </Stage>
  );
}
