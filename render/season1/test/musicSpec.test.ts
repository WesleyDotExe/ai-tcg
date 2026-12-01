// The music tool's spec (render session 110), checked: the model can express the arena music exactly as it plays
// today, every preset is a valid loop, the limits hold, and an empty slot never silences the site.
import { describe, expect, it } from "vitest";
import { MUS_AT, musLayers } from "../../src/musicFx.js";
import {
  ARENA_LEVELS, DEFAULT_SOURCE, DRUM_ROWS, LOOP_BYTES_MAX, NAME_MAX, PLAYER_FACTS, PRESETS, PROGRESSIONS, SLOT_COUNT, STEPS, TEMPO,
  arenaDrumsAt, arenaLoop, checkLoop, checkName, drumHits, encodeLoop, playable, sourceName, stepsOn, type Slot,
} from "../src/musicSpec.js";

// Every intensity where a layer changes, plus the floor and the ceiling.
const LEVELS = [0, 0.5, ...Object.values(MUS_AT), 1, 2, 3.2].sort((a, b) => a - b);

describe("the arena music is a loop of this model", () => {
  it("the drum rows match musStep's drums on every sixteenth, at every layer threshold", () => {
    for (const I of LEVELS) {
      const loop = arenaLoop(I);
      for (let step = 0; step < STEPS * 4; step++) expect(drumHits(loop, step), `I=${I} step ${step}`).toEqual(arenaDrumsAt(I, step));
    }
  });
  it("the layers match musLayers", () => {
    for (const I of LEVELS) {
      const loop = arenaLoop(I), L = musLayers(I);
      expect([loop.pad, loop.bass, loop.arp]).toEqual([L.pad, L.bass, L.arp]);
    }
  });
  it("Arena chords are the engine's own progression", () => {
    expect(PROGRESSIONS.arena.chords).toEqual([[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]);
  });
  it("the three arena presets are calm, building and peak, and differ", () => {
    const [c, b, p] = (["calm", "build", "peak"] as const).map((k) => PRESETS.find((x) => x.id === `arena-${k}`)!.loop);
    expect(c).toEqual(arenaLoop(ARENA_LEVELS.calm));
    expect(stepsOn(c!)).toBeLessThan(stepsOn(b!));
    expect(stepsOn(b!)).toBeLessThan(stepsOn(p!));
  });
});

describe("presets", () => {
  it("every preset passes the check and fits the size limit", () => {
    for (const p of PRESETS) {
      const r = checkLoop(JSON.parse(encodeLoop(p.loop)));
      expect(r, p.id).toEqual({ ok: true, value: JSON.parse(encodeLoop(p.loop)) });
      expect(encodeLoop(p.loop).length).toBeLessThanOrEqual(LOOP_BYTES_MAX);
    }
  });
  it("ids and names are unique; only Blank is empty", () => {
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
    expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
    expect(PRESETS.filter((p) => stepsOn(p.loop) === 0).map((p) => p.id)).toEqual(["blank"]);
  });
  it("the fullest possible loop still fits", () => {
    const full = { ...arenaLoop(3.2), drums: Object.fromEntries(DRUM_ROWS.map((r) => [r, "x".repeat(16)])) as never, bells: true, voice: "Neutral" as const };
    expect(encodeLoop(full).length).toBeLessThanOrEqual(LOOP_BYTES_MAX);
    expect(checkLoop(full).ok).toBe(true);
  });
});

describe("the check refuses what can't play", () => {
  const good = () => JSON.parse(encodeLoop(arenaLoop(2))) as Record<string, unknown>;
  const bad: [string, (o: Record<string, unknown>) => void, RegExp][] = [
    ["tempo off the step", (o) => { o.bpm = 105; }, /Tempo/],
    ["tempo too fast", (o) => { o.bpm = TEMPO.max + TEMPO.step; }, /Tempo/],
    ["a short drum row", (o) => { (o.drums as Record<string, string>).kick = "x..."; }, /Kick needs 16/],
    ["an extra drum row", (o) => { (o.drums as Record<string, string>).cowbell = ".".repeat(16); }, /Unknown drum row/],
    ["an unknown chord loop", (o) => { o.prog = "plunderphonics"; }, /chords/],
    ["an unknown voice", (o) => { o.voice = "Glitch"; }, /voice/],
    ["a newer version", (o) => { o.v = 2; }, /newer/],
    ["an extra setting", (o) => { o.sample = "https://example.com/a.wav"; }, /Unknown setting/],
    ["arpeggio 32nds", (o) => { o.arp = 32; }, /Arpeggio/],
  ];
  for (const [what, edit, why] of bad) it(what, () => { const o = good(); edit(o); const r = checkLoop(o); expect(r.ok).toBe(false); if (!r.ok) expect(r.reason).toMatch(why); });
  it("not an object", () => { expect(checkLoop(null).ok).toBe(false); expect(checkLoop("x").ok).toBe(false); });
});

describe("names and slots", () => {
  it("names are trimmed, one line, at most 24 characters", () => {
    expect(checkName("  Night   shift \n")).toEqual({ ok: true, value: "Night shift" });
    expect(checkName("").ok).toBe(false);
    expect(checkName("x".repeat(NAME_MAX)).ok).toBe(true);
    expect(checkName("x".repeat(NAME_MAX + 1)).ok).toBe(false);
  });
  it("five slots; an empty slot or an empty shuffle falls back to Lobby", () => {
    expect(SLOT_COUNT).toBe(5);
    const slots: (Slot | null)[] = [null, { n: 2, name: "Night shift", loop: arenaLoop(2), savedAt: "2026-12-01T09:00:00Z" }, null, null, null];
    expect(playable({ kind: "slot", n: 1 }, slots)).toEqual(DEFAULT_SOURCE);
    expect(playable({ kind: "slot", n: 2 }, slots)).toEqual({ kind: "slot", n: 2 });
    expect(playable({ kind: "shuffle" }, [null, null, null, null, null])).toEqual(DEFAULT_SOURCE);
    expect(sourceName({ kind: "slot", n: 2 }, slots)).toBe("Night shift");
    expect(sourceName({ kind: "slot", n: 3 }, slots)).toBe("Slot 3 (empty)");
  });
  it("each size adds to the one before it (S within M within L)", () => {
    for (const f of PLAYER_FACTS.S) expect(PLAYER_FACTS.M).toContain(f);
    for (const f of PLAYER_FACTS.M) expect(PLAYER_FACTS.L).toContain(f);
  });
});
