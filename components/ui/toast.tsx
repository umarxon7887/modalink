"use client";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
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

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ type: "spring", stiffness: 400, damping: 32 }}
            className={cn(
              "material pointer-events-auto flex max-w-[90vw] items-center gap-2 rounded-full px-4 py-2.5 text-subhead shadow-pop",
              t.tone === "error" && "text-danger-text",
            )}
          >
            {t.tone === "error" ? (
              <AlertCircle className="size-4" strokeWidth={1.75} aria-hidden />
            ) : t.tone === "success" ? (
              <CheckCircle2 className="size-4" strokeWidth={1.75} aria-hidden />
            ) : (
              <Info className="size-4" strokeWidth={1.75} aria-hidden />
            )}
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
