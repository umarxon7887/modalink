import "server-only";
import { getRepo } from "@/lib/data";
import type { Notification } from "@/lib/data/types";

/** Fire-and-forget notifications; failures never break the action that triggered them. */
export async function notifyMany(rows: Omit<Notification, "id" | "created_at" | "read_at">[]) {
  try {
    await getRepo().addNotifications(rows);
  } catch (e) {
    console.warn("[notify]", e instanceof Error ? e.message : e);
  }
}

export const notify = (row: Omit<Notification, "id" | "created_at" | "read_at">) => notifyMany([row]);
