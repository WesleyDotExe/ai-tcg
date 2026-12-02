// The music tool's loop player and listening page (render session 118), checked:
//  1. the arena presets play exactly musStep's voices, voice for voice, on all 64 sixteenths, at every intensity the
//     arena reaches where a layer changes, in every faction voice, with and without the Mythic bells;
//  2. what a loop adds (tempo, groove, chord loops, Clap, Perc, layers off) does what the spec's table says;
//  3. the listening page covers every sound the spec names, each a checked loop that makes sound;
//  4. the runtime (the exact text the page embeds) against a recording fake AudioContext: nothing is made before a
//     press, it shares SND's context and limiter, plays a length then stops by itself, repeats, stops on request.
import { describe, expect, it } from "vitest";
import { SOUND_FX_PURE_SOURCE, SOUND_FX_RUNTIME_SOURCE } from "../../src/soundFx.js";
import { MUSIC_PURE_SOURCE, MUS_AT, MUS_S16, musFreq, musStep } from "../../src/musicFx.js";
import { LOOP_PURE_SOURCE, LOOP_RUNTIME_SOURCE, loopDrum, loopLift, loopS16, loopStep, loopTail } from "../src/loopPlayer.js";
import { LISTEN_GROUPS, LISTEN_ITEMS, itemSeconds, itemVoices, musicListenPage } from "../src/musicListen.js";
import { ARENA_LEVELS, DRUM_ROWS, PRESETS, PROGRESSIONS, STEPS, SWING, TEMPO, VOICES, arenaLoop, checkLoop, type Loop } from "../src/musicSpec.js";

