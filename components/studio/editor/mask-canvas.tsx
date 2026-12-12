"use client";
import type Konva from "konva";
import { useEffect, useRef } from "react";
import { Layer, Line, Stage } from "react-konva";
import { useEditor } from "@/lib/editor/store";
import { TOKENS } from "@/lib/tokens";

export const MASK_SIZE = 1024;
let maskExporter: (() => string | null) | null = null;
/** Mask as black-on-transparent PNG data URL at 1024px (server turns it into the purple mark). */
export const exportMask = () => (maskExporter ? maskExporter() : null);

/** F3: semi-transparent purple (#7D3FC9, 50%) brush strokes over the render. */
export default function MaskCanvas({ size }: { size: number }) {
  const stageRef = useRef<Konva.Stage>(null);
  const drawing = useRef(false);
  const { mask, brushSize, addMaskStroke, extendMask } = useEditor();
  const scale = size / MASK_SIZE;

  useEffect(() => {
    maskExporter = () => {
      const s = stageRef.current;
      if (!s || !useEditor.getState().mask.length) return null;
      return s.toDataURL({ pixelRatio: 1 / scale, mimeType: "image/png" });
    };
    return () => {
      maskExporter = null;
    };
  }, [scale]);

  const pos = () => {
    const p = stageRef.current?.getPointerPosition();
    return p ? { x: p.x / scale, y: p.y / scale } : null;
  };

  return (
    <div
      className="absolute inset-0"
      data-testid="mask-canvas"
      style={{ opacity: 0.5 }}
    >
      <Stage
        ref={stageRef}
        width={size}
        height={size}
        scaleX={scale}
        scaleY={scale}
        style={{ cursor: "crosshair", touchAction: "none" }}
        onPointerDown={() => {
          const p = pos();
          if (!p) return;
          drawing.current = true;
          addMaskStroke(brushSize, p.x, p.y);
        }}
        onPointerMove={() => {
          if (!drawing.current) return;
          const p = pos();
          if (p) extendMask(p.x, p.y);
        }}
        onPointerUp={() => (drawing.current = false)}
        onPointerLeave={() => (drawing.current = false)}
      >
        <Layer>
          {mask.map((m, i) => (
            <Line
              key={i}
              points={m.points}
              stroke={TOKENS.ai}
              strokeWidth={m.size}
              lineCap="round"
              lineJoin="round"
              tension={0.3}
              listening={false}
            />
          ))}
        </Layer>
      </Stage>
    </div>
  );
}
