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

/** A stand-in for the grid: filled buttons that know their loop step (or
 * none), their classes and whether they are hidden. */
function board(btns: [step: string | undefined, hidden?: boolean][]) {
  const buttons = btns.map(([step, hidden]) => {
    const cls = new Set(["btn", "pri"]);
    return {
      hidden: !!hidden, dataset: (step ? { step } : {}) as Record<string, string>,
      classList: { remove: (c: string) => cls.delete(c), contains: (c: string) => cls.has(c) },
      get pri() { return cls.has("pri") && !this.hidden; },
    };
  });
  return { buttons, root: { querySelectorAll: () => buttons.slice() } };
}

describe("one primary action on the Home, in the loop's order (render 99; layout C, owner 2026-11-29 point 6)", () => {
  it("orders the steps start, claim, open, tune", () => {
    expect(PRIMARY_ORDER).toEqual(["start", "claim", "open", "tune"]);
  });
  it("starts the agent first: a new player's filled buttons become one", () => {
    const { buttons, root } = board([[undefined], ["claim"], ["start"], ["open"], [undefined]]);
    expect(onePrimary(root, PRIMARY_ORDER)).toBe("start");
    expect(buttons.filter((b) => b.pri).map((b) => b.dataset.step)).toEqual(["start"]);
    expect(buttons[0]!.dataset.wasPrimary).toBe("");
  });
  it("then claims the free pack, then opens packs; Tune stays hidden while an earlier step waits", () => {
    const a = board([["open"], ["claim"], ["tune", true], [undefined]]);
    expect(onePrimary(a.root, PRIMARY_ORDER)).toBe("claim");
    expect(a.buttons[2]!.hidden).toBe(true);
    const b = board([["open"], ["tune", true]]);
    expect(onePrimary(b.root, PRIMARY_ORDER)).toBe("open");
  });
  it("shows Tune when nothing earlier waits; a filled button that is no loop step is plained", () => {
    const { buttons, root } = board([[undefined], ["tune", true]]);
    expect(onePrimary(root, PRIMARY_ORDER)).toBe("tune");
    expect(buttons[1]!.hidden).toBe(false);
    expect(buttons.filter((b) => b.pri)).toHaveLength(1);
    expect(onePrimary(board([[undefined]]).root, PRIMARY_ORDER)).toBeNull();
  });
  it("marks each tile's filled button with its step, and draws Tune only on a playing agent", () => {
    const nova = data.owners.nova!, wren = data.owners.wren!;
    expect(gridTileHtml("agent", "S", wren)).toContain('data-step="start"');
    expect(gridTileHtml("agent", "S", wren)).not.toContain('data-step="tune"');
    expect(gridTileHtml("agent", "S", nova)).toMatch(/<button[^>]*data-step="tune" hidden>Tune<\/button>/);
    expect(gridTileHtml("daily", "M", nova)).toContain('data-step="claim"');
    expect(gridTileHtml("packs", "L", nova)).toContain('data-step="open"');
    expect(gridTileHtml("watch", "L", nova)).not.toContain("data-step");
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
  // The logo, the arena's own lettering and the cards' faces are pictures, not the interface's type. Render 106: the
  // showcase's printed faces are the site's own (FACE_CSS, every rule scoped to .cface). Render 123: the Afterweb logo
  // (brand.ts: .aw-*, its two embedded faces) is the logo too.
  const ui = css.split("\n").filter((l) => !/\.brand|\.disc \{|\.mc[nfcs]\b|\.pb-|\.logo|\.set\b|SEASON|\.cface|\.aw-|@font-face/.test(l)).join("\n");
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
