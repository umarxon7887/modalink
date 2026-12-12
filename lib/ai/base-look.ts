import type { Version } from "@/lib/data/types";
import type { Look } from "@/lib/demo-art/garment";
import { DEMO_LOOK } from "@/lib/demo-art/seed-data";

/** Procedural look stored on demo versions; real-model versions fall back to the demo garment. */
export const lookOf = (v: Version): Look => (v.params?.look as Look | undefined) ?? DEMO_LOOK;
