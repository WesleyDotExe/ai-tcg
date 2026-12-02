// Owner 2026-12-02 (decision 1 on render 116): "Placement" and "pack points" are game words; M and L say what
// placement means under it, and the top bar says what pack points are for.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ladderBody } from "../src/tileSheet.js";
import { homePage } from "../src/homePage.js";
import type { HomeData } from "../src/homeFacts.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8")) as HomeData;
const text = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("plain words for the game's terms", () => {
  it("Ladder M and L in placement: a sub-line under Placement; S and a placed agent: none", () => {
    const wren = data.owners.wren!, nova = data.owners.nova!;
    // M right under it; L where its older line was, under the emblem (render 121: directly under the word, L's emblem
    // side had a 69 px empty run, past the owner's 2026-12-01 point 6 bound).
    expect(text(ladderBody("M", wren))).toMatch(/Placement 0 of 5 matches Its first 5 matches set its rating/);
    expect(text(ladderBody("L", wren))).toMatch(/Placement .* Its first 5 matches set its rating/);
    expect(ladderBody("S", wren)).not.toContain("plw");
    for (const s of ["M", "L"] as const) expect(ladderBody(s, nova), s).not.toContain("plw");
    // L's old line said the same thing again: absorbed.
    expect(ladderBody("L", wren)).not.toContain("matches place it");
  });
  it("the top bar names pack points with what they are for", () => {
    const h = homePage(data);
    expect(h).toContain(`' pack points <span class="ppw">(for crafting)</span></span></a>'`);
    expect(h).toContain(`pack points (for crafting): open Cards & Store`);
  });
});
