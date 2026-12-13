"use client";
/**
 * Client-side page data (docs/pages-split-plan.md §2–3). Pages render on the client and load their
 * props from GET /api/page-data/{name}; this works the same on `next start` and on the static export.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useMemo, useRef } from "react";
import { Skeleton } from "@/components/ui/misc";
import { apiFetch, BASE_PATH } from "@/lib/api-client";
import type { PageDataOf, PageName } from "@/lib/page-data/loaders";
import type { PageResult } from "@/lib/page-data/types";

/** Query param the static 404 fallback uses to carry the real URL to a placeholder page. */
export const REAL_PATH_PARAM = "__p";

const stripBase = (p: string) => (BASE_PATH && p.startsWith(BASE_PATH) ? p.slice(BASE_PATH.length) || "/" : p);

/** "/w/[slug]" + "/w/abc" → {slug: "abc"}; null when the path does not fit the pattern. */
export function matchRoute(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split("/").filter(Boolean);
  const b = path.split("?")[0].split("#")[0].split("/").filter(Boolean);
  if (a.length !== b.length) return null;
  const out: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    const m = a[i].match(/^\[(\w+)\]$/);
    if (m) out[m[1]] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return out;
}

/** router whose refresh() also reloads client page data (server pages used to re-render on refresh). */
export function useAppRouter() {
  const router = useRouter();
  const qc = useQueryClient();
  return useMemo(
    () => ({
      ...router,
      refresh: () => {
        void qc.invalidateQueries({ queryKey: ["page"] });
        router.refresh();
      },
    }),
    [router, qc],
  );
}

export function NotFoundView() {
  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <h1 className="text-title">Sahifa topilmadi</h1>
      <p className="mt-2 text-body text-muted">Havola eskirgan yoki ish faqat egasiga ko&apos;rinadi.</p>
      <Link href="/studio" className="mt-6 text-subhead font-medium text-primary-text">
        Studioga qaytish
      </Link>
    </div>
  );
}

function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-8 md:px-6" aria-busy="true" aria-label="Yuklanmoqda">
      <Skeleton className="h-9 w-1/3" />
      <Skeleton className="h-4 w-1/2" />
      <div className="grid grid-cols-2 gap-4 pt-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-square" />
        ))}
      </div>
    </div>
  );
}

interface Props<N extends PageName> {
  name: N;
  /** Route pattern of a dynamic page, e.g. "/w/[slug]": its params are read from the real URL. */
  route?: string;
  children: (data: PageDataOf<N>, query: Record<string, string>) => ReactNode;
}

function Inner<N extends PageName>({ name, route, children }: Props<N>) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const carried = sp.get(REAL_PATH_PARAM);
  const router = useRouter();

  // Static export: the 404 fallback sent us to a placeholder (/w/_/?__p=/w/abc?tab=x) — restore the real URL.
  useEffect(() => {
    if (carried) window.history.replaceState(null, "", BASE_PATH + carried);
  }, [carried]);

  const query = useMemo(() => {
    const realPath = carried ? stripBase(carried) : pathname;
    const search = carried ? new URLSearchParams(carried.split("?")[1]?.split("#")[0] ?? "") : sp;
    const q: Record<string, string> = {};
    search.forEach((v, k) => {
      if (k !== REAL_PATH_PARAM) q[k] = v;
    });
    return { ...q, ...(route ? (matchRoute(route, realPath) ?? {}) : {}) };
  }, [carried, pathname, sp, route]);

  const { data, error, isFetching } = useQuery({
    queryKey: ["page", name, query],
    queryFn: async () => {
      const res = await apiFetch(`/api/page-data/${name}?${new URLSearchParams(query)}`);
      if (res.status === 404) return { notFound: true } as const;
      if (!res.ok) throw new Error(`page-data ${name}: ${res.status}`);
      return (await res.json()) as PageResult<PageDataOf<N>>;
    },
    staleTime: 0,
  });

  // Last page data this mount rendered. A redirect is followed only from a fresh fetch (never from the
  // cache) and only before the page has shown data: a background refetch (after router.refresh()) that
  // turns into a redirect while the user is already navigating elsewhere must not hijack that navigation.
  const shown = useRef<{ key: string; data: PageDataOf<N> } | null>(null);
  const key = JSON.stringify(query);
  if (shown.current && shown.current.key !== key && !(data && "data" in data) && !isFetching) shown.current = null;
  if (data && "data" in data) shown.current = { key, data: data.data };
  const redirectTo = data && "redirect" in data && !isFetching && !shown.current ? data.redirect : null;
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (error)
    return (
      <div className="mx-auto w-full max-w-[640px] px-6 py-24 text-center">
        <p className="text-headline">Server bilan aloqa yo&apos;q.</p>
        <p className="mt-2 text-subhead text-muted">Birozdan keyin sahifani yangilang.</p>
      </div>
    );
  if (data && "data" in data) return <>{children(data.data, query)}</>;
  if (shown.current) return <>{children(shown.current.data, query)}</>;
  if (!data || "redirect" in data || isFetching) return <Loading />;
  return <NotFoundView />;
}

/** Loads a page's data and renders it; handles redirects, 404 and the loading state. */
export function PageData<N extends PageName>(props: Props<N>) {
  return (
    <Suspense fallback={<Loading />}>
      <Inner {...props} />
    </Suspense>
  );
}
