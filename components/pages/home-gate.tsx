"use client";
/** "/": the marketing landing for guests, the home dashboard for signed-in members (never both). */
import type { ReactNode } from "react";
import { useHeaderUser } from "@/components/layout/header";
import { HomePage } from "./home";

export function HomeGate({ landing }: { landing: ReactNode }) {
  const user = useHeaderUser();
  if (user === undefined) return <div className="min-h-dvh" aria-busy="true" />;
  return user ? <HomePage /> : <>{landing}</>;
}
