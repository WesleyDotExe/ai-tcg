// The Season 1 pack-wrapper designs and the pick row (render session 95):
// the layout's rules, the set-name placeholder, the light's limits (held to
// the flash check's own measure), and the row's motion.
import { ODDS_CSS, ODDS_JS } from "../src/packOdds.js";
import { describe, expect, it } from "vitest";
import { analyse, blocksOf, FlashTracker } from "../src/flashScan.js";
import {
  CODE_RE, COVERS, coverOf, CURSOR_BLINK_MS, FADE, inSafe, LAYOUT, LIGHT, LIGHT_JS, lightAt, overlaps, PACK, packCss, packHtml, PLACEHOLDER_NAME,
  regionOf, S1_FIRST, SAFE, setLettering, setTitle, TEXT_REGIONS, type LightInput,
} from "../src/packWrapper.js";
import { dragSlots, ease, PICK_JS, restingSlot, ROW_COUNT, slotPose } from "../src/packPick.js";
import { packPickPage, packWrappersPage } from "../src/packWrapperPage.js";

describe("the S1-01 pack (full art, Crest's print; owner 2026-12-03 and 2026-12-04)", () => {
  it("lays out the art, the logo, the season line, the set's lettering and the emblem once each", () => {
    expect(LAYOUT.map((r) => r.id).sort()).toEqual(["art", "emblem", "season", "title", "wordmark"]);
  });
  it("runs the art edge to edge and keeps all print (text and emblem) inside the safe area, clear of the crimps", () => {
    expect(regionOf("art")).toMatchObject({ x: 0, y: 0, w: PACK.w, h: PACK.h });
    for (const r of LAYOUT) if (r.id !== "art") expect(inSafe(r), r.id).toBe(true);
  });
  it("never lets two pieces of print overlap; logo, season line and lettering in that order, top to bottom, on the fade over the top third", () => {
    const print = LAYOUT.filter((r) => r.id !== "art");
    for (let i = 0; i < print.length; i++) for (let j = i + 1; j < print.length; j++) expect(overlaps(print[i]!, print[j]!), `${print[i]!.id} / ${print[j]!.id}`).toBe(false);
    const [w, s, t] = (["wordmark", "season", "title"] as const).map(regionOf);
    expect(w!.y + w!.h).toBeLessThanOrEqual(s!.y); expect(s!.y + s!.h).toBeLessThanOrEqual(t!.y);
    for (const r of TEXT_REGIONS.map(regionOf)) expect(r.y + r.h, r.id).toBeLessThanOrEqual(PACK.h * FADE);
    for (const r of TEXT_REGIONS.map(regionOf)) expect(r.x + r.w / 2, `${r.id} centred`).toBeCloseTo(PACK.w / 2, 5);
    const e = regionOf("emblem");
    expect(e.x + e.w).toBeGreaterThan(PACK.w * 0.85); expect(e.y + e.h).toBeGreaterThan(PACK.h * 0.85); // low right
  });
  it("makes the set's name the largest print, the season line the smallest", () => {
    const size = (id: "title" | "wordmark" | "season") => regionOf(id).size!;
    expect(size("title")).toBeGreaterThan(size("wordmark"));
    expect(size("season")).toBeLessThan(size("wordmark"));
  });
  it("names the set Hello, World in text and letters it `hello, world` on the pack; Season 1 and the code S1-01 small", () => {
    expect(S1_FIRST.name).toBe("Hello, World");
    expect(setTitle(S1_FIRST)).toBe("Hello, World");
    expect(setLettering(S1_FIRST)).toBe("hello, world");
    expect(S1_FIRST.code).toMatch(CODE_RE);
    // a set not yet named still says "Set name", never a made-up name, and prints no lettering of its own
    const unnamed = { ...S1_FIRST, name: null };
    expect(setTitle(unnamed)).toBe(PLACEHOLDER_NAME); expect(setLettering(unnamed)).toBe(PLACEHOLDER_NAME);
    expect(setTitle({ ...S1_FIRST, name: "  " })).toBe(PLACEHOLDER_NAME);
    expect(setLettering({ ...S1_FIRST, lettering: null })).toBe("Hello, World");
    for (const c of COVERS) {
      const h = packHtml({ cover: c, px: 250 });
      expect(h).toContain('<span class="ti">hello, world<b class="cur" aria-hidden="true"></b></span>');
      expect(h).toContain("Season 1"); expect(h).toContain("S1-01"); expect(h).toContain(">AFTERWEB<"); expect(h).toContain('class="aw-mark"');
      expect(h).toContain(`data-cover="${c}"`);
      expect(h).toContain(`aria-label="Hello, World, Season 1, S1-01: a sealed pack, the ${c} cover`);
      expect(h).not.toMatch(/mascot|PLACEHOLDER ART/i); // no mascots on this set's packs (owner 2026-12-03)
    }
    expect(packHtml({ cover: "Null", px: 250, set: unnamed })).toContain('class="ti placeholder">Set name<');
  });
  it("drops the season line on a small pack (Store sizes), keeping the logo, lettering, emblem and art", () => {
    const h = packHtml({ cover: "Aegis", px: 62 });
    expect(h).not.toContain('data-region="season"');
    for (const r of ["wordmark", "title", "emblem", "art"]) expect(h).toContain(`data-region="${r}"`);
  });
  it("embeds each cover and emblem once in the CSS (web-sized copies of the owner's art), never once per pack", () => {
    const css = packCss();
    for (const c of COVERS) {
      expect(css).toContain(`.pw[data-cover="${c}"] .art { background-image: url(data:image/webp;base64,`);
      expect(css).toContain(`.pw[data-cover="${c}"] .emb { background-image: url(data:image/webp;base64,`);
    }
    expect((css.match(/data:image\/webp/g) ?? []).length).toBe(8);
    expect(css).toContain('font-family: "VT323"');
    expect(packHtml({ cover: "Swarm", px: 250 })).not.toContain("data:image");
    expect(css.length).toBeLessThan(450_000); // four covers and emblems, the font: about a third of a megabyte
  });
  it("blinks the cursor in steps at a terminal's rate, only on a live pack and never with reduced motion", () => {
    const css = packCss();
    expect(CURSOR_BLINK_MS).toBeGreaterThanOrEqual(1000); // under one change every half second: far from a flash rate
    expect(css).toMatch(/animation: pw-blink \d+ms steps\(1, end\) infinite/);
    expect(css).toContain(".pw:not([data-live]) .cur");
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[^\n]*\.pw \.cur \{ animation: none; \}/);
  });
  it("reads the cover from a query, Cortex when absent or unknown", () => {
    expect(coverOf("aegis")).toBe("Aegis"); expect(coverOf("NULL")).toBe("Null"); expect(coverOf(null)).toBe("Cortex"); expect(coverOf("crest")).toBe("Cortex");
  });
});

