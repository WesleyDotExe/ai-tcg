// The loop maker and the site music's state (render session 119): the single-source state functions the page runs,
// the slots' checks, and the instrument's fixed markup.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  LOOP_MAKER_SOURCES, MUSIC_STATE_SOURCE, loopMakerHtml, msClear, msLayersLine, msParse, msPlayable, msRename, msSave,
  msSerialize, msShuffleNext, msSiteLoop, msSourceName, msSuggest, msTempo, msToggle, musicSeed,
} from "../src/loopMaker.js";
import { DRUM_NAME, DRUM_ROWS, LOOP_CHECK_SOURCE, NAME_MAX, PRESETS, TEMPO, checkLoop, encodeLoop, type Loop } from "../src/musicSpec.js";
import { homePage } from "../src/homePage.js";

const preset = (id: string) => JSON.parse(encodeLoop(PRESETS.find((p) => p.id === id)!.loop)) as Loop;
const here = dirname(fileURLToPath(import.meta.url));

describe("the slots as the store holds them (msParse)", () => {
  it("nothing stored: the seed (Nova's three loops, Wren's none)", () => {
    const seed = musicSeed();
    const nova = msParse(null, seed.nova);
    expect(nova.slots.filter(Boolean).map((s) => s!.name)).toEqual(["Night shift", "Victory lap", "Rain on glass"]);
    expect(nova.source).toBe("slot:1");
    expect(msParse(null, seed.wren).slots.every((s) => s === null)).toBe(true);
  });
  it("a stored state round-trips through msSerialize", () => {
    const M = msParse(null, musicSeed().nova);
    const back = msParse(msSerialize(M));
    expect(back.slots).toEqual(M.slots);
    expect(back.source).toBe(M.source);
    expect(back.notes).toEqual([]);
  });
  it("a slot that fails checkLoop or checkName is dropped with a plain reason, never played", () => {
    const bad = { source: "slot:2", slots: [null, { name: "Odd", loop: { ...preset("lobby"), bpm: 85 } }, { name: "  ", loop: preset("lobby") }, { name: "Ok", loop: { ...preset("lobby"), url: "http://x" } }, { name: "Fine", loop: preset("arena-peak") }] };
    const M = msParse(JSON.stringify(bad));
    expect(M.slots.map((s) => s && s.name)).toEqual([null, null, null, null, "Fine"]);
    expect(M.notes).toEqual([
      `Slot 2 could not be loaded: Tempo must be ${TEMPO.min} to ${TEMPO.max} in steps of ${TEMPO.step}. It was left empty.`,
      "Slot 3 could not be loaded: Give it a name. It was left empty.",
      "Slot 4 could not be loaded: Unknown setting. It was left empty.",
    ]);
    // Its source pointed at the dropped slot: Lobby plays.
    expect(msPlayable(M.source, M.slots)).toBe("lobby");
  });
  it("unreadable text starts fresh and says so; an unknown source is Lobby", () => {
    expect(msParse("{not json", { source: "arena", slots: [] }).notes[0]).toMatch(/could not be read/);
    expect(msParse(JSON.stringify({ source: "slot:9", slots: [] })).source).toBe("lobby");
    expect(msParse(JSON.stringify({ source: "https://evil", slots: [] })).source).toBe("lobby");
  });
  it("only five slots are read", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({ name: `L${i}`, loop: preset("lobby") }));
    expect(msParse(JSON.stringify({ source: "lobby", slots: six })).slots).toHaveLength(5);
  });
});

describe("what plays on the site", () => {
  const M = msParse(null, musicSeed().nova);
  it("an empty slot, or Shuffle with nothing saved, falls back to Lobby", () => {
    expect(msPlayable("slot:3", M.slots)).toBe("lobby");
    expect(msPlayable("slot:2", M.slots)).toBe("slot:2");
    expect(msPlayable("shuffle", [null, null, null, null, null])).toBe("lobby");
    expect(msPlayable("shuffle", M.slots)).toBe("shuffle");
  });
  it("names the source", () => {
    expect(msSourceName("lobby", M.slots)).toBe("Lobby");
    expect(msSourceName("arena", M.slots)).toBe("Arena theme");
    expect(msSourceName("slot:2", M.slots)).toBe("Victory lap");
    expect(msSourceName("slot:3", M.slots)).toBe("Slot 3 (empty)");
  });
  it("Lobby plays the Lobby preset and the arena theme the arena at rest", () => {
    expect(msSiteLoop("lobby", M.slots).loop).toEqual(preset("lobby"));
    expect(msSiteLoop("arena", M.slots).loop).toEqual(preset("arena-calm"));
    expect(msSiteLoop("slot:4", M.slots).name).toBe("Rain on glass");
  });
  it("the shuffle never plays the same loop twice running when there are two or more", () => {
    let last = 1;
    let r = 0;
    for (let i = 0; i < 200; i++) { const n = msShuffleNext(M.slots, last, () => (r = (r + 0.37) % 1)); expect(n).not.toBe(last); expect([1, 2, 4]).toContain(n); last = n; }
    const one = [M.slots[0] ?? null, null, null, null, null];
    expect(msShuffleNext(one, 1, Math.random)).toBe(1);
  });
});

