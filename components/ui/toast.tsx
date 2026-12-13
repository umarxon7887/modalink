"use client";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Spark } from "./ml";
import { create } from "zustand";
import { cn } from "@/lib/utils";

type Tone = "info" | "success" | "error";
interface ToastItem { id: number; message: string; tone: Tone }
interface ToastState { items: ToastItem[]; push: (message: string, tone?: Tone) => void; dismiss: (id: number) => void }

let seq = 0;
export const useToasts = create<ToastState>((set, get) => ({
  items: [],
  push: (message, tone = "info") => {
    const id = ++seq;
    set({ items: [...get().items, { id, message, tone }] });
    setTimeout(() => get().dismiss(id), 4500);
  },
  dismiss: (id) => set({ items: get().items.filter((t) => t.id !== id) }),
}));

export const toast = {
  info: (m: string) => useToasts.getState().push(m, "info"),
  success: (m: string) => useToasts.getState().push(m, "success"),
  error: (m: string) => useToasts.getState().push(m, "error"),
};

/** Design v2 toast: dark card, bottom-right, ✳ / status icon tile (prototype .toast). */
export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div className="pointer-events-none fixed bottom-20 right-4 z-[60] flex flex-col items-end gap-2 md:bottom-7 md:right-7" role="status" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="pointer-events-auto flex max-w-[min(420px,90vw)] items-center gap-3 rounded-[14px] bg-obsidian px-4 py-3 text-[13.5px] text-white shadow-[0_20px_40px_-12px_rgba(0,0,0,.4)]"
          >
            <span
              className={cn(
                "grid size-[34px] shrink-0 place-items-center rounded-[10px] text-white",
                t.tone === "error" ? "bg-terracotta" : t.tone === "success" ? "bg-sage" : "bg-violet",
              )}
            >
              {t.tone === "error" ? (
                <AlertCircle className="size-4" strokeWidth={1.9} aria-hidden />
              ) : t.tone === "success" ? (
                <CheckCircle2 className="size-4" strokeWidth={1.9} aria-hidden />
              ) : (
                <Spark className="size-4" />
              )}
            </span>
            <span className="font-semibold">{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
