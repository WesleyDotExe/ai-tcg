// The opening's grip and tear (render session 96): the grab zone the owner
// asked for (2026-11-28 point 9), the gesture (any direction, a slant, a
// crooked path), the tremble, the torn edge, the honest tell's light, and the
// page (no row buttons, no way back after a pick: points 6-7).
import { ODDS_CSS, ODDS_JS } from "../src/packOdds.js";
import { describe, expect, it } from "vitest";
import { cutLength, cutRun, cutShape, FOIL, inZone, isHit, liningWidths, OPEN, pieceLips, TEAR, TEAR_JS, TEAR_Y, tearLight, tearProgress, tearZone, tipFlecks, tornClips, tornEdge, tornFibres, trembleAmp, trembleAt } from "../src/packTear.js";
import { packPickPage } from "../src/packWrapperPage.js";
import { REDUCED_CEILING } from "../src/openingStoryboard.js";

const desk = { left: 500, top: 280, width: 290, height: 464 };
const phone = { left: 95, top: 300, width: 160, height: 256 };

describe("the grab zone", () => {
  it("is the pack's top quarter plus a margin above and to each side", () => {
    const z = tearZone(desk, false);
    expect(z.bottom - desk.top).toBeCloseTo(desk.height * 0.25, 5);
    expect(desk.top - z.top).toBeGreaterThanOrEqual(16);
    expect(desk.left - z.left).toBeCloseTo(desk.width * TEAR.margin, 5);
    expect(z.right - (desk.left + desk.width)).toBeCloseTo(desk.width * TEAR.margin, 5);
  });
  it("is never under 48 px tall on a touch screen, nor its margin under 16 px", () => {
    const tiny = { left: 10, top: 100, width: 60, height: 96 };
    const z = tearZone(tiny, true);
    expect(z.bottom - tiny.top).toBeGreaterThanOrEqual(48);
    expect(tiny.top - z.top).toBeGreaterThanOrEqual(16);
    expect(z.bottom - z.top).toBeGreaterThanOrEqual(48);
    expect(tearZone(phone, true).bottom - phone.top).toBeGreaterThanOrEqual(48);
  });
  it("takes the crimp, the band, the margins, and not the body", () => {
    const z = tearZone(desk, false);
    expect(inZone(z, desk.left + 5, desk.top + 3)).toBe(true); // the crimp
    expect(inZone(z, desk.left + desk.width / 2, desk.top + desk.height * 0.24)).toBe(true);
    expect(inZone(z, desk.left - 20, desk.top + 30)).toBe(true); // beside it
    expect(inZone(z, desk.left + 100, desk.top - 25)).toBe(true); // above it
    expect(inZone(z, desk.left + 100, desk.top + desk.height * 0.4)).toBe(false);
  });
});

describe("the gesture", () => {
  const w = desk.width, cx = desk.left + w / 2, third = w / 3;
  it("tears after about a third of the pack's width, either way", () => {
    expect(tearProgress(520, 300, 520 + third, 300, w, cx)).toEqual({ progress: 1, dir: 1 });
    expect(tearProgress(760, 300, 760 - third, 300, w, cx)).toEqual({ progress: 1, dir: -1 });
    expect(tearProgress(520, 300, 520 + third / 2, 300, w, cx).progress).toBeCloseTo(0.5, 3);
  });
  it("counts a slanted drag as much as a straight one (it needn't follow a line)", () => {
    const d = third / Math.SQRT2;
    expect(tearProgress(520, 300, 520 + d, 300 + d, w, cx).progress).toBeCloseTo(1, 3);
    expect(tearProgress(520, 300, 520 + d, 300 - d, w, cx).dir).toBe(1);
  });
  it("runs a drag with no sideways part from the side it started nearer", () => {
    expect(tearProgress(530, 300, 531, 300 + third, w, cx).dir).toBe(1);
    expect(tearProgress(770, 300, 769, 300 + third, w, cx).dir).toBe(-1);
  });
  it("leads the finger with the cut, and the cut is whole once torn", () => {
    expect(cutLength(0)).toBeGreaterThan(0);
    expect(cutLength(0.5)).toBeGreaterThan(0.3);
    expect(cutLength(0.5)).toBeLessThan(0.5);
    expect(cutLength(1)).toBeLessThan(1); // the page runs the rest in TEAR.finishMs
  });
});

