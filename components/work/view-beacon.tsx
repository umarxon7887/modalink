"use client";
import { apiFetch } from "@/lib/api-client";
import { useEffect } from "react";

/** Counts a work view once per page load (server dedups per viewer per day). */
export function ViewBeacon({ workId }: { workId: string }) {
  useEffect(() => {
    void apiFetch(`/api/works/${workId}/view`, { method: "POST", keepalive: true }).catch(() => undefined);
  }, [workId]);
  return null;
}
