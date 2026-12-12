import { DEFAULT_SLEEVE, type Look } from "@/lib/demo-art/garment";

/** Pure blend used by DEMO_MODE: silhouette from A, colour/fabric from B; odd variants swap the roles. */
export function blendLooks(a: Look, b: Look, variant = 0): Look {
  const [base, donor] = variant % 2 === 0 ? [a, b] : [b, a];
  return {
    garment: base.garment,
    sleeve: base.sleeve ?? DEFAULT_SLEEVE[base.garment],
    colors: [donor.colors[0], ...(base.colors[1] ? [base.colors[1]] : donor.colors.slice(1, 2))],
    pattern: donor.pattern,
    pockets: !!(base.pockets || donor.pockets),
    belt: !!(base.belt || donor.belt),
  };
}
