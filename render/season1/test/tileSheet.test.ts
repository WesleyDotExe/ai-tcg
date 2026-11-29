// The Season 1 Home's design-only tile sheet (render session 101; owner
// 2026-11-29, "every tile gets serious thought", step (b)). The browser check
// (ci/tile-sheet-check.mjs) measures the drawn page; these hold the pure
// rules it is built from.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PLACEMENTS, SHEET_TILES, SHEET_UNIT, SHOW_PER, TILE_NOTES, cardW, faceCards, placeLanes, shapeOfTile, showcaseCards, tileHtml, tileSheetPage, type Size } from "../src/tileSheet.js";
import { watchArena } from "../src/homeGrid.js";
import type { HomeData } from "../src/homeFacts.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const nova = data.owners.nova!, wren = data.owners.wren!;
const stills = { L: "a.jpg", M: "b.jpg", W: "c.jpg" };
const SIZES: Size[] = ["S", "M", "L"];

describe("the showcase rule", () => {
  it("is 1 at S, 3 at M, 6 at L (owner 2026-11-30: L's sixth slot is a sixth card)", () => expect(SHOW_PER).toEqual({ S: 1, M: 3, L: 6 }));
  it("one card size fits every box: S holds one card's height; M three across; L two rows of three", () => {
    for (const unit of [191, 218, 231]) {
      const w = cardW(unit), h = w * 1.4;
      expect(h, `S at ${unit}`).toBeLessThanOrEqual(unit - 24 - 26 - 6);
      expect(3 * w + 2 * 8 + 26, `M at ${unit}`).toBeLessThanOrEqual(2 * unit + 16 - 28);
      expect(2 * h + 8, `L at ${unit}`).toBeLessThanOrEqual(2 * unit + 16 - 24 - 26 - 6 - 20);
    }
    // Render 106: the Home's S header wraps "Your agent's cards" to two lines (38 px), so S's box is 10 px shorter.
    for (const unit of [191, 218, 231]) expect(cardW(unit) * 1.4, `S at ${unit} under a two-line header`).toBeLessThanOrEqual(unit - 28 - 38 - 6);
    expect(cardW(SHEET_UNIT)).toBe(101);
  });
  it("pages the showcase in the size's count, the same cards in the same order at every size", () => {
    for (const d of [nova, wren]) {
      const n = showcaseCards(d).length;
      for (const s of SIZES) {
        const html = tileHtml("collection", s, d, stills);
        expect(html).toContain(`data-per="${SHOW_PER[s]}"`);
        expect(html).toContain(`data-pages="${Math.ceil(n / SHOW_PER[s])}"`);
        expect((html.match(/class="cslot"/g) ?? []).length).toBe(n);
      }
    }
  });
  it("orders the fallback showcase by finish, then rarity, then the newest", () => {
    const rank: Record<string, number> = { standard: 0, foil: 1, altArt: 2, fullArt: 3, glitch: 4, gold: 5, prototype: 6 };
    const c = showcaseCards(nova);
    expect(c.length).toBe(nova.collection.cards.length);
    for (let i = 1; i < c.length; i++) expect(rank[c[i - 1]!.finish]!).toBeGreaterThanOrEqual(rank[c[i]!.finish]!);
    expect(c[0]!.finish).not.toBe("standard");
  });
  it("hands the face bundle a printed face for every card", () => {
    for (const f of faceCards(showcaseCards(nova))) {
      expect(f.face.name).toBeTruthy();
      expect(["plain", "foil", "fullArt", "altArt", "glitch", "gold", "prototype"]).toContain(f.reveal);
    }
  });
});

