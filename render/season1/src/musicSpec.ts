// The Season 1 music tool: the spec as data (render session 110; the owner's
// 2026-11-22 plan, phase 1 step 6, and 2026-12-01 point 7: "the music tool
// spec, design only, for the owner's approval before 10 Dec").
//
// DESIGN ONLY. Nothing here plays a sound or is wired into a page: per the
// owner's decision 24 (2026-11-22) the tool is built only after the owner
// approves this spec. What this file holds is the part of the spec that can
// be checked rather than described: what a loop is, its limits, the presets,
// the five save slots, what plays where, and what each size of the player
// shows. MUSIC.md is the prose; output/music-sheet.html draws it.
//
// The one claim the tests prove against the real engine: the drum machine
// and loop layers can express the arena music exactly as it plays today
// (render/src/musicFx.ts, musStep / musLayers). The arena's three intensity
// levels are presets of this model, so "make your own" starts from the
// game's own music and every loop is an edit of it, in the same procedural
// voices (owner 2026-10-03, decision 6: sound and music are code only, no
// audio files).
//
// Pure: no DOM, no WebAudio. Fenced off: nothing outside render/season1/
// imports it.

import { MUS_AT, MUS_BPM, MUS_PROG, musLayers, musStep, type MusVoice } from "../../src/musicFx.js";

/* ------------------------------------------------------------ the loop */

/** One bar of sixteenths: the drum machine's row length (the arena's own step). */
export const STEPS = 16;
/** A loop is four bars, one chord a bar (the arena's i–VI–III–VII is four). */
export const BARS = 4;

/** The drum machine's six rows, top to bottom. Kick, Snare, Hat and Shaker are
 * the arena's own drum voices (musStep), so the arena presets are exact;
 * Clap and Perc are two new procedural voices in the same style. */
export const DRUM_ROWS = ["kick", "snare", "clap", "hat", "shaker", "perc"] as const;
export type DrumRow = (typeof DRUM_ROWS)[number];
export const DRUM_NAME: Record<DrumRow, string> = { kick: "Kick", snare: "Snare", clap: "Clap", hat: "Hat", shaker: "Shaker", perc: "Perc" };
/** What each row sounds like, as the voice recipe the build will use (all synthesised: oscillators and filtered
 * noise, the same parts as musStep). The first four are copied from musStep, not re-tuned. */
export const DRUM_VOICE: Record<DrumRow, string> = {
  kick: "sine 150 Hz gliding to 44 Hz over 0.11 s, 0.32 s long (the arena's kick)",
  snare: "band-passed noise at 1.9 kHz, 0.17 s, with a 190 Hz triangle knock (the arena's snare)",
  clap: "three band-passed noise bursts at 1.2 kHz, 10 ms apart, then a 0.12 s tail (new)",
  hat: "high-passed noise above 7.5 kHz, 50 ms, a little right (the arena's hat)",
  shaker: "high-passed noise above 9 kHz, 30 ms, a little left (the arena's off-beat hat)",
  perc: "a 60 ms blip in the loop's faction voice on the chord's root, two octaves up (new)",
};

/** Tempo: the arena's 104 BPM is the default; the nudge moves it by 4. */
export const TEMPO = { min: 84, max: 132, step: 4, default: MUS_BPM } as const;
/** The groove: how late the off sixteenths land, as a share of a sixteenth. */
export const SWING = [
  { id: "straight", name: "Straight", pct: 0 },
  { id: "light", name: "Light swing", pct: 15 },
  { id: "heavy", name: "Heavy swing", pct: 30 },
] as const;
export type SwingId = (typeof SWING)[number]["id"];

/** The chord loops to pick from, all in A minor (the arena's key). MIDI triads, one chord a bar.
 * "Arena" is musFx's MUS_PROG itself. */
export const PROGRESSIONS = {
  arena: { name: "Arena", roman: "i–VI–III–VII", names: ["Am", "F", "C", "G"], chords: MUS_PROG as number[][] },
  orbit: { name: "Low orbit", roman: "i–iv–VI–v", names: ["Am", "Dm", "F", "Em"], chords: [[57, 60, 64], [50, 53, 57], [53, 57, 60], [52, 55, 59]] },
  uplink: { name: "Uplink", roman: "VI–VII–i–i", names: ["F", "G", "Am", "Am"], chords: [[53, 57, 60], [55, 59, 62], [57, 60, 64], [57, 60, 64]] },
  static: { name: "Static", roman: "i–i–VI–VII", names: ["Am", "Am", "F", "G"], chords: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]] },
} as const;
export type ProgId = keyof typeof PROGRESSIONS;