describe("saving, renaming and clearing a slot", () => {
  const M = msParse(null, musicSeed().wren);
  it("saves only a named, checked loop", () => {
    expect(msSave(M, 3, "", preset("lobby"), "t")).toEqual({ ok: false, reason: "Give it a name." });
    expect(msSave(M, 3, "x".repeat(NAME_MAX + 1), preset("lobby"), "t")).toEqual({ ok: false, reason: `At most ${NAME_MAX} characters.` });
    expect(msSave(M, 3, "Fine", { ...preset("lobby"), arp: 4 }, "t")).toEqual({ ok: false, reason: "Arpeggio is off, 8ths or 16ths." });
    expect(msSave(M, 6, "Fine", preset("lobby"), "t")).toEqual({ ok: false, reason: "No such slot." });
    const r = msSave(M, 3, "  Late   night ", preset("broken"), "2026-12-02T00:00:00Z");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.M.slots[2]).toEqual({ n: 3, name: "Late night", loop: preset("broken"), savedAt: "2026-12-02T00:00:00Z" });
      expect(M.slots[2]).toBeNull(); // the old state is not changed
    }
  });
  it("a saved loop is a copy: editing the open loop afterwards does not change the slot", () => {
    const l = preset("lobby");
    const r = msSave(M, 1, "Copy", l, "t");
    msToggle(l, "kick", 0);
    if (r.ok) expect(r.M.slots[0]!.loop.drums.kick).toBe(preset("lobby").drums.kick);
  });
  it("renames with the same check; clears and hands back what was there (for Undo)", () => {
    const nova = msParse(null, musicSeed().nova);
    expect(msRename(nova, 3, "Anything")).toEqual({ ok: false, reason: "That slot is empty." });
    const r = msRename(nova, 2, "Victory lap two");
    expect(r.ok && r.M.slots[1]!.name).toBe("Victory lap two");
    const c = msClear(nova, 1);
    expect(c.was!.name).toBe("Night shift");
    expect(c.M.slots[0]).toBeNull();
    expect(msPlayable("slot:1", c.M.slots)).toBe("lobby");
  });
  it("suggests a new name that is free and short enough", () => {
    const nova = msParse(null, musicSeed().nova);
    expect(msSuggest("Lobby", nova.slots)).toBe("My lobby");
    expect(msSuggest("Arena, peak", nova.slots)).toBe("My arena");
    expect(msSuggest("Blank", nova.slots)).toBe("My loop");
    const taken = msSave(nova, 3, "My lobby", preset("lobby"), "t");
    if (taken.ok) expect(msSuggest("Lobby", taken.M.slots)).toBe("My lobby 2");
    expect([...msSuggest("x".repeat(40), nova.slots)].length).toBeLessThanOrEqual(NAME_MAX);
  });
});

describe("editing", () => {
  it("a key toggles one step of one row", () => {
    const l = preset("blank");
    expect(msToggle(l, "clap", 4)).toBe(true);
    expect(l.drums.clap).toBe("....x...........");
    expect(msToggle(l, "clap", 4)).toBe(false);
    expect(checkLoop(l).ok).toBe(true);
  });
  it("the tempo knob moves in the spec's steps and stops at its ends", () => {
    expect(msTempo(104, 1)).toBe(108);
    expect(msTempo(104, -3)).toBe(92);
    expect(msTempo(TEMPO.max, 1)).toBe(TEMPO.max);
    expect(msTempo(TEMPO.min, -10)).toBe(TEMPO.min);
  });
  it("the screen's layers line names what is on", () => {
    expect(msLayersLine(preset("blank"))).toBe("Drums only");
    expect(msLayersLine({ ...preset("arena-peak"), voice: "Cortex", bells: true })).toBe("Pad · Bass drive · Arpeggio 16ths, Cortex · Bells");
  });
});

describe("the instrument's markup", () => {
  const html = loopMakerHtml();
  it("96 drum keys, each a toggle button named for its row and step, half a bar each on a phone", () => {
    const keys = [...html.matchAll(/<button type="button" class="lm-k[^"]*" data-r="(\w+)" data-s="(\d+)" aria-pressed="false" aria-label="([^"]+)"/g)];
    expect(keys).toHaveLength(DRUM_ROWS.length * 16);
    for (const k of keys) expect(k[3]).toBe(`${DRUM_NAME[k[1] as keyof typeof DRUM_NAME]}, step ${Number(k[2]) + 1}`);
    expect(keys.filter((k) => /\bh0\b/.test(k[0])).length).toBe(48);
  });
  it("the knobs are sliders, the layers switches and radio groups; one Play; a modal dialog", () => {
    expect(html.match(/role="slider"/g)).toHaveLength(2);
    expect(html.match(/role="switch"/g)).toHaveLength(3); // Pad, Bells, Play this loop on the site
    expect(html.match(/role="radiogroup"/g)).toHaveLength(5); // bass, arpeggio, chords, voice, the phone's half
    expect(html.match(/class="lm-play"/g)).toHaveLength(1);
    expect(html).toContain('role="dialog" aria-modal="true" aria-labelledby="lm-t"');
    expect(html).toContain("LM-01");
  });
  it("every preset is on the Presets menu", () => {
    for (const p of PRESETS) expect(html).toContain(`data-preset="${p.id}"`);
  });
  it("the page embeds the check and the state verbatim (one copy, not two)", () => {
    expect(LOOP_MAKER_SOURCES).toContain(LOOP_CHECK_SOURCE);
    expect(LOOP_MAKER_SOURCES).toContain(MUSIC_STATE_SOURCE);
  });
});

describe("the Season 1 Home carries it", () => {
  const data = JSON.parse(readFileSync(join(here, "..", "mockup", "data", "home-data.json"), "utf8"));
  const page = homePage(data);
  it("the loop maker, its sources and the music runtime are on the page; the old placeholder is gone", () => {
    expect(page).toContain('id="lm"');
    expect(page).toContain(LOOP_CHECK_SOURCE);
    expect(page).toContain("window.S1_MUSIC");
    expect(page).not.toContain("waiting on the owner&#39;s music spec");
    expect(page).not.toContain("Music (waiting on owner)");
  });
});
