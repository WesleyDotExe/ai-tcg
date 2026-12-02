// The optional Music tile (render session 120): the single-source insides the page's music runtime redraws, its sizes
// against the spec, and how the Home offers it (off the default board; Edit board adds and removes it).
import { describe, expect, it } from "vitest";
import { MT_FULL_W, MT_KEY, MT_PITCH, MUSIC_TILE_SOURCE, mtBody, mtChoices, mtFits, mtMaker, musicTileHtml, seedView, type MusicTileView } from "../src/musicTile.js";
import { DRUM_NAME, DRUM_ROWS, PRESETS, STEPS, encodeLoop, type Loop } from "../src/musicSpec.js";
import { TILES } from "../src/homeSpec.js";
import { factsIn } from "../src/homeFacts.js";
import { ADDABLE, GRID_BOARDS, gridTileHtml, homePage } from "../src/homePage.js";
import { editControls } from "../src/homeShell.js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8"));
const lobby = JSON.parse(encodeLoop(PRESETS.find((p) => p.id === "lobby")!.loop)) as Loop;
const view = (over: Partial<MusicTileView> = {}): MusicTileView => ({ ...seedView("nova"), ...over });
const keys = (html: string) => [...html.matchAll(/data-mt-row="(\w+)" data-mt-step="(\d+)" aria-pressed="(true|false)"/g)];

describe("the Music tile's sizes (MUSIC.md, The sizes)", () => {
  const spec = TILES.find((t) => t.id === "music")!;
  it("draws exactly the spec's facts at S, M and L", () => {
    for (const size of ["S", "M", "L"] as const) expect(factsIn(mtBody(size, view())), size).toEqual(spec.sizes[size]);
  });
  it("S: what plays and Play / Pause; M adds the choices; L the grid, tempo, groove and the loop maker", () => {
    const s = mtBody("S", view()), m = mtBody("M", view()), l = mtBody("L", view());
    expect(s).toContain("Night shift");
    expect(s).toMatch(/data-mt="play" aria-pressed="false" aria-label="Play Night shift"/);
    expect(s).not.toContain('role="radiogroup"');
    expect(m).toContain('role="radiogroup" aria-label="Plays on the site"');
    expect(m).not.toContain("data-mt-row");
    expect(keys(l)).toHaveLength(DRUM_ROWS.length * STEPS);
    expect(l).toContain('data-mt-tempo="1"');
    expect(l).toContain('role="radiogroup" aria-label="Groove"');
    expect(l).toContain(">Open the loop maker<");
  });
  it("no filled button at any size: the board's one filled button follows the loop", () => {
    for (const size of ["S", "M", "L"] as const) expect(mtBody(size, view())).not.toMatch(/class="btn[^"]*\bpri\b/);
  });
});

describe("the choices", () => {
  it("Lobby and the saved slots; empty slots are not drawn; the source picked is checked", () => {
    const h = mtChoices(view());
    const chips = [...h.matchAll(/data-mt-src="([^"]+)" aria-checked="(true|false)"/g)].map((m) => `${m[1]}${m[2] === "true" ? "*" : ""}`);
    expect(chips).toEqual(["lobby", "slot:1*", "slot:2", "slot:4"]);
    expect([...h.matchAll(/tabindex="0"/g)]).toHaveLength(1);
  });
  it("the Arena theme or Shuffle shows when it is the source, so the one chosen always shows", () => {
    expect(mtChoices(view({ source: "arena" }))).toMatch(/data-mt-src="arena" aria-checked="true"/);
    expect(mtChoices(view({ source: "shuffle" }))).toMatch(/data-mt-src="shuffle" aria-checked="true"/);
    expect(mtChoices(view({ source: "lobby" }))).not.toContain('data-mt-src="arena"');
  });
  it("a new owner: Lobby, and how to make a loop", () => {
    const w = seedView("wren");
    expect(w.name).toBe("Lobby");
    expect(mtChoices(w)).toContain("No loops yet: make one in the loop maker.");
    expect([...mtChoices(w).matchAll(/data-mt-src=/g)]).toHaveLength(1);
  });
  it("escapes a slot's name", () => {
    const h = mtChoices(view({ slots: [{ n: 1, name: '<b>"x"</b>' }, null, null, null, null] }));
    expect(h).not.toContain("<b>");
    expect(h).toContain("&lt;b&gt;&quot;x&quot;&lt;/b&gt;");
  });
});

