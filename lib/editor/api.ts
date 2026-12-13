"use client";
import { apiFetch } from "@/lib/api-client";
import type { VersionDTO, Work } from "@/lib/data/types";

export class ClientApiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await apiFetch(url, init);
  } catch {
    throw new ClientApiError("network", "Internet aloqasi yo'q. Qaytadan urinib ko'ring.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ClientApiError(data.error?.code ?? "unknown", data.error?.message_uz ?? "Xato yuz berdi. Qaytadan urinib ko'ring.");
  return data as T;
}

export const postJson = <T>(url: string, body: unknown) =>
  call<T>(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const patchWork = (id: string, patch: Partial<Work>) =>
  call<{ work: Work }>(`/api/works/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });

export async function uploadSketch(workId: string, blob: Blob, replaceVersionId?: string) {
  const fd = new FormData();
  fd.append("file", blob, "sketch.png");
  if (replaceVersionId) fd.append("replace_version_id", replaceVersionId);
  return call<{ version: VersionDTO }>(`/api/works/${workId}/sketch`, { method: "POST", body: fd });
}
