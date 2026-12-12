/**
 * Procedural, original garment illustrations used for:
 *  - DEMO_MODE AI results (render / variants / brush edit / fabric) when no real model runs,
 *  - seed works in Katalog,
 *  - silhouette templates (F9).
 * Pure string SVG so it works in Node (sharp rasterises it) and in the browser (Konva image).
 */

export type GarmentType = "dress" | "blouse" | "pants" | "skirt" | "jacket" | "chopon";
export type Sleeve = "none" | "short" | "long";
export type Pattern = "solid" | "linen" | "silk" | "denim" | "satin" | "adras" | "knit" | "dots" | "stripes";
export type ArtMode = "render" | "sketch" | "template";

export interface Look {
  garment: GarmentType;
  colors: string[]; // first = main fabric, second = trim/accent, third = pattern accent
  sleeve?: Sleeve;
  pattern?: Pattern;
  pockets?: boolean;
  belt?: boolean;
}

export const GARMENTS: GarmentType[] = ["dress", "blouse", "pants", "skirt", "jacket", "chopon"];

export const DEFAULT_SLEEVE: Record<GarmentType, Sleeve> = {
  dress: "short",
  blouse: "short",
  pants: "none",
  skirt: "none",
  jacket: "long",
  chopon: "long",
};

interface Shape {
  body: string;
  sleeves: string[];
  folds: string[];
  seams: string[];
  pockets: string[];
  trim: string[]; // hem / cuff / collar bands drawn in accent colour
}

const W = 1024;

function dressShape(sleeve: Sleeve): Shape {
  const body =
    "M452 196 Q512 236 572 196 L640 214 Q652 260 628 318 Q612 380 604 470 Q660 640 728 858 Q512 892 296 858 Q364 640 420 470 Q412 380 396 318 Q372 260 384 214 Z";
  const sleeves =
    sleeve === "short"
      ? ["M640 214 L728 262 L702 340 L628 318 Q652 260 640 214 Z", "M384 214 L296 262 L322 340 L396 318 Q372 260 384 214 Z"]
      : sleeve === "long"
        ? [
            "M640 214 L716 256 Q748 420 760 586 L712 598 Q690 460 628 318 Q652 260 640 214 Z",
            "M384 214 L308 256 Q276 420 264 586 L312 598 Q334 460 396 318 Q372 260 384 214 Z",
          ]
        : [];
  return {
    body,
    sleeves,
    folds: ["M470 500 Q450 680 400 850", "M512 500 L512 870", "M556 500 Q578 680 630 850", "M440 520 Q400 700 340 852", "M588 520 Q628 700 690 852"],
    seams: ["M420 470 Q512 490 604 470"],
    pockets: ["M440 560 q24 30 60 22", "M584 560 q-24 30 -60 22"],
    trim:
      sleeve === "long"
        ? ["M296 856 Q512 892 728 856 L732 872 Q512 910 292 872 Z", "M264 574 L314 586 L312 600 L262 590 Z", "M760 574 L710 586 L712 600 L762 590 Z"]
        : ["M296 856 Q512 892 728 856 L732 872 Q512 910 292 872 Z"],
  };
}

function blouseShape(sleeve: Sleeve): Shape {
  const body = "M450 220 Q512 262 574 220 L650 240 Q660 300 640 360 L652 640 Q512 668 372 640 L384 360 Q364 300 374 240 Z";
  const sleeves =
    sleeve === "long"
      ? ["M650 240 L730 290 Q770 450 782 600 L732 612 Q708 470 640 360 Q660 300 650 240 Z", "M374 240 L294 290 Q254 450 242 600 L292 612 Q316 470 384 360 Q364 300 374 240 Z"]
      : sleeve === "short"
        ? ["M650 240 L742 292 L712 372 L640 360 Q660 300 650 240 Z", "M374 240 L282 292 L312 372 L384 360 Q364 300 374 240 Z"]
        : [];
  return {
    body,
    sleeves,
    folds: ["M470 400 Q462 520 452 640", "M556 400 Q562 520 572 640"],
    seams: ["M512 250 L512 650"],
    pockets: ["M560 300 h56 v52 h-56 Z"],
    trim: ["M450 220 Q512 262 574 220 L566 236 Q512 276 458 236 Z"],
  };
}

function pantsShape(): Shape {
  return {
    body: "M392 200 L632 200 L664 860 L560 866 L516 380 L508 380 L464 866 L360 860 Z",
    sleeves: [],
    folds: ["M440 300 Q424 580 414 850", "M584 300 Q600 580 610 850"],
    seams: ["M392 236 L632 236", "M512 236 L512 380"],
    pockets: ["M404 246 Q432 300 460 250", "M620 246 Q592 300 564 250"],
    trim: ["M392 200 L632 200 L634 236 L390 236 Z"],
  };
}