describe("the grip", () => {
  it("trembles harder the longer it is held: 0.5 px to 3 px over 1.6 s at a 270 px pack, scaled to the pack", () => {
    expect(trembleAmp(0, 270)).toBeCloseTo(0.5, 3);
    expect(trembleAmp(800, 270)).toBeGreaterThan(1.5);
    expect(trembleAmp(1600, 270)).toBeCloseTo(3, 3);
    expect(trembleAmp(5000, 270)).toBeCloseTo(3, 3);
    expect(trembleAmp(1600, 135)).toBeCloseTo(1.5, 3);
    for (let t = 0; t < 2000; t += 7) { const o = trembleAt(t, 270); expect(Math.hypot(o.x, o.y)).toBeLessThanOrEqual(trembleAmp(t, 270) * 1.17 + 1e-9); }
  });
});

describe("the torn edge (owner 2026-11-29, point 6: torn foil, not a drawn line)", () => {
  const ys = (pts: { y: number }[]) => pts.map((p) => p.y);
  it("spans the pack, stays near the line under the crimp, and runs left to right", () => {
    for (const rip of [1, 96, 4242, 987654321]) {
      const e = tornEdge(rip);
      expect(e[0]!.x).toBe(0); expect(e[e.length - 1]!.x).toBe(100);
      for (const p of e) expect(Math.abs(p.y - TEAR_Y)).toBeLessThanOrEqual(FOIL.reach + 1e-9);
      for (let k = 1; k < e.length; k++) expect(e[k]!.x).toBeGreaterThan(e[k - 1]!.x);
    }
  });
  it("is ragged, not a regular zigzag: uneven spacing, teeth of every size, never the same twice", () => {
    for (const rip of [1, 96, 4242]) {
      const e = tornEdge(rip);
      const gaps = e.slice(1).map((p, k) => p.x - e[k]!.x), steps = e.slice(1).map((p, k) => Math.abs(p.y - e[k]!.y));
      const spread = (a: number[]) => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length) / m; };
      expect(spread(gaps)).toBeGreaterThan(0.35); // a regular zigzag's spacing spread is about 0.1
      expect(spread(steps)).toBeGreaterThan(0.45); // and its teeth are all one size
      expect(Math.max(...steps)).toBeGreaterThan(4 * Math.min(...steps.filter((v) => v > 0)));
      const turns = e.slice(1, -1).filter((p, k) => (p.y - e[k]!.y) * (e[k + 2]!.y - p.y) < 0).length;
      expect(turns).toBeGreaterThan(e.length * 0.4); // still jagged all along
      expect(e.length).toBeGreaterThan(30);
    }
    expect(tornEdge(96)).toEqual(tornEdge(96));
    expect(ys(tornEdge(96))).not.toEqual(ys(tornEdge(97)));
  });
  it("cuts the pack in two pieces along the same line, so the two sides match", () => {
    const { body, strip } = tornClips(tornEdge(4242));
    expect(body).toMatch(/^polygon\(/); expect(strip).toMatch(/^polygon\(/);
    const pts = (s: string) => s.slice(8, -1).split(", ");
    const mid = (s: string) => pts(s).filter((p) => !/-30%|130%/.test(p));
    expect(mid(body)).toEqual(mid(strip).reverse());
    expect(mid(body).length).toBe(tornEdge(4242).length);
  });
  it("has an uneven silver lining, thinner on the strip, and fibres hanging from both lips", () => {
    const e = tornEdge(5), w = liningWidths(e, 5), sw = liningWidths(e, 6, FOIL.stripLining);
    expect(w.length).toBe(e.length);
    for (const v of w) { expect(v).toBeGreaterThanOrEqual(FOIL.lining[0]); expect(v).toBeLessThanOrEqual(FOIL.lining[1]); }
    expect(Math.max(...w) - Math.min(...w)).toBeGreaterThan(0.2);
    expect(Math.max(...sw)).toBeLessThan(Math.min(...w) + 0.01);
    const f = tornFibres(e, 5);
    expect(f.length).toBeGreaterThanOrEqual(FOIL.fibres[0]); expect(f.length).toBeLessThanOrEqual(FOIL.fibres[1]);
    expect(f.some((x) => x.side === "body") && f.some((x) => x.side === "strip")).toBe(true);
    for (const x of f) { expect(x.side === "body" ? x.y2 > x.y : x.y2 < x.y).toBe(true); expect(Math.hypot(x.x2 - x.x, x.y2 - x.y)).toBeLessThan(1.8); }
  });
});

