"use client";
/**
 * Client-side page data (docs/pages-split-plan.md §2–3). Pages render on the client and load their
 * props from GET /api/page-data/{name}; this works the same on `next start` and on the static export.
 */
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useEffect, useMemo, useRef } from "react";
import { buttonVariants } from "@/components/ui/button-variants";
import { Skeleton } from "@/components/ui/misc";
import { EmptyState, ErrorState } from "@/components/ui/ml";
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
    <div className="mx-auto flex w-full max-w-[560px] flex-1 items-center justify-center py-16">
      <EmptyState
        title="Sahifa topilmadi"
        text="Havola eskirgan yoki bu sahifa faqat egasiga ko'rinadi."
        image="/media/hero/katalog.webp"
        action={
          <Link href="/katalog" className={buttonVariants({ variant: "primary", size: "md" })}>
            Katalogga qaytish
          </Link>
        }
      />
    </div>
  );
}

function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 py-4" aria-busy="true" aria-label="Yuklanmoqda">
      <Skeleton className="h-36 rounded-card" />
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-9 w-40 rounded-pill" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="aspect-[4/5] rounded-card" />
        ))}
      </div>
    </div>
  );
}

interface Props<N extends PageName> {
  name: N;
  /** Route pattern of a dynamic page, e.g. "/w/[slug]": its params are read from the real URL. */
  route?: string;
  /** Query keys that only drive client UI (e.g. the editor's ?mode=): passed to children, never refetched on. */
  ignore?: string[];
  children: (data: PageDataOf<N>, query: Record<string, string>) => ReactNode;
}

function Inner<N extends PageName>({ name, route, ignore, children }: Props<N>) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const carried = sp.get(REAL_PATH_PARAM);
  const router = useRouter();
  const qc = useQueryClient();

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

  const ignoreKey = ignore?.join(",") ?? "";
  const fetchQuery = useMemo(() => {
    if (!ignoreKey) return query;
    const skip = new Set(ignoreKey.split(","));
    return Object.fromEntries(Object.entries(query).filter(([k]) => !skip.has(k)));
  }, [query, ignoreKey]);

  const { data, error, isFetching } = useQuery({
    queryKey: ["page", name, fetchQuery],
    queryFn: async () => {
      const res = await apiFetch(`/api/page-data/${name}?${new URLSearchParams(fetchQuery)}`);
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
  const key = JSON.stringify(fetchQuery);
  if (shown.current && shown.current.key !== key && !(data && "data" in data) && !isFetching) shown.current = null;
  if (data && "data" in data) shown.current = { key, data: data.data };
  const redirectTo = data && "redirect" in data && !isFetching && !shown.current ? data.redirect : null;
  useEffect(() => {
    if (redirectTo) router.replace(redirectTo);
  }, [redirectTo, router]);

  if (error)
    return (
      <div className="py-12">
        <ErrorState onRetry={() => void qc.invalidateQueries({ queryKey: ["page", name, fetchQuery] })} />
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
