"use client";
import { forwardRef, useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** `matchMedia` as state (client-only editor; the server snapshot assumes a wide desktop). */
export function useMedia(query: string, server = true) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => server,
  );
}

/** Below this width the right panels become a slide-over drawer and the top bar compresses (tablets). */
export const WIDE = "(min-width: 1180px)";

/**
 * Dark-shell tool button: 44 px touch target, visible label in `title` + `aria-label`, never hover-only.
 * `tone="ai"` is the only place violet appears in the shell.
 */
export const EdButton = forwardRef<
  HTMLButtonElement,
  { label: string; active?: boolean; tone?: "default" | "ai"; children: ReactNode; className?: string } & React.ButtonHTMLAttributes<HTMLButtonElement>
>(function EdButton({ label, active, tone = "default", children, className, ...rest }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-[12px] text-ed-text transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ed-text disabled:cursor-not-allowed disabled:opacity-35",
        // selected = soft warm tint + thin ink border, never a solid dark fill
        active
          ? tone === "ai"
            ? "border-[1.5px] border-violet/60 bg-violet-soft text-violet-2"
            : "border-[1.5px] border-ed-text/60 bg-ed-hover text-ed-text"
          : tone === "ai"
            ? "text-violet-2 hover:bg-violet-soft"
            : "hover:bg-ed-hover",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

/** Small popover menu (the "…" menu, templates). Closes on outside click and Escape. */
export function Popover({
  open,
  onClose,
  children,
  className,
  label,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-popover-trigger]")) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={ref} role="menu" aria-label={label} className={cn("absolute z-50 rounded-[14px] border border-ed-line bg-ed-panel p-1.5 text-ed-text shadow-[0_14px_36px_rgba(43,38,34,.14)]", className)}>
      {children}
    </div>
  );
}

export function MenuItem({ children, onClick, disabled, checked }: { children: ReactNode; onClick: () => void; disabled?: boolean; checked?: boolean }) {
  return (
    <button
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[13.5px] font-semibold hover:bg-ed-hover disabled:opacity-40"
    >
      {children}
    </button>
  );
}