/** The arpeggio's voice: the five faction voices the arena already plays (musStep, sfxVoiceOf). */
export const VOICES = ["Cortex", "Aegis", "Swarm", "Null", "Neutral"] as const;
export type Voice = (typeof VOICES)[number];

export type Bass = "off" | "pulse" | "drive";
export type Arp = 0 | 8 | 16;

/** A loop: what one save slot holds. Small and flat on purpose (owner 2026-10-10: "fun and simple, not a full
 * sequencer"): six rows of on/off steps, four layers with a few settings each, a tempo and a groove. */
export interface Loop {
  v: 1;
  bpm: number;
  swing: SwingId;
  prog: ProgId;
  /** Each row as 16 characters, "x" on and "." off: one bar, repeated every bar. */
  drums: Record<DrumRow, string>;
  pad: boolean;
  bass: Bass;
  arp: Arp;
  voice: Voice;
  bells: boolean;
}

const row = (on: number[]) => Array.from({ length: STEPS }, (_, i) => (on.includes(i) ? "x" : ".")).join("");
const EMPTY = row([]);
export const hits = (r: string) => [...r].flatMap((c, i) => (c === "x" ? [i] : []));

/** The arena music at intensity I, as a loop: musLayers' arrangement and musStep's drum positions. */
export function arenaLoop(I: number): Loop {
  const L = musLayers(I);
  const kick = L.kick === 4 ? [0, 4, 8, 12] : L.kick === 2 ? [0, 8] : L.kick === 1 ? [0] : [];
  return {
    v: 1, bpm: MUS_BPM, swing: "straight", prog: "arena",
    drums: {
      kick: row(kick), snare: row(L.snare ? [4, 12] : []), clap: EMPTY,
      hat: row(L.hats ? [2, 6, 10, 14] : []),
      shaker: row(L.offHats ? [1, 3, 5, 7, 9, 11, 13, 15] : []),
      perc: EMPTY,
    },
    pad: L.pad, bass: L.bass, arp: L.arp, voice: "Neutral", bells: false,
  };
}

/** Where the arena's layers change (MUS_AT), as the three presets: calm, building, the peak. */
export const ARENA_LEVELS = { calm: 1, build: MUS_AT.hats!, peak: MUS_AT.snare! } as const;

/** The loop maker's starting points. Every new loop starts from one; none is blank by default (a blank grid is the
 * one preset that is). The site's menu music is a preset too ("Lobby"), so the owner's 2026-10-10 menu music is
 * this model, not a second engine. */
export const PRESETS: { id: string; name: string; line: string; loop: Loop }[] = [
  { id: "lobby", name: "Lobby", line: "The site's own music: pad, a slow bass, a soft hat", loop: { ...arenaLoop(ARENA_LEVELS.calm), bpm: 96, prog: "orbit", drums: { ...arenaLoop(1).drums, kick: EMPTY, hat: row([4, 12]) }, arp: 8, voice: "Neutral" } },
  { id: "arena-calm", name: "Arena, calm", line: "The match music at rest: pad, pulsing bass, a kick a bar", loop: arenaLoop(ARENA_LEVELS.calm) },
  { id: "arena-build", name: "Arena, building", line: "After the first hits: kick twice a bar, the arpeggio, hats", loop: arenaLoop(ARENA_LEVELS.build) },
  { id: "arena-peak", name: "Arena, peak", line: "A kill or a Mythic: four on the floor, snare, sixteenths", loop: arenaLoop(ARENA_LEVELS.peak) },
  { id: "half-time", name: "Half-time", line: "Kick on one, snare on three, open space", loop: { ...arenaLoop(1), bpm: 88, drums: { kick: row([0, 10]), snare: row([8]), clap: EMPTY, hat: row([0, 2, 4, 6, 8, 10, 12, 14]), shaker: EMPTY, perc: row([14]) }, bass: "pulse", arp: 8, voice: "Aegis" } },
  { id: "broken", name: "Broken beat", line: "Kicks off the grid, claps late: Swarm's dropped notes", loop: { ...arenaLoop(2.4), bpm: 112, swing: "light", drums: { kick: row([0, 3, 7, 10]), snare: EMPTY, clap: row([4, 13]), hat: row([2, 6, 10, 14]), shaker: row([1, 5, 9, 15]), perc: row([11]) }, arp: 16, voice: "Swarm" } },
  { id: "blank", name: "Blank", line: "Nothing on: build it from a single kick", loop: { v: 1, bpm: MUS_BPM, swing: "straight", prog: "arena", drums: { kick: EMPTY, snare: EMPTY, clap: EMPTY, hat: EMPTY, shaker: EMPTY, perc: EMPTY }, pad: false, bass: "off", arp: 0, voice: "Neutral", bells: false } },
];

