/** Result of a page loader (docs/pages-split-plan.md §2): data for the client view, or where to go instead. */
export type PageResult<T> = { data: T } | { redirect: string } | { notFound: true };

/** Query of a page-data request: route params and search params, flattened (route params win). */
export type PageQuery = Record<string, string | undefined>;

export const ok = <T,>(data: T): PageResult<T> => ({ data });
export const go = (to: string): PageResult<never> => ({ redirect: to });
export const missing = (): PageResult<never> => ({ notFound: true });

/** `?next=` values must stay in-app. */
export const safeNext = (v: string | undefined): string | null => (v && v.startsWith("/") && !v.startsWith("//") ? v : null);
