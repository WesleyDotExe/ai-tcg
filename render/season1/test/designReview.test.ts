// Render session 99 (the owner's design review on the Home): the board keeps
// one filled primary button, and the page's look keeps to one sans-serif
// family and two weights.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ONE_PRIMARY_JS, PRIMARY_ORDER, gridTileHtml, homePage } from "../src/homePage.js";
import type { HomeData } from "../src/homeFacts.js";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const onePrimary = new Function(`${ONE_PRIMARY_JS}; return onePrimary;`)() as (root: unknown, order: string[]) => string | null;

/** A stand-in for the grid: buttons that know their tile and their classes. */
function board(tiles: [tile: string, primary: boolean][]) {
  const buttons = tiles.map(([tile, pri]) => {
    const cls = new Set(pri ? ["btn", "pri"] : ["btn"]);
    return {
      tile, dataset: {} as Record<string, string>,
      classList: { remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c) },
      closest: () => ({ dataset: { tile } }),
      get pri() { return cls.has("pri"); },
    };
  });
  return { buttons, root: { querySelectorAll: () => buttons.filter((b) => b.pri) } };
}

describe("one primary action on the Home (render session 99)", () => {
  it("keeps the filled button on the tile the owner most needs now and plains the rest", () => {
    const { buttons, root } = board([["watch", true], ["daily", true], ["packs", true], ["ladder", false]]);
    expect(onePrimary(root, PRIMARY_ORDER)).toBe("daily");
    expect(buttons.filter((b) => b.pri).map((b) => b.tile)).toEqual(["daily"]);
    expect(buttons.find((b) => b.tile === "watch")!.dataset.wasPrimary).toBe("");
  });
  it("puts starting the agent first: a new player's five filled buttons become one", () => {
    const { buttons, root } = board([["agent", true], ["watch", true], ["daily", true], ["collection", true], ["packs", true], ["history", true]]);
    expect(onePrimary(root, PRIMARY_ORDER)).toBe("agent");
    expect(buttons.filter((b) => b.pri)).toHaveLength(1);
  });
  it("leaves a board with one or no primary alone", () => {
    expect(onePrimary(board([["ladder", false]]).root, PRIMARY_ORDER)).toBeNull();
    const one = board([["watch", true]]);
    expect(onePrimary(one.root, PRIMARY_ORDER)).toBe("watch");
    expect(one.buttons[0]!.pri).toBe(true);
  });
  it("the page runs it on every draw of the Home", () => {
    const html = homePage(data);
    expect(html).toContain(`<script>${ONE_PRIMARY_JS}</script>`);
    expect(html).toContain(`onePrimary(document.getElementById('grid'), ${JSON.stringify(PRIMARY_ORDER)})`);
  });
});

describe("the Home's type (render session 99)", () => {
  const html = homePage(data);
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");
  // The logo, the arena's own lettering and the cards' faces are pictures, not the interface's type.
  const ui = css.split("\n").filter((l) => !/\.brand|\.disc \{|\.mc[nfcs]\b|\.pb-|\.logo|\.set\b|SEASON/.test(l)).join("\n");
  it("uses two weights, 400 and 700", () => {
    const weights = new Set([...ui.matchAll(/font-weight:\s*(\d{3})|font:\s*(\d{3})\s/g)].map((m) => m[1] ?? m[2]));
    expect([...weights].sort()).toEqual(["400", "700"].filter((w) => weights.has(w)));
    expect(weights.has("700")).toBe(true);
  });
  it("sets no monospace face on the tiles' text", () => {
    const tileCss = ui.split("\n").filter((l) => /\.tile|\.lab|\.kick|\.ugrid/.test(l)).join("\n");
    expect(tileCss).not.toMatch(/ui-monospace|Menlo/);
  });
  it("keeps the store's no-credits line to the spec's words", () => {
    expect(gridTileHtml("store", "S", data.owners.wren!)).toContain("Win matches to earn credits.");
  });
});
