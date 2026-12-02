// The Season 1 Home's uniform grid (render session 86; the owner's
// 2026-11-23 decision: one square unit, S 1x1, M 2x1, L 2x2, Watch live in
// tall shapes, its L as many units as the whole 9:16 arena needs).
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { GRID, GRID_JS, boardWidth, columnsFor, layout, packBoard, shapeOf, watchArena } from "../src/homeGrid.js";
import { ARENA_PAGE, ARENA_STILL, FROM_SHEET, GRID_BOARDS, GRID_RECOMMENDED, gridTileHtml, homePage } from "../src/homePage.js";
import { TILES, type Size } from "../src/homeSpec.js";
import { absentIn, factsIn, featured, type HomeData } from "../src/homeFacts.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const SIZES: Size[] = ["S", "M", "L"];

describe("the grid's columns and unit", () => {
  it("fits as many square units of at least 188 px as the board holds, an even number, at least 2", () => {
    expect(columnsFor(boardWidth(1440))).toEqual({ cols: 6, unit: 218, gap: 16 });
    expect(columnsFor(boardWidth(1280)).cols).toBe(6);
    expect(columnsFor(boardWidth(1024))).toEqual({ cols: 4, unit: 231, gap: 16 });
    for (let w = 300; w <= 1440; w += 7) {
      const c = columnsFor(w);
      expect(c.cols % 2, `${w}`).toBe(0);
      expect(c.cols).toBeGreaterThanOrEqual(2);
      if (c.cols > 2) expect(c.unit, `${w}`).toBeGreaterThanOrEqual(GRID.minUnit);
      // The columns and gaps fill the board, no more.
      expect(c.cols * c.unit + (c.cols - 1) * c.gap).toBeLessThanOrEqual(w + 0.01);
      expect(c.cols * c.unit + (c.cols - 1) * c.gap).toBeGreaterThan(w - c.cols * 0.01 - 0.01);
    }
  });

  it("gives a phone two columns with a 12 px gap", () => {
    expect(columnsFor(boardWidth(390), true)).toEqual({ cols: 2, unit: 175, gap: 12 });
  });
});

describe("the shapes (owner 2026-11-23)", () => {
  it("makes S 1x1, M 2x1 and L 2x2 for every tile but Watch live", () => {
    for (const t of TILES.filter((x) => x.id !== "watch")) {
      expect(shapeOf(t.id, "S", 218)).toEqual({ w: 1, h: 1 });
      expect(shapeOf(t.id, "M", 218)).toEqual({ w: 2, h: 1 });
      expect(shapeOf(t.id, "L", 218)).toEqual({ w: 2, h: 2 });
    }
  });

  it("makes Watch live S 1x1, M 1x2, and L the grid's own 2x2 (owner 2026-11-29, the tile sheet's call 1)", () => {
    expect(shapeOf("watch", "S", 218)).toEqual({ w: 1, h: 1 });
    expect(shapeOf("watch", "M", 218)).toEqual({ w: 1, h: 2 });
    for (const unit of [175, 191.33, 200, 218, 231, 260]) expect(shapeOf("watch", "L", unit)).toEqual({ w: 2, h: 2 });
    // The tall L it replaced (renders 86-102) is kept as the sheet's record: 2x5 at the 1440 px unit.
    const a = watchArena(218);
    expect(a.rows).toBe(5);
    expect(a.tileH).toBeGreaterThanOrEqual(GRID.padY + GRID.watchChrome + a.arenaH);
  });
});