/* ------------------------------------------------------------ checking a loop */

export const NAME_MAX = 24;
/** A loop as saved (compact JSON) never passes this; the server refuses a bigger one. */
export const LOOP_BYTES_MAX = 512;

export type Checked<T> = { ok: true; value: T } | { ok: false; reason: string };

/** The one check a loop passes before it is saved or played, on the page and (later) on the server, so a bad slot
 * can never reach the player. Reasons are plain words, for the owner. */
export function checkLoop(x: unknown): Checked<Loop> {
  if (!x || typeof x !== "object") return { ok: false, reason: "Not a loop." };
  const o = x as Record<string, unknown>;
  if (o.v !== 1) return { ok: false, reason: "Made by a newer version of the loop maker." };
  if (typeof o.bpm !== "number" || !Number.isInteger(o.bpm) || o.bpm < TEMPO.min || o.bpm > TEMPO.max || (o.bpm - TEMPO.min) % TEMPO.step !== 0)
    return { ok: false, reason: `Tempo must be ${TEMPO.min} to ${TEMPO.max} in steps of ${TEMPO.step}.` };
  if (!SWING.some((s) => s.id === o.swing)) return { ok: false, reason: "Unknown groove." };
  if (typeof o.prog !== "string" || !(o.prog in PROGRESSIONS)) return { ok: false, reason: "Unknown chords." };
  const d = o.drums as Record<string, unknown> | undefined;
  if (!d || typeof d !== "object") return { ok: false, reason: "No drums." };
  for (const r of DRUM_ROWS) if (typeof d[r] !== "string" || !/^[x.]{16}$/.test(d[r] as string)) return { ok: false, reason: `${DRUM_NAME[r]} needs 16 steps.` };
  if (Object.keys(d).some((k) => !(DRUM_ROWS as readonly string[]).includes(k))) return { ok: false, reason: "Unknown drum row." };
  if (typeof o.pad !== "boolean" || typeof o.bells !== "boolean") return { ok: false, reason: "Pad and bells are on or off." };
  if (o.bass !== "off" && o.bass !== "pulse" && o.bass !== "drive") return { ok: false, reason: "Bass is off, pulse or drive." };
  if (o.arp !== 0 && o.arp !== 8 && o.arp !== 16) return { ok: false, reason: "Arpeggio is off, 8ths or 16ths." };
  if (!(VOICES as readonly string[]).includes(o.voice as string)) return { ok: false, reason: "Unknown voice." };
  const known = new Set(["v", "bpm", "swing", "prog", "drums", "pad", "bass", "arp", "voice", "bells"]);
  if (Object.keys(o).some((k) => !known.has(k))) return { ok: false, reason: "Unknown setting." };
  const value = o as unknown as Loop;
  if (encodeLoop(value).length > LOOP_BYTES_MAX) return { ok: false, reason: "Too large." };
  return { ok: true, value };
}

/** A loop as saved: JSON with its keys in one order, so the same loop is the same text. */
export function encodeLoop(l: Loop): string {
  const drums = Object.fromEntries(DRUM_ROWS.map((r) => [r, l.drums[r]]));
  return JSON.stringify({ v: l.v, bpm: l.bpm, swing: l.swing, prog: l.prog, drums, pad: l.pad, bass: l.bass, arp: l.arp, voice: l.voice, bells: l.bells });
}

/** A slot's name: trimmed, one line, at most NAME_MAX characters; empty is refused. */
export function checkName(s: unknown): Checked<string> {
  if (typeof s !== "string") return { ok: false, reason: "Give it a name." };
  const t = s.replace(/\s+/g, " ").trim();
  if (!t) return { ok: false, reason: "Give it a name." };
  if ([...t].length > NAME_MAX) return { ok: false, reason: `At most ${NAME_MAX} characters.` };
  return { ok: true, value: t };
}

