import type { StyleSummary } from "@/lib/data/types";
import type { Tags } from "@/lib/schemas/analyze";

/**
 * Spec §7: count tags.style over all published works → top 3 as percentages;
 * the 5 most frequent HEX colours become the palette. No AI call.
 * Pass `labels` to show Uzbek style names (from tags_uz) while counting English keys.
 */
export function computeStyleSummary(works: { tags: Tags | null; tags_uz?: Tags | null }[]): StyleSummary {
  const styleCount = new Map<string, number>();
  const label = new Map<string, string>();
  const colorCount = new Map<string, number>();
  for (const w of works) {
    if (!w.tags) continue;
    w.tags.style.forEach((s, i) => {
      const key = s.toLowerCase();
      styleCount.set(key, (styleCount.get(key) ?? 0) + 1);
      const uz = w.tags_uz?.style[i];
      if (uz && !label.has(key)) label.set(key, uz);
    });
    for (const c of w.tags.colors) {
      const hex = c.hex.toUpperCase();
      colorCount.set(hex, (colorCount.get(hex) ?? 0) + 1);
    }
  }
  const sorted = [...styleCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
  const total = sorted.reduce((n, [, c]) => n + c, 0);
  const styles = sorted.map(([k, c]) => ({ name: label.get(k) ?? k, share: total ? Math.round((c / total) * 100) : 0 }));
  // make the shares add up to exactly 100
  if (styles.length) {
    const diff = 100 - styles.reduce((n, s) => n + s.share, 0);
    styles[0].share += diff;
  }
  const palette = [...colorCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([h]) => h);
  return { styles, palette };
}
