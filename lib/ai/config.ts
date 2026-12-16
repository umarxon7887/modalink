import "server-only";

export const isDemoMode = () => process.env.DEMO_MODE === "true";

/** Spec §4 model table (endpoints verified on fal.ai 2026-12-12, see docs/decisions.md #8). */
export const MODELS = {
  ideas: { primary: "fal-ai/nano-banana-2", fallback: "fal-ai/flux-2-pro" },
  render: { primary: "fal-ai/nano-banana-2/edit", fallback: "fal-ai/flux-2-pro/edit" },
  variants: { primary: "fal-ai/nano-banana-2/edit", fallback: "fal-ai/flux-2-pro/edit" },
  edit: { primary: "fal-ai/nano-banana-2/edit", fallback: "fal-ai/nano-banana-pro/edit" },
  fabric: { primary: "fal-ai/nano-banana-2/edit", fallback: "fal-ai/nano-banana-pro/edit" },
  claude: "claude-sonnet-5-5",
} as const;

export const AI_TIMEOUT_MS = 90_000;
