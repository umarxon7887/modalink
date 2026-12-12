"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { useState } from "react";
import { Toaster } from "@/components/ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, refetchOnWindowFocus: false } } }));
  return (
    <QueryClientProvider client={client}>
      {/* reducedMotion="user": springs become instant when prefers-reduced-motion is set (spec §8) */}
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 400, damping: 32 }}>
        {children}
        <Toaster />
      </MotionConfig>
    </QueryClientProvider>
  );
}