describe("the light", () => {
  it("stays within its turn, and the highlight stays on the face, for any input", () => {
    const inputs: LightInput[] = [{ mode: "still" }];
    for (let k = -4; k <= 4; k++) inputs.push({ mode: "pointer", px: k * 0.5, py: -k * 0.4 }, { mode: "tilt", beta: 40 + k * 20, gamma: k * 15 }, { mode: "sweep", t: k * 1100 });
    for (const i of inputs) {
      const p = lightAt(i);
      expect(Math.abs(p.turnY)).toBeLessThanOrEqual(LIGHT.maxTurnY); expect(Math.abs(p.turnX)).toBeLessThanOrEqual(LIGHT.maxTurnX);
      for (const v of [p.lx, p.ly, p.holo]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
    }
  });
  it("sweeps slowly (once across and back in no less than 4 s; FLASH.md: a slow sheen)", () => {
    expect(LIGHT.sweepMs).toBeGreaterThanOrEqual(4000);
    expect(lightAt({ mode: "sweep", t: 0 }).lx).toBeCloseTo(lightAt({ mode: "sweep", t: LIGHT.sweepMs }).lx, 5);
  });
  it("runs the same function in the page as here", () => {
    const f = new Function(`${LIGHT_JS}; return lightAt;`)() as typeof lightAt;
    for (const i of [{ mode: "still" }, { mode: "pointer", px: 0.3, py: -0.8 }, { mode: "tilt", beta: 10, gamma: -30 }, { mode: "sweep", t: 2345 }] as LightInput[]) expect(f(i)).toEqual(lightAt(i));
  });
  it("never makes a flash the check counts: the highlight crossing the dark foil, at the fastest a pointer moves it (render 96: brighter, owner call 3; at most one counted flash a second, none here)", () => {
    // The highlight drawn as the page draws it: alpha `specAlpha` at its
    // centre over the foil's darkest-to-lightest (sRGB 12-70), crossing a
    // 1024 x 768 screen's pack (300 x 480) once every 200 ms.
    const W = 512, H = 384, fps = 30, t = new FlashTracker();
    for (let f = 0; f < 90; f++) {
      const data = new Uint8Array(W * H * 4);
      const cx = 0.5 + 0.42 * Math.sin((2 * Math.PI * f) / (fps * 0.4));
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const base = 12 + (58 * x) / W;
        const dx = (x / W - cx) / 0.38, dy = (y / H - 0.42) / 0.26, d = Math.sqrt(dx * dx + dy * dy);
        const a = d < 0.45 ? LIGHT.specAlpha - (LIGHT.specAlpha * 2 / 3) * (d / 0.45) : d < 0.75 ? (LIGHT.specAlpha / 3) * (1 - (d - 0.45) / 0.3) : 0;
        const v = Math.round(base + a * (255 - base)), i = (y * W + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = v; data[i + 3] = 255;
      }
      t.push(blocksOf({ w: W, h: H, data }));
    }
    const r = analyse(t, fps, W, H);
    expect(r.pass).toBe(true);
    expect(r.bigFlashes.length).toBe(0);
    expect(r.worst.changes).toBeLessThanOrEqual(2);
  });
});

describe("the pick row", () => {
  it("puts the centre pack large and facing the owner, its neighbours angled back and dimmer, and more behind", () => {
    const c = slotPose(0), n = slotPose(1), m = slotPose(-1), f = slotPose(2);
    expect(c).toMatchObject({ x: 0, rotY: 0, scale: 1, light: 1, opacity: 1 });
    expect(n.x).toBeGreaterThan(0); expect(m.x).toBeLessThan(0);
    expect(n.rotY).toBeLessThan(0); expect(m.rotY).toBeGreaterThan(0); // facing inward
    expect(n.scale).toBeLessThan(c.scale); expect(n.light).toBeLessThan(c.light); expect(n.z).toBeLessThan(c.z);
    expect(f.scale).toBeLessThan(n.scale); expect(f.light).toBeLessThan(n.light); expect(f.x).toBeGreaterThan(n.x); expect(f.opacity).toBe(1);
    expect(slotPose(3.5).opacity).toBe(0);
  });
  it("moves every pack smoothly as the row moves (no jump between fractional places)", () => {
    for (let r = -3; r < 3; r += 0.01) {
      const a = slotPose(r), b = slotPose(r + 0.01);
      expect(Math.abs(a.x - b.x)).toBeLessThan(0.02); expect(Math.abs(a.rotY - b.rotY)).toBeLessThan(0.6); expect(Math.abs(a.scale - b.scale)).toBeLessThan(0.01);
    }
  });
  it("carries a fling on a little, at most three packs, and snaps to a pack inside the row", () => {
    expect(restingSlot(3.2, 0)).toBe(3);
    expect(restingSlot(3.2, 0.003)).toBe(4);
    expect(restingSlot(3, 1)).toBe(6);
    expect(restingSlot(3, -1)).toBe(0);
    expect(restingSlot(0.2, -0.01)).toBe(0);
    expect(restingSlot(5.9, 0.05)).toBe(ROW_COUNT - 1);
    expect(dragSlots(-200, 270)).toBeCloseTo(1, 0);
  });
  it("eases to the pack without overshooting it and settles in under 0.8 s", () => {
    let s = { pos: 1.6, vel: 0.004 }, max = 0, settled = -1;
    for (let t = 0; t < 1500; t += 16) { s = ease(s.pos, s.vel, 2, 16); max = Math.max(max, s.pos); if (settled < 0 && Math.abs(s.pos - 2) < 0.01) settled = t; }
    expect(max).toBeLessThanOrEqual(2.02);
    expect(settled).toBeGreaterThan(0); expect(settled).toBeLessThan(800);
    expect(s.pos).toBe(2);
  });
  it("runs the same functions in the page as here", () => {
    const f = new Function(`${PICK_JS}; return { slotPose, restingSlot, ease };`)() as { slotPose: typeof slotPose; restingSlot: typeof restingSlot; ease: typeof ease };
    expect(f.slotPose(1.3)).toEqual(slotPose(1.3)); expect(f.restingSlot(2.4, 0.01)).toBe(restingSlot(2.4, 0.01)); expect(f.ease(1, 0, 2, 100)).toEqual(ease(1, 0, 2, 100));
  });
});

describe("the pages", () => {
  it("are self-contained (no outside requests) and fenced off", () => {
    for (const h of [packWrappersPage(), packPickPage()]) {
      expect(h).not.toMatch(/(src|href)="https?:/);
      expect(h).not.toMatch(/@import|url\(["']?https?:/);
    }
  });
  it("the pick page holds one pack per cover and nothing that tells packs apart: no seed, no card, no odds line", () => {
    const h = packPickPage();
    expect((h.match(/<template id="tpl-/g) ?? []).length).toBe(4);
    // Render 114 (owner 2026-12-01 point 5): the one odds line is the average table, outside the row (packOdds.ts).
    expect(h.replace(/<div class="oddsline">[\s\S]*?<\/table>[\s\S]*?<\/div><\/div><\/div>/, "").replace(ODDS_JS, "").replace(ODDS_CSS, "")).not.toMatch(/seed|same odds|\bodds\b/i);
    expect((h.match(/data-odds>/g) ?? []).length).toBe(1);
  });
  it("the covers sheet shows each of the four covers large and at the pick row's and the Store's sizes", () => {
    const h = packWrappersPage();
    expect((h.match(/data-hero/g) ?? []).length).toBe(4);
    expect((h.match(/data-cover-card=/g) ?? []).length).toBe(4);
    expect((h.match(/data-size/g) ?? []).length).toBe(12);
    expect((h.match(/data:image\/webp/g) ?? []).length).toBe(8); // the art once per page
  });
});

void SAFE;
