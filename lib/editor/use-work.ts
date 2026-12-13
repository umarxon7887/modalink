"use client";
import { apiFetch } from "@/lib/api-client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import type { VersionDTO, WorkDetailDTO } from "@/lib/data/types";

export function useWork(initial: WorkDetailDTO) {
  const qc = useQueryClient();
  const key = useMemo(() => ["work", initial.id], [initial.id]);
  const { data } = useQuery<WorkDetailDTO>({
    queryKey: key,
    initialData: initial,
    queryFn: async () => (await (await apiFetch(`/api/works/${initial.id}`)).json()).work,
    staleTime: Infinity,
  });
  const work = data ?? initial;

  const update = useCallback((fn: (w: WorkDetailDTO) => WorkDetailDTO) => qc.setQueryData<WorkDetailDTO>(key, (w) => fn(w ?? initial)), [qc, key, initial]);

  const upsertVersions = useCallback(
    (vs: VersionDTO[], patch: Partial<WorkDetailDTO> = {}) =>
      update((w) => {
        const map = new Map(w.versions.map((v) => [v.id, v]));
        vs.forEach((v) => map.set(v.id, v));
        return { ...w, ...patch, versions: [...map.values()].sort((a, b) => a.created_at.localeCompare(b.created_at)) };
      }),
    [update],
  );

  const byId = useMemo(() => new Map(work.versions.map((v) => [v.id, v])), [work.versions]);
  const current = work.current_version_id ? byId.get(work.current_version_id) ?? null : null;

  /** Sketch shown in the left panel: ancestor sketch of the current version, else the latest sketch. */
  const sketch = useMemo(() => {
    let v = current;
    for (let i = 0; v && i < 50; i++) {
      if (v.kind === "sketch") return v;
      v = v.parent_id ? byId.get(v.parent_id) ?? null : null;
    }
    return [...work.versions].reverse().find((x) => x.kind === "sketch") ?? null;
  }, [current, byId, work.versions]);

  /** AI result shown in the right panel. */
  const result = current && current.kind !== "sketch" ? current : null;

  /** Running number of AI versions, for the "AI · N-variant" label. */
  const aiIndex = useMemo(() => {
    const m = new Map<string, number>();
    work.versions.filter((v) => v.kind !== "sketch").forEach((v, i) => m.set(v.id, i + 1));
    return m;
  }, [work.versions]);

  return { work, update, upsertVersions, byId, current, sketch, result, aiIndex };
}