describe("the drum grid at L (tried, not saved)", () => {
  it("each key is a toggle named by its row and step, pressed as the loop has it", () => {
    const l = view({ loop: lobby });
    const k = keys(mtMaker(l));
    for (const [, row, step, on] of k) expect(on === "true", `${row} ${step}`).toBe(lobby.drums[row as keyof Loop["drums"]][Number(step)] === "x");
    expect(mtMaker(l)).toContain(`aria-label="${DRUM_NAME.snare}, step 5"`);
  });
  it("one tab stop, on the key last used", () => {
    const h = mtMaker(view({ focus: { row: "hat", step: 6 } }));
    expect([...h.matchAll(/class="mt-k[^"]*"[^>]*tabindex="0"/g)]).toHaveLength(1);
    expect(h).toMatch(/data-mt-row="hat" data-mt-step="6" aria-pressed="(true|false)" aria-label="Hat, step 7" tabindex="0"/);
  });
  it("a whole bar where it fits, else half a bar with the switch in place of the beat numbers", () => {
    expect(MT_FULL_W).toBe(MT_KEY + 20 + MT_PITCH * STEPS); // the labels' 40 px, then 16 keys a pitch apart
    expect(mtFits(MT_FULL_W)).toBe(true);
    expect(mtFits(MT_FULL_W - 1)).toBe(false);
    const half = mtMaker(view({ full: false, half: 1, focus: { row: "kick", step: 9 } }));
    expect(keys(half).map((k) => Number(k[2])).filter((s, i, a) => a.indexOf(s) === i)).toEqual([8, 9, 10, 11, 12, 13, 14, 15]);
    expect(half).toMatch(/data-mt-half="1" aria-pressed="true">Steps 9–16/);
    expect(half).not.toContain("mt-nums");
    expect(mtMaker(view())).toContain("mt-nums");
  });
  it("says what a try is: before one, and after (with Undo tries and Keep it in the loop maker)", () => {
    expect(mtMaker(view())).toContain("Tap a step to try it. Tries aren't saved.");
    const t = mtMaker(view({ tried: true }));
    expect(t).toContain("Tried, not saved.");
    expect(t).toContain('data-mt="reset">Undo tries<');
    expect(t).toContain(">Keep it in the loop maker<");
    expect(mtBody("S", view({ tried: true }))).toContain('class="mt-tag">tried<');
  });
  it("the tempo nudge stops at the spec's ends", () => {
    expect(mtMaker(view({ loop: { ...lobby, bpm: 84 } }))).toMatch(/data-mt-tempo="-1" aria-label="Slower" disabled/);
    expect(mtMaker(view({ loop: { ...lobby, bpm: 132 } }))).toMatch(/data-mt-tempo="1" aria-label="Faster" disabled/);
  });
});

describe("on the Home", () => {
  it("is optional: not on any default board, offered by Edit board", () => {
    for (const b of Object.values(GRID_BOARDS)) expect(b.some((x) => x.tile === "music")).toBe(false);
    expect(ADDABLE.map((a) => a.tile)).toEqual(["music"]);
  });
  it("its Edit board bar has Remove; the default tiles' bars don't", () => {
    expect(editControls("Music", "M", true)).toContain('data-rm aria-label="Remove Music from Home"');
    expect(editControls("Ladder", "M")).not.toContain("data-rm");
    expect(gridTileHtml("music", "L", data.owners.nova)).toBe(musicTileHtml("L", "nova", editControls("Music", "L", true)));
  });
  it("the page carries the tile's source and draws it with the music runtime (no second copy of the drawing)", () => {
    const page = homePage(data);
    expect(page).toContain(MUSIC_TILE_SOURCE.trim().slice(0, 60));
    expect(page).toContain('"addable":[{"tile":"music"');
    expect(page).toContain("window.S1_MUSIC.drawTiles()");
  });
});