describe("the cut, drawn", () => {
  const e = tornEdge(4242), w = liningWidths(e, 4242), sw = liningWidths(e, 4243, FOIL.stripLining), f = tornFibres(e, 4242);
  const parse = (s: string) => s.split(" ").map((p) => { const [x, y] = p.split(",").map(Number); return { x: x!, y: y! }; });
  it("runs from the side it starts, ends at the head, and the split runs a little ahead of it (and of the finger)", () => {
    const r = cutRun(e, 0.4, 1), l = cutRun(e, 0.4, -1);
    expect(r[0]!.x).toBe(0); expect(r[r.length - 1]!.x).toBeCloseTo(40, 5);
    expect(l[0]!.x).toBe(100); expect(l[l.length - 1]!.x).toBeCloseTo(60, 5);
    const s = cutShape(e, w, sw, f, 0.4, 1, 0, false);
    const tip = parse(s.tip);
    expect(tip[tip.length - 1]!.x).toBeCloseTo(40 + FOIL.tipLead, 5);
  });
  it("opens a gap behind the head (none at the head), and wider once the strip lifts", () => {
    const s = cutShape(e, w, sw, f, 0.6, 1, 0, false), g = parse(s.gap), n = g.length / 2;
    const at = (k: number) => g[k]!.y - g[g.length - 1 - k]!.y; // body side minus strip side, at the same point
    expect(at(n - 1)).toBeCloseTo(0, 5); // at the head
    expect(at(0)).toBeCloseTo(FOIL.gap, 1); // far behind it
    const lifted = parse(cutShape(e, w, sw, f, 1, 1, 1, false).gap);
    expect(lifted[0]!.y - lifted[lifted.length - 1]!.y).toBeCloseTo(FOIL.gap + FOIL.gapOpen, 1);
  });
  it("curls the lip behind the head; under reduced motion the curl is drawn at rest, the same all along", () => {
    const thick = (s: string) => { const p = parse(s), n = p.length / 2; return [p[p.length - 1]!.y - p[0]!.y, p[n]!.y - p[n - 1]!.y]; };
    const [behind = 0, head = 0] = thick(cutShape(e, w, sw, f, 0.6, 1, 0, false).lip);
    expect(behind / w[0]!).toBeCloseTo(1 + FOIL.curl, 2); expect(head).toBeLessThan(behind);
    const still = cutShape(e, w, sw, f, 0.6, 1, 0, true);
    const p = parse(still.lip), n = p.length / 2;
    for (let k = 0; k < n; k++) { const i = Math.max(0, e.findIndex((q) => q.x >= p[k]!.x - 1e-6)); expect(p[p.length - 1 - k]!.y - p[k]!.y).toBeCloseTo(w[i]! * (1 + FOIL.curl), 2); }
    expect(still.shadow.length).toBeGreaterThan(0);
  });
  it("shows only the fibres the cut has passed, and flecks just ahead of the head that hold still when the cut does", () => {
    const s = cutShape(e, w, sw, f, 0.5, 1, 0, false);
    for (const x of s.fibres) expect(x.x).toBeLessThanOrEqual(50);
    expect(s.fibres.length).toBeLessThan(f.length + 1);
    const fl = tipFlecks(s.head!, 1, 0.5, 4242);
    expect(fl).toEqual(tipFlecks(s.head!, 1, 0.5, 4242));
    for (const c of fl) { expect(c.x).toBeGreaterThan(s.head!.x); expect(c.x - s.head!.x).toBeLessThan(3.2); }
    expect(tipFlecks(s.head!, -1, 0.5, 4242).every((c) => c.x < s.head!.x)).toBe(true);
  });
  it("gives each piece its own lip once they part, right on the shared edge", () => {
    const L = pieceLips(e, w, sw), b = parse(L.body), st = parse(L.strip);
    expect(b.slice(0, e.length)).toEqual(e.map((p) => ({ x: p.x, y: p.y })));
    expect(st.slice(e.length).reverse()).toEqual(e.map((p) => ({ x: p.x, y: p.y })));
  });
});

describe("the light", () => {
  it("glows the seam only for a hit (Full Art or better), in the tell's colour", () => {
    expect(isHit("plain")).toBe(false); expect(isHit("foil")).toBe(false);
    expect(isHit("fullArt")).toBe(true); expect(isHit("gold")).toBe(true); expect(isHit("zeroDay")).toBe(true);
    expect(tearLight("plain", false).seam).toBe(0);
    expect(tearLight("foil", false).seam).toBe(0);
    expect(tearLight("gold", false).seam).toBeGreaterThan(0.5);
    expect(tearLight("gold", false).colour).toBe("#ffcf6a");
  });
  it("never uses saturated red, even for a Zero-Day", () => {
    for (const b of ["plain", "foil", "fullArt", "gold", "prototype", "zeroDay"] as const) {
      const c = tearLight(b, false).colour!, r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), bl = parseInt(c.slice(5, 7), 16);
      expect(r / (r + g + bl)).toBeLessThan(0.6);
    }
  });
  it("keeps a plain pack's open lower than a hit's, and Reduce flashing lowers every light", () => {
    expect(tearLight("plain", false).swell).toBeLessThan(tearLight("gold", false).swell / 2);
    for (const b of ["plain", "gold", "zeroDay"] as const) {
      const f = tearLight(b, false), r = tearLight(b, true);
      expect(r.seam).toBeLessThanOrEqual(f.seam); expect(r.leak).toBeLessThanOrEqual(f.leak); expect(r.swell).toBeLessThan(f.swell);
      // the swell is a glow over the dark room (luminance 0.03): at this alpha its lift stays under the reduced-flash ceiling
      expect(r.swell * 0.6).toBeLessThan(REDUCED_CEILING);
    }
  });
});