function skirtShape(): Shape {
  return {
    body: "M420 300 L604 300 Q660 520 742 820 Q512 862 282 820 Q364 520 420 300 Z",
    sleeves: [],
    folds: ["M470 340 Q440 600 380 830", "M512 340 L512 850", "M554 340 Q584 600 644 830"],
    seams: [],
    pockets: ["M436 400 q20 26 50 18"],
    trim: ["M420 300 L604 300 L608 334 L416 334 Z"],
  };
}

function jacketShape(sleeve: Sleeve): Shape {
  const body = "M446 200 L512 300 L578 200 L664 232 Q676 300 652 380 L664 700 Q512 724 360 700 L372 380 Q348 300 360 232 Z";
  const sleeves =
    sleeve === "none"
      ? []
      : sleeve === "short"
        ? ["M664 232 L756 290 L722 380 L652 380 Q676 300 664 232 Z", "M360 232 L268 290 L302 380 L372 380 Q348 300 360 232 Z"]
        : ["M664 232 L742 280 Q788 470 796 676 L740 684 Q724 520 652 380 Q676 300 664 232 Z", "M360 232 L282 280 Q236 470 228 676 L284 684 Q300 520 372 380 Q348 300 360 232 Z"];
  return {
    body,
    sleeves,
    folds: ["M450 420 Q444 560 440 700", "M574 420 Q580 560 584 700"],
    seams: ["M512 300 L512 716"],
    pockets: ["M400 560 h80 v10 h-80 Z", "M544 560 h80 v10 h-80 Z"],
    trim: ["M446 200 L512 300 L578 200 L566 196 L512 278 L458 196 Z"],
  };
}

function choponShape(sleeve: Sleeve): Shape {
  const body = "M450 180 L512 330 L574 180 L668 214 Q690 300 664 380 Q690 640 712 880 Q512 904 312 880 Q334 640 360 380 Q334 300 356 214 Z";
  const sleeves =
    sleeve === "none"
      ? []
      : ["M668 214 L770 280 Q822 460 846 640 L770 660 Q740 500 664 380 Q690 300 668 214 Z", "M356 214 L254 280 Q202 460 178 640 L254 660 Q284 500 360 380 Q334 300 356 214 Z"];
  return {
    body,
    sleeves,
    folds: ["M440 420 Q420 650 400 870", "M584 420 Q604 650 624 870"],
    seams: ["M512 330 L512 890"],
    pockets: [],
    trim: [
      "M450 180 L512 330 L574 180 L590 186 L512 362 L434 186 Z",
      "M498 340 L526 340 L526 892 L498 892 Z",
      "M312 878 Q512 902 712 878 L714 896 Q512 920 310 896 Z",
    ],
  };
}

function shapeFor(look: Look): Shape {
  const sleeve = look.sleeve ?? DEFAULT_SLEEVE[look.garment];
  switch (look.garment) {
    case "dress":
      return dressShape(sleeve);
    case "blouse":
      return blouseShape(sleeve);
    case "pants":
      return pantsShape();
    case "skirt":
      return skirtShape();
    case "jacket":
      return jacketShape(sleeve);
    case "chopon":
      return choponShape(sleeve);
  }
}