/** A seeded random (mulberry32), so Swarm's and Null's dice are the same for both players. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Every intensity the arena reaches (it never rests below 1) where a layer changes.
const ARENA_I = [1, ...Object.values(MUS_AT).filter((x) => x >= 1)].sort((a, b) => a - b);
const blank = PRESETS.find((p) => p.id === "blank")!.loop;
const at = (l: Loop, step: number) => loopStep(l, step, () => 0.5);

describe("the arena presets are the arena music", () => {
  it("voice for voice equal to musStep on all 64 sixteenths, every level, every faction voice, bells or not", () => {
    let compared = 0;
    for (const I of ARENA_I) for (const voice of VOICES) for (const mythic of [false, true]) {
      const loop: Loop = { ...arenaLoop(I), voice, bells: mythic };
      const r1 = seeded(7), r2 = seeded(7);
      for (let step = 0; step < STEPS * 4; step++) {
        const want = musStep(step, I, voice, mythic, r2);
        expect(loopStep(loop, step, r1), `I=${I} ${voice} mythic=${mythic} step ${step}`).toEqual(want);
        compared += want.length;
      }
    }
    expect(compared).toBeGreaterThan(10000);
  });
  it("the three presets' brightness is their arena level", () => {
    expect(loopLift(PRESETS.find((p) => p.id === "arena-calm")!.loop)).toBe(ARENA_LEVELS.calm);
    expect(loopLift(PRESETS.find((p) => p.id === "arena-build")!.loop)).toBe(ARENA_LEVELS.build);
    expect(loopLift(PRESETS.find((p) => p.id === "arena-peak")!.loop)).toBe(ARENA_LEVELS.peak);
    expect(loopLift(blank)).toBe(1);
  });
  it("brightness only rises as layers are added, and a clap counts like a snare", () => {
    const steps: Loop[] = [blank, { ...blank, arp: 8 }, { ...blank, arp: 8, bass: "drive" }, { ...blank, arp: 16, bass: "drive", drums: { ...blank.drums, hat: "x..............." } }];
    const lifts = steps.map(loopLift);
    for (let i = 1; i < lifts.length; i++) expect(lifts[i]).toBeGreaterThan(lifts[i - 1]!);
    expect(loopLift({ ...blank, drums: { ...blank.drums, clap: "....x..........." } })).toBe(MUS_AT.snare);
  });
});

describe("what a loop adds", () => {
  it("tempo: every length is in the loop's own sixteenths (104 BPM equals the arena's)", () => {
    const base = PRESETS.find((p) => p.id === "arena-peak")!.loop;
    expect(loopS16(base)).toBeCloseTo(MUS_S16, 12);
    const fast: Loop = { ...base, bpm: TEMPO.max };
    const pad = (l: Loop) => at(l, 0).find((v) => v.pad)!.dur;
    expect(pad(fast)).toBeCloseTo(loopS16(fast) * 16 + 0.35, 9);
    expect(pad(fast)).toBeLessThan(pad(base));
    // a drum is a drum at any tempo: the kick's length doesn't stretch
    expect(at(fast, 0).find((v) => v.f === 150)!.dur).toBe(0.32);
  });
  it("groove: only the off sixteenths land late, by the spec's share of a sixteenth", () => {
    const hats: Loop = { ...blank, drums: { ...blank.drums, hat: "x".repeat(16) } };
    for (const s of SWING) {
      const l: Loop = { ...hats, swing: s.id };
      expect(at(l, 0)[0]!.at ?? 0).toBe(0);
      expect(at(l, 1)[0]!.at ?? 0).toBeCloseTo((s.pct / 100) * loopS16(l), 12);
      expect(at(l, 2)[0]!.at ?? 0).toBe(0);
    }
  });
  it("chord loops: the pad holds each bar's chord an octave down", () => {
    for (const [id, p] of Object.entries(PROGRESSIONS)) {
      const l: Loop = { ...blank, prog: id as Loop["prog"], pad: true };
      for (let bar = 0; bar < 4; bar++) {
        const fs = [...new Set(at(l, bar * 16).filter((v) => v.pad).map((v) => v.f))];
        expect(fs, `${id} bar ${bar}`).toEqual(p.chords[bar]!.map((n) => musFreq(n - 12)));
      }
    }
  });
  it("layers off are silent: the blank loop plays nothing on any step", () => {
    for (let s = 0; s < 64; s++) expect(at(blank, s)).toEqual([]);
  });
  it("bass pulse plays on 1 and 3; drive every eighth with the octave on the and of 2 and 4", () => {
    const pulse: Loop = { ...blank, bass: "pulse" }, drive: Loop = { ...blank, bass: "drive" };
    expect([...Array(16).keys()].filter((s) => at(pulse, s).length)).toEqual([0, 8]);
    expect([...Array(16).keys()].filter((s) => at(drive, s).length)).toEqual([0, 2, 4, 6, 8, 10, 12, 14]);
    expect(at(drive, 6)[0]!.f).toBeCloseTo(at(drive, 4)[0]!.f * 2, 9);
  });
  it("Clap: three short band-passed bursts 10 ms apart, then a tail (MUSIC.md's recipe)", () => {
    const c = loopDrum("clap", MUS_S16, [57, 60, 64], "neutral", () => 0.5);
    expect(c.map((v) => [v.k, v.type, v.f, v.at])).toEqual([["noise", "bandpass", 1200, 0], ["noise", "bandpass", 1200, 0.01], ["noise", "bandpass", 1200, 0.02], ["noise", "bandpass", 1200, 0.03]]);
    expect(c[3]!.dur).toBe(0.12);
  });
  it("Perc: a 60 ms blip on the chord's root two octaves up, in each faction's voice, following the chord", () => {
    const types = new Set<string>();
    for (const voice of VOICES) {
      const l: Loop = { ...blank, voice, drums: { ...blank.drums, perc: "x..............." } };
      for (let bar = 0; bar < 4; bar++) {
        const vs = at(l, bar * 16);
        expect(vs.length, `${voice} bar ${bar}`).toBeGreaterThan(0);
        expect(vs[0]!.dur).toBe(0.06);
        const root = PROGRESSIONS.arena.chords[bar]![0]!;
        expect([musFreq(root + 24), musFreq(root + 12)]).toContain(vs[0]!.f);
      }
      types.add(at(l, 0)[0]!.type);
    }
    expect(types.size).toBeGreaterThanOrEqual(4); // five voices, four waveforms (Cortex and Null both square, Null bends)
  });
  it("every voice of every preset on every step is well formed (finite, positive, no louder than the kick)", () => {
    for (const p of PRESETS) for (let s = 0; s < 64; s++) for (const v of loopStep(p.loop, s, seeded(s))) {
      for (const k of ["f", "dur", "g"] as const) expect(Number.isFinite(v[k]) && v[k] > 0, `${p.id} ${s} ${k}`).toBe(true);
      expect(v.g).toBeLessThanOrEqual(0.42);
    }
  });
  it("the tail covers the longest voice: the bells ring 2.6 s, the pad releases", () => {
    expect(loopTail({ ...blank, bells: true })).toBeGreaterThan(2.6);
    expect(loopTail({ ...blank, pad: true })).toBeGreaterThan(0.35);
  });
});

describe("the listening page covers every sound", () => {
  const ids = LISTEN_ITEMS.map((i) => i.id);
  it("every item is a checked loop with a name, a line and sound", () => {
    expect(new Set(ids).size).toBe(ids.length);
    for (const it of LISTEN_ITEMS) {
      expect(checkLoop(it.loop).ok, it.id).toBe(true);
      expect(it.name.length && it.line.length).toBeTruthy();
      expect(itemVoices(it), it.id).toBeGreaterThan(0);
      expect(itemSeconds(it)).toBeLessThan(12);
    }
  });
  it("each drum row, Perc in every voice, every chord loop, every layer, the arpeggio in every voice at both speeds, every groove, both tempo ends, every preset but Blank", () => {
    for (const r of DRUM_ROWS) expect(ids).toContain(`drum-${r}`);
    for (const v of VOICES) { expect(ids).toContain(`perc-${v.toLowerCase()}`); expect(ids).toContain(`arp8-${v.toLowerCase()}`); expect(ids).toContain(`arp16-${v.toLowerCase()}`); }
    for (const p of Object.keys(PROGRESSIONS)) expect(ids).toContain(`chords-${p}`);
    for (const l of ["pad", "pulse", "drive", "bells"]) expect(ids).toContain(`layer-${l}`);
    for (const s of SWING) expect(ids).toContain(`groove-${s.id}`);
    expect(ids).toContain(`tempo-${TEMPO.min}`); expect(ids).toContain(`tempo-${TEMPO.max}`);
    for (const p of PRESETS) if (p.id !== "blank") expect(ids).toContain(`preset-${p.id}`);
    expect(ids).not.toContain("preset-blank");
    expect(LISTEN_GROUPS.every((g) => LISTEN_ITEMS.some((i) => i.group === g.id))).toBe(true);
  });
  it("a drum item plays only its own row", () => {
    for (const r of DRUM_ROWS) {
      const it = LISTEN_ITEMS.find((i) => i.id === `drum-${r}`)!;
      for (const o of DRUM_ROWS) expect(it.loop.drums[o].includes("x")).toBe(o === r);
      expect(it.loop.pad || it.loop.bass !== "off" || it.loop.arp || it.loop.bells).toBeFalsy();
    }
  });
  it("the page embeds the player and every item, a Play button each, and nothing plays at load", () => {
    const html = musicListenPage();
    expect(html).toContain(LOOP_RUNTIME_SOURCE.trim().slice(0, 60));
    expect((html.match(/ data-play="[a-z0-9-]+"/g) ?? []).length).toBe(LISTEN_ITEMS.length);
    expect(html).not.toMatch(/autoplay|<audio|\.mp3|\.wav|\.ogg/i);
    expect(html).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });
});

/* ---- the runtime against a recording fake AudioContext ---- */
interface FakeNode { kind: string; to: FakeNode[]; started?: number; [k: string]: unknown }
function param(v = 0) {
  const p = { value: v, calls: [] as { fn: string; args: number[] }[] } as { value: number; calls: { fn: string; args: number[] }[] } & Record<string, unknown>;
  for (const fn of ["setValueAtTime", "exponentialRampToValueAtTime", "linearRampToValueAtTime", "setTargetAtTime", "cancelScheduledValues"]) p[fn] = (...args: number[]) => { p.calls.push({ fn, args }); };
  return p;
}
function boot() {
  const made: FakeNode[] = [];
  let contexts = 0;
  const node = (kind: string, extra: Record<string, unknown> = {}): FakeNode => {
    const n = { kind, to: [] as FakeNode[], ...extra, connect(d: FakeNode) { n.to.push(d); return d; } } as FakeNode;
    made.push(n); return n;
  };
  const clock = { t: 0 };
  class FakeAC {
    sampleRate = 8000; state = "suspended"; destination = node("destination");
    constructor() { contexts++; }
    get currentTime() { return clock.t; }
    createDynamicsCompressor() { return node("compressor", { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); }
    createGain() { return node("gain", { gain: param(1) }); }
    createStereoPanner() { return node("panner", { pan: param(0) }); }
    createBiquadFilter() { return node("filter", { type: "", frequency: param(), Q: param() }); }
    createDelay() { return node("delay", { delayTime: param() }); }
    createBuffer(_c: number, len: number) { const d = new Float32Array(len); return { getChannelData: () => d }; }
    createOscillator() { const o = node("osc", { type: "", frequency: param(), detune: param(), stop() {} }); o.start = (t: number) => { o.started = t; }; return o; }
    createBufferSource() { const s = node("noise", { buffer: null, stop() {} }); s.start = (t: number) => { s.started = t; }; return s; }
    resume() { this.state = "running"; }
    suspend() { this.state = "suspended"; }
  }
  const timers: (() => void)[] = [];
  const win: Record<string, unknown> = { AudioContext: FakeAC, innerWidth: 1000 };
  const out = new Function("window", "performance", "document", "setInterval", "clearInterval",
    `${SOUND_FX_PURE_SOURCE}; ${SOUND_FX_RUNTIME_SOURCE}; ${MUSIC_PURE_SOURCE}; ${LOOP_PURE_SOURCE}; ${LOOP_RUNTIME_SOURCE}; return { SND: SND, LOOPS: LOOPS };`,
  )(win, { now: () => clock.t * 1000 }, undefined, (fn: () => void) => { timers.push(fn); return timers.length; }, (id: number) => { timers[id - 1] = () => {}; }) as {
    SND: { stats: () => { ctxState: string | null } };
    LOOPS: {
      play: (l: Loop, o?: { steps?: number; id?: string; onStep?: (s: number) => void; onEnd?: (id: string) => void }) => boolean;
      stop: () => boolean; tick: () => number; setVolume: (v: number) => number; playing: () => string | null;
      stats: () => { playing: string | null; step: number; stepsQueued: number; voices: number; plays: number; stops: number; busGain: number | null };
    };
  };
  const run = (sec: number) => { const end = clock.t + sec; while (clock.t < end) { clock.t = +(clock.t + 0.025).toFixed(6); out.LOOPS.tick(); } };
  return { ...out, made, clock, timers, contexts: () => contexts, run };
}

describe("the loop player runtime the page embeds", () => {
  const peak = PRESETS.find((p) => p.id === "arena-peak")!.loop;
  it("makes nothing until play(), then uses SND's one context and limiter", () => {
    const { LOOPS, SND, made, contexts } = boot();
    expect(LOOPS.tick()).toBe(0);
    expect(contexts()).toBe(0);
    expect(LOOPS.play(peak, { id: "p", steps: 16 })).toBe(true);
    expect(contexts()).toBe(1);
    expect(SND.stats().ctxState).toBe("running");
    const comp = made.filter((n) => n.kind === "compressor");
    expect(comp.length).toBe(1);
    // the loop bus feeds SND's limiter
    expect(made.some((n) => n.kind === "gain" && n.to.includes(comp[0]!))).toBe(true);
  });
  it("plays its length, waits for the tail, then ends by itself and tells the page", () => {
    const { LOOPS, SND, run, clock } = boot();
    const ended: string[] = [], steps: number[] = [];
    LOOPS.play(peak, { id: "peak", steps: 16, onStep: (s) => steps.push(s), onEnd: (id) => ended.push(id) });
    run(16 * loopS16(peak) - 0.2);
    expect(ended).toEqual([]);
    run(0.2 + loopTail(peak) + 0.2);
    expect(ended).toEqual(["peak"]);
    expect(steps).toEqual([...Array(16).keys()]);
    expect(LOOPS.playing()).toBe(null);
    expect(SND.stats().ctxState).toBe("suspended");
    // the voices queued are exactly the loop's (Neutral: no dice)
    let want = 0; for (let s = 0; s < 16; s++) want += loopStep(peak, s, Math.random).length;
    expect(LOOPS.stats().voices).toBe(want);
    expect(clock.t).toBeGreaterThan(0);
  });
  it("steps: 0 repeats past the loop's end until stop()", () => {
    const { LOOPS, run } = boot();
    const ended: string[] = [];
    LOOPS.play(peak, { id: "r", steps: 0, onEnd: (id) => ended.push(id) });
    run(64 * loopS16(peak) + 1);
    expect(LOOPS.stats().stepsQueued).toBeGreaterThan(64);
    expect(LOOPS.playing()).toBe("r");
    expect(LOOPS.stop()).toBe(true);
    expect(ended).toEqual(["r"]);
    const q = LOOPS.stats().stepsQueued; run(1); expect(LOOPS.stats().stepsQueued).toBe(q);
  });
  it("a second play replaces the first without telling the page the first ended", () => {
    const { LOOPS } = boot();
    const ended: string[] = [];
    LOOPS.play(peak, { id: "a", onEnd: (id) => ended.push(id) });
    LOOPS.play(blank, { id: "b", onEnd: (id) => ended.push(id) });
    expect(LOOPS.playing()).toBe("b");
    expect(ended).toEqual([]);
  });
  it("the volume scales the bus; the first step is queued at once, ahead on the audio clock", () => {
    const { LOOPS, made } = boot();
    LOOPS.setVolume(0.5);
    LOOPS.play(peak, { id: "v" });
    expect(LOOPS.stats().stepsQueued).toBeGreaterThan(0);
    const starts = made.filter((n) => n.started !== undefined).map((n) => n.started!);
    expect(Math.min(...starts)).toBeGreaterThanOrEqual(0.05);
    expect(LOOPS.setVolume(2)).toBe(1);
  });
});