describe("placing a board", () => {
  it("puts each tile in the first free spot, row by row, so a later small tile fills a hole", () => {
    const p = packBoard([{ w: 2, h: 1 }, { w: 2, h: 2 }, { w: 1, h: 1 }, { w: 1, h: 1 }], 3);
    expect(p.placed).toEqual([{ x: 0, y: 0, w: 2, h: 1 }, { x: 0, y: 1, w: 2, h: 2 }, { x: 2, y: 0, w: 1, h: 1 }, { x: 2, y: 1, w: 1, h: 1 }]);
    expect(p.rows).toBe(3);
    expect(p.holes).toBe(1);
  });

  it("never overlaps two tiles, on any board at any width", () => {
    const rnd = (() => { let s = 7; return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31); })();
    for (let k = 0; k < 300; k++) {
      const board = [...TILES].sort(() => rnd() - 0.5).map((t) => ({ tile: t.id, size: SIZES[Math.floor(rnd() * 3)]! }));
      const l = layout(board, 300 + Math.floor(rnd() * 1100));
      const cells = new Set<string>();
      l.placed.forEach((p, i) => {
        expect(p.x + p.w).toBeLessThanOrEqual(l.cols);
        expect(p.w).toBe(Math.min(l.shapes[i]!.w, l.cols));
        for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
          expect(cells.has(`${x},${y}`)).toBe(false);
          cells.add(`${x},${y}`);
        }
      });
      expect(cells.size + l.holes).toBe(l.cols * l.rows);
    }
  });

  it("places layout C (owner 2026-11-29): three two-unit columns in loop order at 1440 and 1280 px, the owner's placement", () => {
    const decided = TILES.filter((t) => t.place === "board").map((t) => t.id).sort();
    expect(GRID_RECOMMENDED.map((b) => b.tile).sort()).toEqual(decided);
    expect(GRID_RECOMMENDED.map((b) => b.lane)).toEqual([...GRID_RECOMMENDED.map((b) => b.lane)].sort()); // kept in lane order
    for (const vw of [1440, 1280]) {
      const l = layout(GRID_RECOMMENDED, boardWidth(vw));
      expect(l.laned, `${vw}`).toBe(true);
      expect(l.inner, `${vw}: no gap inside a column`).toBe(0);
      // Every column ends level: 4 rows each, nothing empty (the sheet's board 4).
      expect(l.lanes, `${vw}`).toEqual([4, 4, 4]);
      expect(l.holes, `${vw}`).toBe(0);
      const at = (id: string) => l.placed[GRID_RECOMMENDED.findIndex((b) => b.tile === id)]!;
      // Left: My agent L top left, Your agent's cards L under it.
      expect(at("agent")).toEqual({ x: 0, y: 0, w: 2, h: 2 });
      expect(at("collection")).toEqual({ x: 0, y: 2, w: 2, h: 2 });
      // Middle: Ladder M, Match history M, Watch live L under them.
      expect(at("ladder")).toEqual({ x: 2, y: 0, w: 2, h: 1 });
      expect(at("history")).toEqual({ x: 2, y: 1, w: 2, h: 1 });
      expect(at("watch")).toEqual({ x: 2, y: 2, w: 2, h: 2 });
      // Right: Earned today M, Store M, Packs L.
      expect(at("daily")).toEqual({ x: 4, y: 0, w: 2, h: 1 });
      expect(at("store")).toEqual({ x: 4, y: 1, w: 2, h: 1 });
      expect(at("packs")).toEqual({ x: 4, y: 2, w: 2, h: 2 });
    }
    // Narrower, the columns run one after another and pack as one board.
    const n = layout(GRID_RECOMMENDED, boardWidth(1024));
    expect(n.laned).toBe(false);
    expect(n.placed[0]).toEqual({ x: 0, y: 0, w: 2, h: 2 });
    for (const s of SIZES) expect(GRID_BOARDS[s]!.every((b) => b.size === s)).toBe(true);
  });

  it("never puts Alerts or Music on the board (they are top-bar buttons)", () => {
    for (const b of Object.values(GRID_BOARDS)) expect(b.map((x) => x.tile)).not.toEqual(expect.arrayContaining(["notif"]));
    for (const b of Object.values(GRID_BOARDS)) for (const x of b) expect(["notif", "music"]).not.toContain(x.tile);
  });

  it("keeps a laned board's tiles inside their own column, whatever their sizes", () => {
    const rnd = (() => { let s = 11; return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31); })();
    for (let k = 0; k < 200; k++) {
      const board = GRID_RECOMMENDED.map((b) => ({ ...b, size: SIZES[Math.floor(rnd() * 3)]! }));
      const l = layout(board, boardWidth(1440));
      // (A lone S beside nothing leaves a gap in its column: allowed; the check is that no tile leaves its column.)
      l.placed.forEach((p, i) => { expect(p.x).toBeGreaterThanOrEqual(board[i]!.lane! * 2); expect(p.x + p.w).toBeLessThanOrEqual(board[i]!.lane! * 2 + 2); });
    }
  });
});