export function shade(hex: string, amt: number): string {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  const r = ch((num >> 16) & 255);
  const g = ch((num >> 8) & 255);
  const b = ch(num & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function patternDefs(id: string, pattern: Pattern, main: string, c2: string, c3: string): string {
  switch (pattern) {
    case "linen":
      return `<pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${main}"/><path d="M0 3h6M3 0v6" stroke="${shade(main, -0.08)}" stroke-width="0.8" opacity="0.5"/></pattern>`;
    case "denim":
      return `<pattern id="${id}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="8" height="8" fill="${main}"/><path d="M0 2h8M0 6h8" stroke="${shade(main, 0.25)}" stroke-width="1" opacity="0.45"/></pattern>`;
    case "knit":
      return `<pattern id="${id}" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="${main}"/><path d="M0 2 l7 6 l7 -6" fill="none" stroke="${shade(main, -0.12)}" stroke-width="1.6" opacity="0.6"/></pattern>`;
    case "dots":
      return `<pattern id="${id}" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="${main}"/><circle cx="9" cy="9" r="4" fill="${c2}"/><circle cx="27" cy="27" r="4" fill="${c2}"/></pattern>`;
    case "stripes":
      return `<pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="${main}"/><rect width="12" height="40" fill="${c2}" opacity="0.9"/></pattern>`;
    case "adras":
      // ikat-like vertical bands with feathered (zigzag) edges
      return `<pattern id="${id}" width="96" height="48" patternUnits="userSpaceOnUse"><rect width="96" height="48" fill="${main}"/><path d="M14 0 l10 12 l-10 12 l10 12 l-10 12 h24 l-10 -12 l10 -12 l-10 -12 l10 -12 Z" fill="${c2}"/><path d="M62 0 l8 12 l-8 12 l8 12 l-8 12 h14 l-8 -12 l8 -12 l-8 -12 l8 -12 Z" fill="${c3}"/></pattern>`;
    default:
      return `<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${main}"/></pattern>`;
  }
}

export function garmentSvg(look: Look, mode: ArtMode = "render", size = W): string {
  const shape = shapeFor(look);
  const main = look.colors[0] ?? "#E8D8CC";
  const c2 = look.colors[1] ?? shade(main, -0.25);
  const c3 = look.colors[2] ?? shade(main, 0.35);
  const pattern = look.pattern ?? "solid";
  const parts = [shape.body, ...shape.sleeves];
  const head = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${W} ${W}">`;

  if (mode === "template") {
    return `${head}${parts
      .map((d) => `<path d="${d}" fill="none" stroke="#C7C7CC" stroke-width="5" stroke-linejoin="round" stroke-dasharray="14 10"/>`)
      .join("")}</svg>`;
  }

  if (mode === "sketch") {
    const pencil = "#2C2C2E";
    const strokes = parts
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${pencil}" stroke-width="4" stroke-linejoin="round"/>` +
          `<path d="${d}" fill="none" stroke="${pencil}" stroke-width="1.6" opacity="0.35" transform="translate(3 -2)"/>`,
      )
      .join("");
    const details = [...shape.folds, ...shape.seams, ...(look.pockets ? shape.pockets : [])]
      .map((d) => `<path d="${d}" fill="none" stroke="${pencil}" stroke-width="2.2" opacity="0.55" stroke-linecap="round"/>`)
      .join("");
    const trim = shape.trim.map((d) => `<path d="${d}" fill="none" stroke="${pencil}" stroke-width="2" opacity="0.6"/>`).join("");
    return `${head}<rect width="${W}" height="${W}" fill="#FFFFFF"/>${strokes}${details}${trim}</svg>`;
  }

  const sheen = pattern === "silk" || pattern === "satin";
  const defs = `<defs>
    ${patternDefs("fab", pattern, main, c2, c3)}
    <linearGradient id="vol" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.28"/>
      <stop offset="0.22" stop-color="#000" stop-opacity="0.04"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="${sheen ? 0.32 : 0.1}"/>
      <stop offset="0.78" stop-color="#000" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.3"/>
    </linearGradient>
    <linearGradient id="top" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.12"/>
    </linearGradient>
    <radialGradient id="floor" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#000" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-opacity="0.16"/></filter>
    <filter id="blur"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>`;
  const fill = parts.map((d) => `<path d="${d}" fill="url(#fab)"/>`).join("");
  const volume = parts.map((d) => `<path d="${d}" fill="url(#vol)"/><path d="${d}" fill="url(#top)"/>`).join("");
  const folds = shape.folds
    .map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-opacity="0.13" stroke-width="10" stroke-linecap="round" filter="url(#blur)"/>`)
    .join("");
  const highlights = shape.folds
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${sheen ? 0.28 : 0.12}" stroke-width="4" stroke-linecap="round" transform="translate(9 0)" filter="url(#blur)"/>`,
    )
    .join("");
  const seams = shape.seams
    .map((d) => `<path d="${d}" fill="none" stroke="${shade(main, -0.35)}" stroke-opacity="0.5" stroke-width="2" stroke-dasharray="6 6"/>`)
    .join("");
  const pockets = look.pockets
    ? shape.pockets.map((d) => `<path d="${d}" fill="${shade(main, -0.06)}" stroke="${shade(main, -0.4)}" stroke-opacity="0.55" stroke-width="2.5"/>`).join("")
    : "";
  const trim =
    look.colors.length > 1 || look.garment === "chopon"
      ? shape.trim.map((d) => `<path d="${d}" fill="${c2}"/><path d="${d}" fill="url(#vol)"/>`).join("")
      : "";
  const belt =
    look.belt && (look.garment === "dress" || look.garment === "chopon")
      ? `<rect x="418" y="462" width="188" height="20" rx="4" fill="${c2}"/><rect x="418" y="462" width="188" height="20" rx="4" fill="url(#vol)"/>`
      : "";
  const outline = parts.map((d) => `<path d="${d}" fill="none" stroke="${shade(main, -0.45)}" stroke-opacity="0.35" stroke-width="2"/>`).join("");
  return `${head}${defs}<rect width="${W}" height="${W}" fill="#F2F2F2"/>
    <ellipse cx="512" cy="900" rx="300" ry="34" fill="url(#floor)"/>
    <g filter="url(#soft)">${fill}</g>${volume}${folds}${highlights}${seams}${pockets}${trim}${belt}${outline}</svg>`;
}

/** Garment names for UI and tags. */
export const GARMENT_LABELS: Record<GarmentType, { uz: string; en: string }> = {
  dress: { uz: "Ko'ylak", en: "dress" },
  blouse: { uz: "Bluzka", en: "blouse" },
  pants: { uz: "Shim", en: "pants" },
  skirt: { uz: "Yubka", en: "skirt" },
  jacket: { uz: "Kurtka", en: "jacket" },
  chopon: { uz: "Chopon", en: "chapan robe" },
};