describe("the page", () => {
  const h = packPickPage();
  it("has no arrows, no 'Pick this pack' and no 'Back to the row' (owner 2026-11-28, points 6-7)", () => {
    expect(h).not.toMatch(/id="(prev|next|choose|again)"/);
    expect(h).not.toMatch(/Pick this pack|Back to the row/);
  });
  it("runs the same functions as here, and the open's numbers", () => {
    const f = new Function(`${TEAR_JS}; return { tearZone, tearProgress, cutLength, trembleAt, tornEdge, tornClips, liningWidths, tornFibres, cutShape, pieceLips, tipFlecks, OPEN };`)() as {
      tearZone: typeof tearZone; tearProgress: typeof tearProgress; cutLength: typeof cutLength; trembleAt: typeof trembleAt; tornEdge: typeof tornEdge; tornClips: typeof tornClips;
      liningWidths: typeof liningWidths; tornFibres: typeof tornFibres; cutShape: typeof cutShape; pieceLips: typeof pieceLips; tipFlecks: typeof tipFlecks; OPEN: typeof OPEN };
    expect(f.tearZone(phone, true)).toEqual(tearZone(phone, true));
    expect(f.tearProgress(1, 2, 80, 40, 160, 90)).toEqual(tearProgress(1, 2, 80, 40, 160, 90));
    expect(f.cutLength(0.37)).toBe(cutLength(0.37));
    expect(f.trembleAt(333, 200)).toEqual(trembleAt(333, 200));
    const e = tornEdge(31337), w = liningWidths(e, 31337), sw = liningWidths(e, 31338, FOIL.stripLining), fb = tornFibres(e, 31337);
    expect(f.tornEdge(31337)).toEqual(e); expect(f.tornClips(e)).toEqual(tornClips(e));
    expect(f.liningWidths(e, 31337)).toEqual(w); expect(f.tornFibres(e, 31337)).toEqual(fb);
    expect(f.cutShape(e, w, sw, fb, 0.43, -1, 0.2, false)).toEqual(cutShape(e, w, sw, fb, 0.43, -1, 0.2, false));
    expect(f.pieceLips(e, w, sw)).toEqual(pieceLips(e, w, sw));
    expect(f.tipFlecks({ x: 40, y: 12 }, 1, 0.4, 7)).toEqual(tipFlecks({ x: 40, y: 12 }, 1, 0.4, 7));
    expect(f.OPEN).toEqual(OPEN);
  });
  it("draws the cut with no flat colour of its own: the lips are the foil's gradient, the leak only shows through the gap", () => {
    expect(h).not.toMatch(/id="cutedge"|stroke="rgba\(235,240,255/);
    expect(h).toMatch(/id="cutlip" fill="url\(#lining\)"/);
    expect(h).toMatch(/clip-path="url\(#gapclip\)"><polyline id="cutleak"/);
    const stops = /<linearGradient id=\\?"lining\\?"[^]*?<\/linearGradient>/.exec(h)![0].match(/<stop /g)!;
    expect(stops.length).toBeGreaterThanOrEqual(6);
    expect(h).toMatch(/var\(--fc\)/);
  });
  it("carries the tell's light per finish, and still no seed, card or odds line", () => {
    const lights = JSON.parse(/<script type="application\/json" id="tear-lights">(.*?)<\/script>/.exec(h)![1]!);
    expect(lights.gold.full).toEqual(tearLight("gold", false));
    expect(lights.zeroDay.reduced).toEqual(tearLight("zeroDay", true));
    // Render 114 (owner 2026-12-01 point 5): the one odds line is the average table, outside the row (packOdds.ts).
    expect(h.replace(/<div class="oddsline">[\s\S]*?<\/table>[\s\S]*?<\/div><\/div><\/div>/, "").replace(ODDS_JS, "").replace(ODDS_CSS, "")).not.toMatch(/seed|same odds|\bodds\b/i);
    expect((h.match(/data-odds>/g) ?? []).length).toBe(1);
  });
});