describe("the Season 1 Home page (B on the grid)", () => {
  const html = homePage(data);

  it("runs the same layout code the tests run, light by default", () => {
    expect(html).toContain(`<script>${GRID_JS}</script>`);
    expect(html).toContain('<html lang="en" data-theme="light">');
    expect(html).toMatch(/"theme":"light"/);
    expect(html).not.toMatch(/(src|href)="https?:/);
    expect(html).not.toMatch(/class="[^"]*mgrid/); // no masonry: fixed shapes
  });

  it("draws exactly the spec's facts in each tile at each size, one next action each", () => {
    for (const t of TILES) for (const s of SIZES) for (const d of [nova, wren]) {
      const h = gridTileHtml(t.id, s, d);
      // A fact the tile has no answer for yet is named as absent, never silently missing (render 103).
      expect([...factsIn(h), ...absentIn(h)].sort(), `${t.id} ${s}`).toEqual([...t.sizes[s]].sort());
      expect(h).toContain('class="qb"');
      if (t.id === "music") {
        // The optional Music tile (render 120): no footer; its buttons are secondary (no filled one at any size).
        expect(h, `${t.id} ${s}`).not.toMatch(/class="btn[^"]*\bpri\b/);
        continue;
      }
      if (FROM_SHEET.has(t.id)) {
        // The tiles built from the sheet keep the sheet's buttons in their own foot: at most one next action (Ladder
        // S and M have none, as the sheet drew them: the arrow opens Results), never counting the arena's pause.
        // My agent's Tune is drawn hidden beside Stop (the loop's last step, shown only when it is the one).
        const btns = (h.replace(/<button[^>]*data-step="tune" hidden>Tune<\/button>/, "").match(/<button type="button" class="btn[^"]*"/g) ?? []).length;
        expect(btns, `${t.id} ${s}`).toBeLessThanOrEqual(1);
        continue;
      }
      // One next action (My agent's hidden Tune aside: the loop's last step, shown only when it is the one).
      expect(/<footer>([\s\S]*?)<\/footer>/.exec(h)![1]!.replace(/<button[^>]*data-step="tune" hidden>Tune<\/button>/, "").match(/<button/g), `${t.id} ${s}`).toHaveLength(1);
    }
  });

  it("puts Watch live's Live badge in the header at every size, as the tile sheet draws it (render 103)", () => {
    expect(featured(nova)).not.toBeNull();
    for (const s of SIZES) expect(/<header>[\s\S]*data-live[\s\S]*<\/header>/.test(gridTileHtml("watch", s, nova)), s).toBe(true);
  });

  it("embeds the real arena at M and L, with a pause button and the still under it; S is the still with the scoreboard (render 103)", () => {
    for (const s of ["M", "L"] as Size[]) {
      const h = gridTileHtml("watch", s, nova);
      expect(h, s).toContain(`<iframe class="arena3d" src="${ARENA_PAGE}?mode=tile&amp;embed=home"`);
      expect(h, s).toMatch(/class="pz" data-arena aria-pressed="false" aria-label="Pause the arena"/);
      expect(h, s).toContain(`class="arena poster" src="${ARENA_STILL}"`);
    }
    const sm = gridTileHtml("watch", "S", nova);
    // Watch is not a loop step: no filled button on a tile from the sheet but a loop step's (the one-primary rule,
    // render 99; render 104: Earned today's Claim free pack is the loop's "claim").
    for (const t of FROM_SHEET) for (const z of ["S", "M", "L"] as Size[]) for (const b of gridTileHtml(t, z, nova).match(/<button[^>]*class="btn pri"[^>]*>/g) ?? []) expect(b, `${t} ${z}`).toMatch(/data-step="claim"/);
    expect(sm).not.toContain("<iframe");
    expect(sm).toContain(`src="${ARENA_STILL}"`);
    expect(sm).toContain(`Turn ${featured(nova)!.now.turn}`);
    expect(existsSync(join(import.meta.dirname, "..", "output", ARENA_PAGE.split("?")[0]!))).toBe(true);
  });

  it("is fenced off: nothing outside render/season1 names the grid or the page", () => {
    const hits: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (f === "node_modules" || f === "output" || f === "season1") continue;
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|mjs|js|html)$/.test(f) && /homeGrid\.js|homePage\.js|season1\/output\/home\.html/.test(readFileSync(p, "utf8"))) hits.push(p);
      }
    };
    walk(join(import.meta.dirname, "..", ".."));
    expect(hits).toEqual([]);
  });
});

describe("render session 87 (the hardening pass)", () => {
  it("Watch live is the dashboard's glass, not the hero panel (owner 2026-11-25, point 11); since render 88 no tile is", () => {
    for (const d of [nova, wren]) for (const s of SIZES) for (const t of TILES) {
      expect(gridTileHtml(t.id, s, d)).not.toMatch(/class="tile [^"]*\bhero\b/);
    }
  });
  it("Edit board's buttons sit in a bar over the tile's foot, not in the header's row", () => {
    const html = homePage(data);
    expect(html).toContain(".ugrid.editing .tile .edit { position: absolute;");
    expect(html).toContain(".ugrid.editing .tile header { position: static; }");
  });
});
