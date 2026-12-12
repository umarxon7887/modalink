/**
 * Design tokens for places that cannot use Tailwind classes (Konva canvas, inline styles).
 * Mirrors app/globals.css @theme and docs/design/tokens.json — keep in sync.
 */
export const TOKENS = {
  surface: "#FFFFFF",
  ink: "#1D1D1F",
  ai: "#7D3FC9",
  canvas: "#F2F2F2",
} as const;
