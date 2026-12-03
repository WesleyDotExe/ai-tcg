// The Lattice mark's geometry (art/logo/logo.html), pure: no DOM, no node
// modules, so the arena's browser bundle can draw it on a canvas and brand.ts
// can draw it as SVG from the same numbers.

/** The mark's viewBox and its diamond (art/logo/logo.html). */
export const MARK_VIEW = { w: 100, h: 140 } as const;
export const DIAMOND = { top: [50, 6], right: [92, 70], bottom: [50, 134], left: [8, 70] } as const;
export const HORIZON = 70;
/** The grid floor's seven rays (to these x at y = 140) and four rungs, as in the source. */
const RAY_TO_X = [-10, 15, 35, 50, 65, 85, 110];
const RUNG_Y = [76, 85, 98, 116];

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Half the diamond's width at height y (below the horizon). */
const halfWidthBelow = (y: number) => (DIAMOND.right[0] - 50) * (DIAMOND.bottom[1] - y) / (DIAMOND.bottom[1] - HORIZON);

/** The grid floor's segments, each already cut to the diamond (what the
 * source's clipPath does). Exported for the arena's canvas and the tests. */
export function markGrid(): { x1: number; y1: number; x2: number; y2: number }[] {
  const out: { x1: number; y1: number; x2: number; y2: number }[] = [];
  const depth = DIAMOND.bottom[1] - HORIZON, half = DIAMOND.right[0] - 50;
  for (const X of RAY_TO_X) {
    const dx = X - 50, dy = 140 - HORIZON;
    // Where 50 + dx*t meets the lower edge: |dx| t = half * (depth - dy t) / depth.
    const t = Math.min(1, half / (Math.abs(dx) + (half * dy) / depth));
    out.push({ x1: 50, y1: HORIZON, x2: r2(50 + dx * t), y2: r2(HORIZON + dy * t) });
  }
  for (const y of RUNG_Y) { const w = halfWidthBelow(y); out.push({ x1: r2(50 - w), y1: y, x2: r2(50 + w), y2: y }); }
  return out;
}