/* ------------------------------------------------------------ the five slots and what plays */

/** Save slots per account (the owner's "up to 5 save slots"). */
export const SLOT_COUNT = 5;
export interface Slot { n: 1 | 2 | 3 | 4 | 5; name: string; loop: Loop; savedAt: string }

/** What can play on the site's pages (Home, Agent, Results, Cards & Store). The Watch page and Full screen always
 * play the arena's adaptive music: it follows the match, and everyone watching hears the same score. */
export type Source = { kind: "lobby" } | { kind: "arena" } | { kind: "slot"; n: Slot["n"] } | { kind: "shuffle" };
export const DEFAULT_SOURCE: Source = { kind: "lobby" };

export function sourceName(s: Source, slots: (Slot | null)[]): string {
  if (s.kind === "lobby") return "Lobby";
  if (s.kind === "arena") return "Arena theme";
  if (s.kind === "shuffle") return "Shuffle my loops";
  return slots[s.n - 1]?.name ?? `Slot ${s.n} (empty)`;
}

/** A source that can't play (its slot is empty, or shuffle with no loops) falls back to Lobby, never to silence
 * and never to an error. */
export function playable(s: Source, slots: (Slot | null)[]): Source {
  if (s.kind === "slot" && !slots[s.n - 1]) return DEFAULT_SOURCE;
  if (s.kind === "shuffle" && !slots.some(Boolean)) return DEFAULT_SOURCE;
  return s;
}

/* ------------------------------------------------------------ the sizes */

export type PlayerSize = "button" | "panel" | "S" | "M" | "L" | "maker";
/** What each size of the music player shows, in order (the spec's table; the sheet draws exactly these). */
export const PLAYER_FACTS: Record<PlayerSize, string[]> = {
  button: ["the note icon", "a still three-bar level while music plays", "its name says what is playing"],
  panel: ["what is playing and where it comes from", "play / pause", "the volume", "the five slots and Lobby / Arena / Shuffle as choices", "Open the loop maker"],
  S: ["what is playing", "play / pause"],
  M: ["what is playing", "play / pause", "the five slots as choices"],
  L: ["what is playing", "play / pause", "the five slots as choices", "the drum grid of what is playing (six rows; tap a step to try it)", "tempo nudge and groove", "Open the loop maker"],
  maker: ["the transport: play, tempo, groove", "the six-row drum grid", "the chords and the four layers", "the presets", "the five slots: save, load, rename, clear", "Play on the site"],
};

/** The rows a slot's thumbnail shows (the four the arena itself plays). */
export const THUMB_ROWS: DrumRow[] = ["kick", "snare", "hat", "shaker"];

/** The phone's loop maker shows half a bar at a time, so each step stays at least TARGET_MIN px (WCAG 2.5.8). */
export const PHONE_STEPS = 8;
export const TARGET_MIN = 24;

/* ------------------------------------------------------------ the proof against the engine */

/** Which drum rows a loop plays on a sixteenth (pos 0-15). */
export function drumHits(l: Loop, pos: number): DrumRow[] {
  return DRUM_ROWS.filter((r) => l.drums[r][pos % STEPS] === "x");
}

/** musStep's voices on a step, read back as the drum rows they are (by their recipe). Used by the test that proves
 * the arena presets equal the arena music. Pitched voices (pad, bass, arpeggio, bells) are not drums. */
export function arenaDrumsAt(I: number, pos: number): DrumRow[] {
  const vs: MusVoice[] = musStep(pos, I, "Neutral", false, () => 0.5);
  const out = new Set<DrumRow>();
  for (const v of vs) {
    if (v.k === "tone" && v.type === "sine" && v.f === 150 && v.f1 === 44) out.add("kick");
    else if (v.k === "noise" && v.type === "bandpass" && v.f === 1900) out.add("snare");
    else if (v.k === "noise" && v.type === "highpass" && v.f === 7500) out.add("hat");
    else if (v.k === "noise" && v.type === "highpass" && v.f === 9000) out.add("shaker");
  }
  return DRUM_ROWS.filter((r) => out.has(r));
}

/** How many of the grid's 96 steps are on (the sheet's caption; also a sanity check for presets). */
export const stepsOn = (l: Loop) => DRUM_ROWS.reduce((n, r) => n + hits(l.drums[r]).length, 0);