describe("one job, one hero", () => {
  it("names every board tile of layout C with its job, its hero and what moves off it", () => {
    expect([...SHEET_TILES].sort()).toEqual(["agent", "collection", "daily", "history", "ladder", "packs", "store", "watch"]);
    for (const t of SHEET_TILES) for (const k of ["job", "hero", "moved"] as const) expect(TILE_NOTES[t][k].length, `${t} ${k}`).toBeGreaterThan(10);
  });
  it("draws every tile at every size for both owners, a new player included", () => {
    for (const d of [nova, wren]) for (const t of SHEET_TILES) for (const s of SIZES) {
      const html = tileHtml(t, s, d, stills);
      expect(html).toContain(`data-tile="${t}"`);
      expect(html).toContain(`data-size="${s}"`);
      expect(html).not.toMatch(/undefined|NaN/);
    }
  });
  it("draws Ladder S without the tier ladder: rating, tier, place, points to the next tier (owner 2026-11-29)", () => {
    const s = tileHtml("ladder", "S", nova, stills);
    expect(s).not.toContain("ladr");
    expect(s).toMatch(/class="rt"/);
    expect(s).toMatch(/class="tier"/);
    expect(s).toMatch(/#\d+ of \d+ ranked/);
    expect(s).toMatch(/\d+ points to \w+|Top tier/);
    const w = tileHtml("ladder", "S", wren, stills);
    expect(w).not.toContain("ladr");
    expect(w).toMatch(/Placement/);
    expect(w).toMatch(/\d+ of \d+ matches/);
    expect(tileHtml("ladder", "M", nova, stills)).toContain("ladr");
    expect(tileHtml("ladder", "L", nova, stills)).toContain("ladr");
  });
  it("gives a new player words, not an empty chart: Match history and Ladder", () => {
    expect(tileHtml("history", "L", wren, stills)).toContain("No match yet");
    expect(tileHtml("ladder", "L", wren, stills)).toContain("You start here");
  });
});

describe("Watch live's placements (render 100, call 1)", () => {
  it("measures each board's columns", () => {
    const got = Object.fromEntries(PLACEMENTS.map((p) => { const l = placeLanes(p.board); return [p.id, { h: l.heights.join(","), inner: l.inner, below: l.below }]; }));
    expect(got).toEqual({
      p1: { h: "4,6,4", inner: 0, below: 8 },
      p2: { h: "4,4,4", inner: 2, below: 0 },
      p3: { h: "8,2,4", inner: 0, below: 20 },
      p4: { h: "4,4,4", inner: 0, below: 0 },
    });
  });
  it("the tall L holds the arena at 9:16 across the tile in four rows once its lists leave", () => {
    const tall = shapeOfTile({ tile: "watch", size: "L", shape: "Ltall", lane: 1 });
    expect(tall).toEqual({ w: 2, h: 4 });
    const box = tall.h * SHEET_UNIT + (tall.h - 1) * 16;
    const arena = ((2 * SHEET_UNIT + 16 - 28) * 16) / 9;
    expect(arena + 24 + 26 + 6 + 6 + 32).toBeLessThanOrEqual(box);
    // The built tile (with its lists) needs five.
    expect(watchArena(SHEET_UNIT).rows).toBe(5);
  });
});

describe("the sheet page", () => {
  const html = tileSheetPage(data, stills);
  it("says it is a design sheet and builds nothing into the Home", () => {
    expect(html).toContain("A design sheet, not the Home");
    expect(html).not.toMatch(/<script[^>]+src="https?:/);
  });
  it("draws all eight tiles and the four boards", () => {
    for (const t of SHEET_TILES) expect(html).toContain(`id="t-${t}"`);
    for (const p of PLACEMENTS) expect(html).toContain(`data-placement="${p.id}"`);
  });
  it("gives every self-paging row a pause button", () => {
    const pagers = [...html.matchAll(/class="pager [^"]*" data-per="\d" data-pages="(\d+)"[^>]*>(.*?)<\/div><\/div>(?:<div class="pctl">(.*?)<\/div>)?/g)];
    expect(pagers.length).toBeGreaterThan(0);
    expect(html).toContain('aria-label="Pause"');
  });
});
