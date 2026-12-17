"use client";
import { PanelRightClose, PanelRightOpen, X } from "lucide-react";
import type { ReactNode } from "react";
import { SegmentedControl } from "@/components/ui/misc";
import { cn } from "@/lib/utils";

export type PanelTab<T extends string> = { value: T; label: string };

/**
 * Right floating panels. ≥1180 px: a card floating over the canvas that collapses to a tab.
 * Narrower (tablets): a slide-over drawer with a backdrop, opened from the top bar "Panellar" button.
 * Always on the side opposite the tool column.
 */
export function SidePanels<T extends string>({
  wide,
  open,
  onOpen,
  side,
  tabs,
  tab,
  onTab,
  label,
  children,
  footer,
}: {
  wide: boolean;
  open: boolean;
  onOpen: (o: boolean) => void;
  side: "left" | "right";
  tabs: PanelTab<T>[];
  tab: T;
  onTab: (t: T) => void;
  label: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const body = (
    <>
      {wide ? (
        // the collapse handle hangs off the panel's inner edge so the tabs keep the full width
        <button
          type="button"
          onClick={() => onOpen(false)}
          aria-label="Panelni yig'ish"
          title="Panelni yig'ish"
          className={cn(
            "absolute top-3 grid size-11 place-items-center rounded-[12px] border border-ed-line bg-ed-panel text-ed-text shadow-[0_8px_24px_rgba(43,38,34,.08)] hover:bg-ed-hover",
            side === "right" ? "-left-14" : "-right-14",
          )}
        >
          <PanelRightClose className={cn("size-5", side === "left" && "rotate-180")} strokeWidth={1.75} aria-hidden />
        </button>
      ) : (
        <div className="flex items-center justify-between">
          <p className="serif text-[20px]">Panellar</p>
          <button type="button" onClick={() => onOpen(false)} aria-label="Panelni yopish" title="Panelni yopish" className="grid size-11 place-items-center rounded-[12px] text-grey-1 hover:bg-ivory hover:text-ink">
            <X className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      )}
      <SegmentedControl label={label} value={tab} onChange={onTab} options={tabs} />
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5" role="tabpanel" aria-label={tabs.find((t) => t.value === tab)?.label}>
        {children}
      </div>
      {footer && <div className="border-t border-line pt-3">{footer}</div>}
    </>
  );

  if (wide) {
    if (!open)
      return (
        <button
          type="button"
          onClick={() => onOpen(true)}
          className={cn("absolute top-3 z-30 inline-flex h-11 items-center gap-2 rounded-[12px] border border-ed-line bg-ed-panel px-3 text-[13px] font-bold text-ed-text shadow-[0_8px_24px_rgba(43,38,34,.08)]", side === "right" ? "right-3" : "left-3")}
        >
          <PanelRightOpen className="size-4" strokeWidth={1.75} aria-hidden /> Panellar
        </button>
      );
    return (
      <aside
        aria-label="Yon panel"
        data-testid="side-panels"
        className={cn("absolute bottom-3 top-3 z-30 flex w-[340px] flex-col gap-3 rounded-[18px] border border-line bg-white p-3.5 text-ink shadow-[0_18px_50px_rgba(23,23,23,.18)]", side === "right" ? "right-3" : "left-3")}
      >
        {body}
      </aside>
    );
  }

  return (
    <>
      <div
        aria-hidden
        onClick={() => onOpen(false)}
        className={cn("absolute inset-0 z-30 bg-[#2b2622]/15 transition-opacity", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <aside
        aria-label="Yon panel"
        data-testid="side-panels"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "absolute bottom-0 top-0 z-40 flex w-[min(380px,88%)] flex-col gap-3 bg-white p-3.5 text-ink shadow-[0_0_50px_rgba(43,38,34,.18)] transition-transform duration-200",
          side === "right" ? "right-0" : "left-0",
          open ? "translate-x-0" : side === "right" ? "translate-x-full" : "-translate-x-full",
        )}
      >
        {body}
      </aside>
    </>
  );
}
