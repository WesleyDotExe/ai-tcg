// The Season 1 music tool, build part two (render session 119): the loop
// maker on the owner-approved "LM-01 Loop Machine" layout (MUSIC.md, "The loop
// maker's look: a glass instrument", owner 2026-12-02) and the top-bar Music
// panel's "Plays on the site", both in the Season 1 Home (output/home.html).
//
// What is here:
//   - MUSIC_STATE_SOURCE: the music state as plain JS (the five slots, what
//     plays on the site, saving / renaming / clearing a slot, the shuffle),
//     embedded verbatim in the page and evaluated in Node for the tests, so the
//     page and the tests run one copy (the same single-source rule as
//     musicFx.ts). Every slot read from the store passes checkName and
//     checkLoop (musicSpec's LOOP_CHECK_SOURCE, also embedded verbatim), so a
//     bad slot never reaches the player: it is dropped with a plain reason.
//   - loopMakerHtml(): the instrument's fixed parts (the case, the screen, the
//     knobs, the layer switches, the 96 drum keys, the right-hand column, the
//     grille), drawn on the server side; the page fills the changing parts.
//   - LOOP_MAKER_JS: the page's runtime (window.S1_MUSIC): the site music
//     (Lobby, the arena theme, one loop or the loops shuffled; Play / Pause is
//     the one music switch, remembered with the volume in Season 0's own
//     setting, ai-tcg.music), the Music panel, and the loop maker (a modal
//     dialog over the page: keys, knobs, switches, presets, slots, Play).
//
// Where the slots are kept: there is no Season 1 server yet (the game lane is
// off until the owner decides it), so the slots sit behind the { read, write }
// store seam the music setting already uses (window.S1_MUSIC_STORE if the site
// hands one over; else this browser's storage, one key per owner). The server
// routes the build will call instead are in MUSIC.md ("Server"). The
// prototype starts Nova with the design sheet's three loops so the slots are
// seen full; Wren starts with none.
//
// Rules it keeps (MUSIC.md): nothing plays or moves until a press (the
// playhead steps only after Play); one accent, a warm orange, inside the
// instrument only; 11 px or larger labels; every key a toggle button named
// "Kick, step 5", the keys one tab stop with the arrow keys; the knobs real
// sliders; the switches real switches; on a phone half a bar at a time.
//
// Fenced off: nothing outside render/season1/ imports it.

import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { SOUND_FX_PURE_SOURCE, SOUND_FX_RUNTIME_SOURCE } from "../../src/soundFx.js";
import { MUSIC_PURE_SOURCE } from "../../src/musicFx.js";
import { LOOP_PURE_SOURCE, LOOP_RUNTIME_SOURCE } from "./loopPlayer.js";
import { MUSIC_OWNERS } from "./musicSheet.js";
import {
  DRUM_NAME, DRUM_ROWS, LOOP_CHECK_SOURCE, NAME_MAX, PHONE_STEPS, PRESETS, PROGRESSIONS, SLOT_COUNT, STEPS, SWING, TEMPO,
  THUMB_ROWS, VOICES, checkLoop, encodeLoop, type Loop, type Slot,
} from "./musicSpec.js";

/* ------------------------------------------------------------ the state (pure, single source) */

/** The music state's plain-JS source: needs LOOP_CHECK_SOURCE before it. */
export const MUSIC_STATE_SOURCE = String.raw`
  var MS_SLOTS = ${SLOT_COUNT};
  var MS_PRESETS = ${JSON.stringify(Object.fromEntries(PRESETS.map((p) => [p.id, { name: p.name, loop: JSON.parse(encodeLoop(p.loop)) }])))};
  var MS_PROG_NAME = ${JSON.stringify(Object.fromEntries(Object.entries(PROGRESSIONS).map(([k, p]) => [k, p.name])))};
  var MS_SWING_NAME = ${JSON.stringify(Object.fromEntries(SWING.map((s) => [s.id, s.name])))};
  function msCopy(l) { return JSON.parse(encodeLoop(l)); }
  function msEmpty() { var s = []; for (var i = 0; i < MS_SLOTS; i++) s.push(null); return s; }
  // A source as the server will keep it (PATCH /api/account/settings, music.source).
  function msSourceOk(s) { return s === 'lobby' || s === 'arena' || s === 'shuffle' || /^slot:[1-5]$/.test(String(s)); }
  // msParse(raw, seed) -> { source, slots, notes }: what the store holds, every
  // slot checked (checkName, checkLoop); a slot that fails is dropped with a
  // plain note, never played. Nothing stored: the seed (the prototype's start).
  function msParse(raw, seed) {
    var p = null, notes = [];
    if (typeof raw === 'string') { try { p = JSON.parse(raw); } catch (e) { p = null; notes.push('Your saved loops could not be read, so the loop maker started fresh.'); } }
    else if (raw && typeof raw === 'object') p = raw;
    if (!p || typeof p !== 'object') p = seed || {};
    var out = { source: msSourceOk(p.source) ? p.source : 'lobby', slots: msEmpty(), notes: notes };
    var list = Array.isArray(p.slots) ? p.slots : [];
    for (var i = 0; i < MS_SLOTS; i++) {
      var s = list[i];
      if (!s) continue;
      var nm = checkName(s.name), lp = checkLoop(s.loop);
      if (!nm.ok || !lp.ok) { notes.push('Slot ' + (i + 1) + ' could not be loaded: ' + (nm.ok ? lp.reason : nm.reason) + ' It was left empty.'); continue; }
      out.slots[i] = { n: i + 1, name: nm.value, loop: msCopy(lp.value), savedAt: typeof s.savedAt === 'string' ? s.savedAt : '' };
    }
    return out;
  }
  // What the store writes (the shape GET /api/music answers).
  function msSerialize(M) { return JSON.stringify({ source: M.source, slots: M.slots }); }
  // msPlayable(source, slots): an empty slot, or Shuffle with nothing saved, falls back to Lobby (never silence).
  function msPlayable(source, slots) {
    var m = /^slot:(\d)$/.exec(source);
    if (m && !slots[Number(m[1]) - 1]) return 'lobby';
    if (source === 'shuffle' && !slots.some(Boolean)) return 'lobby';
    return msSourceOk(source) ? source : 'lobby';
  }
  function msSourceName(source, slots) {
    var m = /^slot:(\d)$/.exec(source);
    if (m) { var s = slots[Number(m[1]) - 1]; return s ? s.name : 'Slot ' + m[1] + ' (empty)'; }
    return source === 'arena' ? 'Arena theme' : source === 'shuffle' ? 'Shuffle my loops' : 'Lobby';
  }
  function msSourceFrom(source) {
    var m = /^slot:(\d)$/.exec(source);
    return m ? 'Your loop, slot ' + m[1] : source === 'arena' ? 'The match music, calm' : source === 'shuffle' ? 'Your loops, shuffled' : "The site's own music";
  }
  // msSiteLoop(source, slots, n) -> { loop, name, n }: what a source plays (n: the slot for Shuffle).
  function msSiteLoop(source, slots, n) {
    var src = msPlayable(source, slots), m = /^slot:(\d)$/.exec(src);
    if (m) { var s = slots[Number(m[1]) - 1]; return { loop: s.loop, name: s.name, n: s.n }; }
    if (src === 'shuffle') { var t = slots[(n || 1) - 1] || slots.filter(Boolean)[0]; return { loop: t.loop, name: t.name, n: t.n }; }
    if (src === 'arena') return { loop: MS_PRESETS['arena-calm'].loop, name: 'Arena theme', n: 0 };
    return { loop: MS_PRESETS.lobby.loop, name: 'Lobby', n: 0 };
  }
  // msShuffleNext(slots, last, rand): another saved loop than the last (the same one if it is the only one).
  function msShuffleNext(slots, last, rand) {
    var full = slots.filter(Boolean).map(function (s) { return s.n; });
    if (!full.length) return 0;
    var others = full.filter(function (n) { return n !== last; });
    var pick = others.length ? others : full;
    return pick[Math.floor(rand() * pick.length) % pick.length];
  }
  // msSave(M, n, name, loop, at) -> { ok, M, reason }: the one way a slot is written (name and loop checked).
  function msSave(M, n, name, loop, at) {
    if (!(n >= 1 && n <= MS_SLOTS)) return { ok: false, reason: 'No such slot.' };
    var nm = checkName(name); if (!nm.ok) return { ok: false, reason: nm.reason };
    var lp = checkLoop(loop); if (!lp.ok) return { ok: false, reason: lp.reason };
    var slots = M.slots.slice();
    slots[n - 1] = { n: n, name: nm.value, loop: msCopy(lp.value), savedAt: at };
    return { ok: true, M: { source: M.source, slots: slots, notes: [] } };
  }
  function msRename(M, n, name) {
    var s = M.slots[n - 1]; if (!s) return { ok: false, reason: 'That slot is empty.' };
    var nm = checkName(name); if (!nm.ok) return { ok: false, reason: nm.reason };
    var slots = M.slots.slice(); slots[n - 1] = { n: n, name: nm.value, loop: s.loop, savedAt: s.savedAt };
    return { ok: true, M: { source: M.source, slots: slots, notes: [] } };
  }
  // msClear(M, n) -> { M, was }: the slot emptied at once (Undo puts 'was' back). A source on it falls back by msPlayable.
  function msClear(M, n) {
    var slots = M.slots.slice(), was = slots[n - 1]; slots[n - 1] = null;
    return { M: { source: M.source, slots: slots, notes: [] }, was: was };
  }
  function msLayersLine(l) {
    var on = [];
    if (l.pad) on.push('Pad');
    if (l.bass !== 'off') on.push('Bass ' + l.bass);
    if (l.arp) on.push('Arpeggio ' + l.arp + 'ths, ' + l.voice);
    if (l.bells) on.push('Bells');
    return on.length ? on.join(' · ') : 'Drums only';
  }
  function msToggle(l, row, step) {
    var r = l.drums[row]; l.drums[row] = r.slice(0, step) + (r.charAt(step) === 'x' ? '.' : 'x') + r.slice(step + 1);
    return l.drums[row].charAt(step) === 'x';
  }
  function msTempo(bpm, steps) { var v = bpm + steps * LC_TEMPO.step; return v < LC_TEMPO.min ? LC_TEMPO.min : v > LC_TEMPO.max ? LC_TEMPO.max : v; }
  // A new slot's suggested name (one line, never over the limit).
  function msSuggest(fromName, slots) {
    var base = fromName && fromName !== 'Blank' ? 'My ' + fromName.replace(/,.*$/, '').toLowerCase() : 'My loop';
    var name = base, k = 2;
    while (slots.some(function (s) { return s && s.name === name; })) name = base + ' ' + (k++);
    return Array.from(name).slice(0, LC_NAME_MAX).join('');
  }
`;

export interface MusicState { source: string; slots: (Slot | null)[]; notes: string[] }
type Res = { ok: true; M: MusicState } | { ok: false; reason: string };
const ms = new Function(
  `${LOOP_CHECK_SOURCE}; ${MUSIC_STATE_SOURCE}; return { msParse, msSerialize, msPlayable, msSourceName, msSiteLoop, msShuffleNext, msSave, msRename, msClear, msLayersLine, msToggle, msTempo, msSuggest };`,
)() as {
  msParse: (raw: unknown, seed?: unknown) => MusicState;
  msSerialize: (M: MusicState) => string;
  msPlayable: (source: string, slots: (Slot | null)[]) => string;
  msSourceName: (source: string, slots: (Slot | null)[]) => string;
  msSiteLoop: (source: string, slots: (Slot | null)[], n?: number) => { loop: Loop; name: string; n: number };
  msShuffleNext: (slots: (Slot | null)[], last: number, rand: () => number) => number;
  msSave: (M: MusicState, n: number, name: unknown, loop: unknown, at: string) => Res;
  msRename: (M: MusicState, n: number, name: unknown) => Res;
  msClear: (M: MusicState, n: number) => { M: MusicState; was: Slot | null };
  msLayersLine: (l: Loop) => string;
  msToggle: (l: Loop, row: string, step: number) => boolean;
  msTempo: (bpm: number, steps: number) => number;
  msSuggest: (fromName: string, slots: (Slot | null)[]) => string;
};
export const { msParse, msSerialize, msPlayable, msSourceName, msSiteLoop, msShuffleNext, msSave, msRename, msClear, msLayersLine, msToggle, msTempo, msSuggest } = ms;

/** Each prototype owner's start (MUSIC_OWNERS, the design sheet's): what the store holds before anything is saved. */
// The seed's own check runs on the call, not at load: musicSheet.ts (which holds MUSIC_OWNERS) reaches this module
// through homeMockupB.ts, so a load-time call ran before MUSIC_OWNERS existed and `buildMusicSheet.ts` crashed (render 127).
export function musicSeed(): Record<string, { source: string; slots: (Slot | null)[] }> {
  const seed = Object.fromEntries(MUSIC_OWNERS.map((o) => [o.id, {
    source: o.source.kind === "slot" ? `slot:${o.source.n}` : o.source.kind,
    slots: o.slots.map((s) => (s ? { ...s, loop: JSON.parse(encodeLoop(s.loop)) as Loop } : null)),
  }]));
  for (const [id, s] of Object.entries(seed)) for (const x of s.slots) if (x && !checkLoop(x.loop).ok) throw new Error(`seed ${id}: slot ${x.n} is not a loop`);
  return seed;
}

/* ------------------------------------------------------------ the instrument (fixed parts) */

const svg = (d: string, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLAY_I = '<path class="ip" d="M7 5v14l12-7z" fill="currentColor" stroke="none"/><path class="iz" d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" stroke="none"/>';

function knob(id: "tempo" | "groove", name: string) {
  // A round face with a pointer that works as a slider (role="slider"): drag up or right, the arrow keys, Page Up /
  // Down, Home / End. On a phone a tap opens a plain slider under it.
  return `<div class="lm-kn" data-knob="${id}"><span class="lm-kl" id="lm-kl-${id}">${name}</span>` +
    `<div class="lm-knob" role="slider" tabindex="0" id="lm-${id}" aria-labelledby="lm-kl-${id}" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0">` +
    `<span class="lm-ring" aria-hidden="true"></span><span class="lm-face" aria-hidden="true"><i class="lm-ptr"></i></span></div>` +
    `<span class="lm-kv" data-kv="${id}" aria-hidden="true"></span>` +
    `<input class="lm-kr" type="range" data-kr="${id}" hidden tabindex="-1" aria-hidden="true"></div>`;
}

function radios(id: string, name: string, opts: { v: string; label: string; dot?: string }[], cls = "") {
  return `<div class="lm-rg${cls}" role="radiogroup" aria-labelledby="lm-l-${id}" data-rg="${id}"><span class="lm-sl" id="lm-l-${id}">${name}</span><span class="lm-ro">` +
    opts.map((o) => `<button type="button" role="radio" class="lm-r" data-v="${esc(o.v)}" aria-checked="false" tabindex="-1">${o.dot ? `<i class="lm-dot" style="--vc:${o.dot}" aria-hidden="true"></i>` : ""}${esc(o.label)}</button>`).join("") +
    `</span></div>`;
}

const toggle = (id: string, name: string) =>
  `<div class="lm-sw"><span class="lm-sl" id="lm-l-${id}">${name}</span><button type="button" role="switch" class="lm-tg" data-sw="${id}" aria-checked="false" aria-labelledby="lm-l-${id}"><i class="lm-led" aria-hidden="true"></i><span class="lm-tgt" aria-hidden="true">Off</span></button></div>`;

/** The loop maker's fixed parts. The page (LOOP_MAKER_JS) fills the screen, the keys' states, the slots. */
export function loopMakerHtml(): string {
  const keys = DRUM_ROWS.map((r) => `<div class="lm-row" data-row="${r}"><span class="lm-rn" aria-hidden="true">${DRUM_NAME[r]}</span>` +
    Array.from({ length: STEPS }, (_, s) => `<button type="button" class="lm-k${s % 4 === 0 ? " beat" : ""} h${s < PHONE_STEPS ? 0 : 1}" data-r="${r}" data-s="${s}" aria-pressed="false" aria-label="${DRUM_NAME[r]}, step ${s + 1}" tabindex="-1"></button>`).join("") +
    `</div>`).join("");
  const nums = `<div class="lm-row lm-nums" aria-hidden="true"><span class="lm-rn"></span>${Array.from({ length: STEPS }, (_, s) => `<span class="lm-n h${s < PHONE_STEPS ? 0 : 1}${s % 4 === 0 ? " beat" : ""}">${s + 1}</span>`).join("")}</div>`;
  const bar = Array.from({ length: STEPS }, (_, s) => `<i class="h${s < PHONE_STEPS ? 0 : 1}${s % 4 === 0 ? " beat" : ""}" data-pos="${s}"></i>`).join("");
  return `<div class="lm-back" id="lm" hidden><section class="lm" role="dialog" aria-modal="true" aria-labelledby="lm-t" aria-describedby="lm-d">` +
    `<p class="vh" id="lm-d">Make a loop on six rows of drum keys over the game's chords, and keep it in one of five slots.</p>` +
    `<button type="button" class="lm-x" data-lm="close" aria-label="Close the loop maker">${svg('<path d="M6 6l12 12M18 6L6 18"/>', 16)}<span>Close</span></button>` +
    `<div class="lm-case">` +
    // Left: the model name and the two knobs.
    `<div class="lm-left"><p class="lm-badge"><b id="lm-t">LM-01</b><span>Loop Machine</span></p>${knob("tempo", "Tempo")}${knob("groove", "Groove")}</div>` +
    // The backlit screen across the top: readouts, the position bar, the layers, the status line.
    `<div class="lm-screen" data-part="screen"><div class="lm-s1"><span class="lm-sname" data-scr="name"></span><span class="lm-sstate" data-scr="state"></span></div>` +
    `<div class="lm-s2"><span class="lm-big" data-scr="bpm"></span><span class="lm-sv" data-scr="groove"></span><span class="lm-chords" data-scr="chords"></span></div>` +
    `<div class="lm-pos" aria-hidden="true" data-scr="pos">${bar}</div>` +
    `<div class="lm-s3"><span data-scr="layers"></span></div>` +
    `<div class="lm-msg" role="status" aria-live="polite"><span data-scr="msg"></span><button type="button" class="lm-undo" data-lm="undo" hidden>Undo</button></div></div>` +
    // Beside the screen: the music layers as hardware switches and selectors.
    `<div class="lm-layers" data-part="layers">${toggle("pad", "Pad")}${toggle("bells", "Bells")}` +
    radios("bass", "Bass", [{ v: "off", label: "Off" }, { v: "pulse", label: "Pulse" }, { v: "drive", label: "Drive" }]) +
    radios("arp", "Arpeggio", [{ v: "0", label: "Off" }, { v: "8", label: "8ths" }, { v: "16", label: "16ths" }]) +
    radios("prog", "Chords", Object.entries(PROGRESSIONS).map(([k, p]) => ({ v: k, label: p.name })), " wide") +
    radios("voice", "Voice", VOICES.map((v) => ({ v, label: v, dot: FACTION_HEX[v] })), " wide") + `</div>` +
    // Under the screen: the six rows of drum keys on the case.
    `<div class="lm-keys" data-part="keys"><div class="lm-kh"><span class="lm-sl">Drums <span class="lm-sub">one bar, repeated</span></span>` +
    `<span class="lm-half" role="radiogroup" aria-label="Which half of the bar"><button type="button" role="radio" class="lm-r" data-half="0" aria-checked="true">Steps 1–8</button><button type="button" role="radio" class="lm-r" data-half="1" aria-checked="false">Steps 9–16</button></span></div>` +
    `<div class="lm-grid" role="group" aria-label="Drum keys" aria-describedby="lm-kd" data-half="0">${keys}${nums}</div>` +
    `<p class="vh" id="lm-kd">Arrow keys move between steps; Space or Enter turns a step on or off.</p></div>` +
    // Right of the keys: Play, the five slots, Play this loop on the site, Presets.
    `<div class="lm-side" data-part="side"><div class="lm-tr"><button type="button" class="lm-play" data-lm="play" aria-pressed="false">${svg(PLAY_I, 18)}<span>Play</span></button>` +
    `<div class="lm-pw"><button type="button" class="lm-btn" data-lm="presets" aria-haspopup="menu" aria-expanded="false" aria-controls="lm-pm">Presets</button>` +
    `<div class="lm-menu" id="lm-pm" role="menu" aria-label="Presets" hidden>${PRESETS.map((p) => `<button type="button" role="menuitem" tabindex="-1" data-preset="${p.id}"><b>${esc(p.name)}</b><span>${esc(p.line)}</span></button>`).join("")}</div></div></div>` +
    `<p class="lm-sl lm-slh">Save slots <span class="lm-sub">${SLOT_COUNT} on your account</span></p><ol class="lm-slots" data-part="slots" aria-label="Save slots"></ol>` +
    `<div class="lm-site"><button type="button" role="switch" class="lm-tg" data-lm="site" aria-checked="false" aria-describedby="lm-sited"><i class="lm-led" aria-hidden="true"></i><span>Play this loop on the site</span></button><p class="lm-sub" id="lm-sited"></p></div></div>` +
    `<div class="lm-grille" aria-hidden="true"></div>` +
    `</div></section></div>`;
}

/* ------------------------------------------------------------ the look */

export const LOOP_MAKER_CSS = `
/* The Music panel (top bar): what plays, Play / Pause, the volume, "Plays on the site" (render session 119). */
.mpop { width: 360px; background: #f3f4fc; }
:root[data-theme="dark"] .mpop { background: #171c44; }
.mpop .mnow { display: flex; align-items: center; gap: 10px; }
.mpop .mnow b { display: block; font-size: 15px; }
.mlvl { display: inline-flex; align-items: flex-end; gap: 2px; width: 18px; height: 16px; flex: none; }
.mlvl i { display: block; width: 4px; border-radius: 1px; background: var(--edge); height: 4px; }
.mlvl.on i { background: var(--accent); } .mlvl.on i:nth-child(1) { height: 9px; } .mlvl.on i:nth-child(2) { height: 15px; } .mlvl.on i:nth-child(3) { height: 6px; }
.mpop .mrow { display: flex; align-items: center; gap: 12px; }
.mpop .mrow label { display: flex; align-items: center; gap: 8px; flex: 1; font-size: 12.5px; color: var(--muted); }
.mpop .mrow input[type=range] { flex: 1; min-width: 0; height: 24px; margin: 0; accent-color: var(--accent); }
.mpop .mlab { margin: 2px 0 -2px; font: 700 12.5px var(--sans); }
.mchips { display: flex; flex-wrap: wrap; gap: 6px; }
.mchips button { min-height: 30px; display: inline-flex; align-items: center; gap: 5px; border: 0; border-radius: 999px; padding: 4px 11px; font: 700 12.5px var(--sans); cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.mchips button[aria-checked="true"] { background: color-mix(in srgb, var(--accent) 74%, #000); color: #fff; box-shadow: none; } /* render 120: deepened, as the tile's, so white holds 4.5:1 (was 4.4:1 light, 3.2:1 dark) */
.mchips button:disabled { color: var(--muted); cursor: default; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--edge) 50%, transparent); }
.mchips .sn { font: 700 11px var(--sans); min-width: 16px; height: 16px; border-radius: 999px; display: inline-grid; place-items: center; background: color-mix(in srgb, var(--ink) 12%, transparent); }
.mchips button[aria-checked="true"] .sn { background: rgba(255,255,255,.25); }
.mpop .fine { font-size: 12px; }
.mpop .btn:focus-visible, .mchips button:focus-visible, .mpop input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.tbb.mus { position: relative; }
.tbb.mus[data-state="ready"] { box-shadow: inset 0 0 0 2px var(--accent); }
.tbb.mus .moff { position: absolute; left: 50%; top: 50%; width: 22px; height: 2px; background: currentColor; transform: translate(-50%, -50%) rotate(-40deg); border-radius: 2px; box-shadow: 0 0 0 1.5px var(--soft); }

/* The loop maker: one glass instrument, the LM-01 (owner 2026-12-02). One accent inside it, a warm orange, measured:
   light #d9600a (the dark ink on it 4.9:1; an on key against an off key 3:1 or more), dark #ff8a2a (7.8:1). */
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.lm-back { position: fixed; inset: 0; z-index: 80; display: flex; align-items: flex-start; justify-content: center; overflow: auto; padding: 36px 24px; background: rgba(16,20,52,.34); }
.lm-back[hidden] { display: none; }
.lm { --lm: #d9600a; --lm-ink: #1c1206; --lm-scr: #dfe9d4; --lm-scr-ink: #17240f; --lm-scr-dim: #3f5236; --lm-key: rgba(255,255,255,.72); --lm-beat: rgba(255,255,255,.96); --lm-case: color-mix(in srgb, var(--glass) 34%, #f4f6ff);
  position: relative; width: min(1240px, 100%); border-radius: 32px; padding: 60px 24px 0; color: var(--ink);
  /* Owner 2026-12-02 (render 119 call 5): more frosted, so the Home's tiles don't show through and the case reads as
     one solid glass object, still glass: the case 34% glass (was 70%) over its tint, the blur 64 px (was 34). */
  background: var(--lm-case); backdrop-filter: blur(64px) saturate(160%); -webkit-backdrop-filter: blur(64px) saturate(160%);
  box-shadow: 0 30px 80px rgba(20,20,80,.36), inset 0 0 0 1px var(--glass-edge), inset 0 2px 0 rgba(255,255,255,.9), inset 0 -14px 30px rgba(80,90,160,.10); }
:root[data-theme="dark"] .lm { --lm: #ff8a2a; --lm-scr: #26321f; --lm-scr-ink: #def3cc; --lm-scr-dim: #a8c296; --lm-key: rgba(255,255,255,.08); --lm-beat: rgba(255,255,255,.16); --lm-case: color-mix(in srgb, var(--glass) 30%, #0c1030);
  box-shadow: 0 30px 80px rgba(0,0,0,.55), inset 0 0 0 1px var(--glass-edge), inset 0 2px 0 rgba(255,255,255,.16), inset 0 -14px 30px rgba(0,0,0,.22); }
.lm button { font-family: var(--sans); color: inherit; }
.lm :focus-visible { outline: 2.5px solid var(--accent); outline-offset: 2px; }
.lm-x { position: absolute; right: 18px; top: 16px; z-index: 2; display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 12px; border: 0; border-radius: 999px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); font: 700 13px var(--sans); cursor: pointer; }
.lm-case { display: grid; grid-template-columns: 150px minmax(0, 1fr) 330px; grid-template-rows: auto auto 1fr auto; grid-template-areas: "left screen layers" "left keys layers" "left keys side" "grille grille grille"; gap: 18px 22px; }
.lm-left { grid-area: left; display: flex; flex-direction: column; align-items: center; gap: 18px; padding-top: 2px; }
.lm-badge { margin: 0; align-self: stretch; display: flex; flex-direction: column; gap: 1px; padding: 8px 10px; border-radius: 10px; box-shadow: inset 0 0 0 1.5px var(--edge); }
.lm-badge b { font: 700 18px/1 var(--sans); letter-spacing: .06em; }
.lm-badge span { font: 700 11px var(--sans); letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
.lm-kn { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.lm-kl, .lm-sl { font: 700 12px var(--sans); }
.lm-sub { font-weight: 400; color: var(--muted); font-size: 12px; }
.lm-knob { position: relative; width: 76px; height: 76px; border-radius: 50%; cursor: grab; touch-action: none; }
.lm-ring { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 225deg, color-mix(in srgb, var(--ink) 62%, transparent) 0 var(--arc, 0deg), color-mix(in srgb, var(--ink) 18%, transparent) var(--arc, 0deg) 270deg, transparent 270deg); -webkit-mask: radial-gradient(circle, transparent 33px, #000 34px); mask: radial-gradient(circle, transparent 33px, #000 34px); }
.lm-face { position: absolute; inset: 8px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, rgba(255,255,255,.95), rgba(225,230,245,.85) 55%, rgba(190,198,224,.9)); box-shadow: 0 4px 10px rgba(30,30,90,.25), inset 0 0 0 1.5px var(--edge); transform: rotate(var(--rot, -135deg)); }
:root[data-theme="dark"] .lm-face { background: radial-gradient(circle at 35% 30%, #59608a, #2c3158 60%, #1c2046); }
.lm-ptr { position: absolute; left: 50%; top: 5px; width: 4px; height: 20px; margin-left: -2px; border-radius: 2px; background: var(--lm); box-shadow: 0 0 0 1.5px var(--lm-ink); }
.lm-kv { font: 700 12px var(--sans); font-variant-numeric: tabular-nums; color: var(--muted); }
.lm-kr { width: 120px; height: 24px; margin: 0; accent-color: var(--lm); }
/* The screen: one pale tint lit from behind (a still inner glow), the readouts in its own ink. */
.lm-screen { grid-area: screen; align-self: start; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 12px 16px; border-radius: 16px; background: var(--lm-scr); color: var(--lm-scr-ink);
  box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--lm-scr-ink) 55%, transparent), inset 0 0 26px rgba(255,255,240,.55), inset 0 2px 6px rgba(0,0,0,.18); font-variant-numeric: tabular-nums; }
:root[data-theme="dark"] .lm-screen { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--lm-scr-ink) 40%, transparent), inset 0 0 26px rgba(160,220,130,.10), inset 0 2px 6px rgba(0,0,0,.4); }
.lm-s1, .lm-s2, .lm-s3 { display: flex; align-items: baseline; gap: 14px; min-width: 0; }
.lm-sname { font: 700 14px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.lm-sstate { margin-left: auto; font: 700 12px var(--sans); white-space: nowrap; }
.lm-big { font: 700 30px/1 var(--sans); letter-spacing: -.01em; }
.lm-sv { font: 700 14px var(--sans); }
.lm-chords { margin-left: auto; display: inline-flex; gap: 4px; }
.lm-chords i { font: 700 13px var(--sans); font-style: normal; padding: 2px 7px; border-radius: 6px; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--lm-scr-ink) 45%, transparent); }
.lm-chords i.on { background: var(--lm-scr-ink); color: var(--lm-scr); }
.lm-pos { display: grid; grid-template-columns: repeat(16, 1fr); gap: 4px; }
.lm-pos i { height: 8px; border-radius: 2px; background: color-mix(in srgb, var(--lm-scr-ink) 16%, transparent); }
.lm-pos i.beat { background: color-mix(in srgb, var(--lm-scr-ink) 34%, transparent); }
.lm-pos i.on { background: var(--lm); box-shadow: 0 0 0 1.5px var(--lm-scr-ink); }
.lm-s3 { font: 400 12.5px var(--sans); color: var(--lm-scr-dim); }
.lm-s3 span { color: var(--lm-scr-ink); }
.lm-msg { display: flex; align-items: center; gap: 10px; min-height: 26px; font: 700 12.5px var(--sans); }
.lm-undo { min-height: 26px; padding: 0 10px; border: 0; border-radius: 7px; background: transparent; box-shadow: inset 0 0 0 1.5px var(--lm-scr-ink); color: var(--lm-scr-ink) !important; font: 700 12px var(--sans); cursor: pointer; }
.lm-undo[hidden] { display: none; }
/* The layer switches beside the screen. */
.lm-layers { grid-area: layers; display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; align-content: start; }
.lm-sw, .lm-rg { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.lm-rg.wide { grid-column: 1 / -1; }
.lm-ro { display: flex; flex-wrap: wrap; gap: 4px; }
.lm-rg[data-rg="voice"] .lm-r { padding: 0 6px; gap: 4px; } .lm-rg[data-rg="voice"] .lm-ro { gap: 3px; }
.lm-r { min-height: 28px; padding: 0 8px; border: 0; border-radius: 8px; display: inline-flex; align-items: center; gap: 5px; font: 700 12px var(--sans); cursor: pointer; background: var(--lm-key); box-shadow: inset 0 0 0 1.5px var(--edge), 0 2px 0 color-mix(in srgb, var(--ink) 22%, transparent); }
.lm-r[aria-checked="true"] { background: var(--lm-scr); color: var(--lm-scr-ink) !important; box-shadow: inset 0 0 0 2px var(--lm-scr-ink); transform: translateY(1px); }
.lm-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--vc); box-shadow: 0 0 0 1px rgba(0,0,0,.35); }
.lm-tg { align-self: flex-start; min-height: 30px; display: inline-flex; align-items: center; gap: 8px; padding: 0 12px 0 10px; border: 0; border-radius: 9px; cursor: pointer; font: 700 12.5px var(--sans); background: var(--lm-key); box-shadow: inset 0 0 0 1.5px var(--edge), 0 2px 0 color-mix(in srgb, var(--ink) 22%, transparent); }
.lm-led { width: 10px; height: 10px; border-radius: 50%; background: transparent; box-shadow: inset 0 0 0 1.5px var(--edge); flex: none; }
.lm-tg[aria-checked="true"] .lm-led { background: var(--lm-scr-ink); box-shadow: 0 0 0 2px var(--lm-scr), 0 0 0 3px var(--lm-scr-ink); }
.lm-tg[aria-checked="true"] { transform: translateY(1px); box-shadow: inset 0 0 0 1.5px var(--edge); }
.lm-tg:disabled { cursor: default; color: var(--muted); background: transparent; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--edge) 50%, transparent); }
.lm-tg:disabled .lm-led { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--edge) 50%, transparent); }
/* The drum keys on the case, under the screen. */
.lm-keys { grid-area: keys; align-self: start; min-width: 0; width: 100%; max-width: 860px; justify-self: center; display: flex; flex-direction: column; gap: 8px; }
.lm-kh { display: flex; align-items: center; gap: 12px; }
.lm-half { display: none; gap: 4px; margin-left: auto; }
.lm-grid { display: flex; flex-direction: column; gap: 7px; }
.lm-row { display: grid; grid-template-columns: 58px repeat(16, minmax(0, 1fr)); gap: 7px; align-items: center; }
.lm-row > :nth-child(5n+1):not(:first-child) { margin-left: 0; }
.lm-rn { font: 700 12px var(--sans); }
.lm-k { position: relative; aspect-ratio: 1; min-width: 0; padding: 0; border: 0; border-radius: 8px; cursor: pointer; background: var(--lm-key);
  box-shadow: inset 0 0 0 1.5px var(--edge), 0 3px 0 color-mix(in srgb, var(--ink) 26%, transparent), inset 0 1px 0 rgba(255,255,255,.7); }
.lm-k.beat { background: var(--lm-beat); }
.lm-k[aria-pressed="true"] { background: var(--lm); transform: translateY(2px); box-shadow: inset 0 0 0 1.5px var(--lm-ink), 0 1px 0 color-mix(in srgb, var(--ink) 26%, transparent), inset 0 3px 6px rgba(0,0,0,.28); }
/* An on key is lit and filled, and carries a dark bar: never colour alone. */
.lm-k[aria-pressed="true"]::after { content: ""; position: absolute; left: 30%; right: 30%; top: 22%; height: 3px; border-radius: 2px; background: var(--lm-ink); }
.lm-k.ph { outline: 2.5px solid var(--lm-scr-ink); outline-offset: 2px; }
:root[data-theme="dark"] .lm-k.ph { outline-color: var(--lm-scr-ink); }
.lm-k:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; z-index: 1; }
.lm-nums { margin-top: -2px; }
.lm-n { text-align: center; font: 400 11px var(--sans); color: var(--muted); }
.lm-n:not(.beat) { visibility: hidden; }
/* Right of the keys: Play, Presets, the slots, "Play this loop on the site". */
.lm-side { grid-area: side; align-self: start; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.lm-tr { display: flex; gap: 8px; align-items: stretch; }
.lm-play { flex: 1; min-height: 46px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 0; border-radius: 14px; cursor: pointer; font: 700 15px var(--sans); background: var(--lm); color: var(--lm-ink) !important;
  box-shadow: inset 0 0 0 1.5px var(--lm-ink), 0 3px 0 color-mix(in srgb, var(--lm-ink) 60%, transparent), inset 0 1px 0 rgba(255,255,255,.45); }
.lm-play .iz { display: none; } .lm-play[aria-pressed="true"] .ip { display: none; } .lm-play[aria-pressed="true"] .iz { display: inline; }
.lm-play[aria-pressed="true"] { transform: translateY(2px); box-shadow: inset 0 0 0 1.5px var(--lm-ink), inset 0 3px 6px rgba(0,0,0,.25); }
.lm-pw { position: relative; display: flex; }
.lm-btn { min-height: 32px; padding: 0 12px; border: 0; border-radius: 10px; cursor: pointer; font: 700 12.5px var(--sans); background: var(--lm-key); box-shadow: inset 0 0 0 1.5px var(--edge), 0 2px 0 color-mix(in srgb, var(--ink) 22%, transparent); white-space: nowrap; }
.lm-btn[aria-expanded="true"] { box-shadow: inset 0 0 0 2px var(--ink); }
.lm-menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 5; width: 300px; display: flex; flex-direction: column; padding: 6px; border-radius: 14px; background: var(--lm-case); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); box-shadow: 0 14px 34px rgba(20,20,80,.3), inset 0 0 0 1px var(--glass-edge); }
:root[data-theme="dark"] .lm-menu { background: color-mix(in srgb, var(--glass) 40%, #0c1030); }
.lm-menu[hidden] { display: none; }
.lm-menu button { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; text-align: left; padding: 7px 10px; border: 0; border-radius: 9px; background: none; cursor: pointer; }
.lm-menu button:hover, .lm-menu button:focus-visible { background: var(--soft); outline-offset: -2px; }
.lm-menu b { font: 700 13px var(--sans); } .lm-menu span { font: 400 12px/1.35 var(--sans); color: var(--muted); }
.lm-slh { margin: 4px 0 0; }
.lm-slots { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.lm-slot { position: relative; display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; grid-template-areas: "n name act" "n meta act"; gap: 1px 8px; align-items: center; padding: 7px 8px 7px 8px; border-radius: 12px; background: color-mix(in srgb, var(--lm-key) 70%, transparent); box-shadow: inset 0 0 0 1px var(--glass-edge); }
.lm-slot.cur { box-shadow: inset 0 0 0 2px var(--ink); }
.lm-slot .sn { grid-area: n; align-self: start; margin-top: 2px; width: 22px; height: 22px; border-radius: 6px; display: grid; place-items: center; font: 700 12px var(--sans); box-shadow: inset 0 0 0 1.5px var(--edge); }
.lm-slot .nm { grid-area: name; font: 700 13px var(--sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lm-slot .mt { grid-area: meta; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font: 400 12px var(--sans); color: var(--muted); }
.lm-slot.empty .nm { color: var(--muted); }
.lm-slot .act { grid-area: act; display: flex; gap: 4px; }
.lm-slot .act .lm-btn { min-height: 30px; padding: 0 10px; }
.lm-slot .tag { font: 700 11px var(--sans); padding: 1px 6px; border-radius: 999px; color: var(--ink); box-shadow: inset 0 0 0 1.2px var(--edge); }
.lm-thumb { flex: none; }
.lm-thumb .t0 { fill: color-mix(in srgb, var(--ink) 9%, transparent); } .lm-thumb rect:not(.t0) { fill: var(--ink); }
.lm-sm { position: absolute; right: 6px; top: calc(100% - 4px); z-index: 4; display: flex; flex-direction: column; padding: 5px; border-radius: 12px; background: var(--lm-case); backdrop-filter: blur(24px); -webkit-backdrop-filter: blur(24px); box-shadow: 0 12px 30px rgba(20,20,80,.3), inset 0 0 0 1px var(--glass-edge); }
:root[data-theme="dark"] .lm-sm { background: color-mix(in srgb, var(--glass) 40%, #0c1030); }
.lm-sm button { min-height: 30px; padding: 0 12px; border: 0; border-radius: 8px; background: none; text-align: left; font: 700 12.5px var(--sans); cursor: pointer; }
.lm-sm button:hover, .lm-sm button:focus-visible { background: var(--soft); outline-offset: -2px; }
.lm-form { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 6px; }
.lm-form label { font: 700 12px var(--sans); }
.lm-form input { flex: 1; min-width: 120px; min-height: 30px; padding: 0 9px; border: 0; border-radius: 8px; font: 400 13px var(--sans); color: var(--ink); background: var(--lm-beat); box-shadow: inset 0 0 0 1.5px var(--edge); }
.lm-form input[aria-invalid="true"] { box-shadow: inset 0 0 0 2px var(--live); }
.lm-form .err { flex-basis: 100%; margin: 0; font: 700 12px var(--sans); color: color-mix(in srgb, var(--live) 70%, var(--ink)); }
.lm-form .lm-ok { background: var(--ink); color: var(--lm-case) !important; box-shadow: none; }
:root[data-theme="dark"] .lm-form .lm-ok { color: #10142e !important; }
.lm-site { display: flex; flex-direction: column; gap: 4px; margin-top: 2px; }
.lm-site p { margin: 0; line-height: 1.4; }
/* The grille: evenly spaced lines along the bottom edge, the case's one decoration. Static. */
.lm-grille { grid-area: grille; height: 30px; margin: 0 -24px; border-radius: 0 0 32px 32px; border-top: 1px solid var(--glass-edge);
  background: repeating-linear-gradient(90deg, transparent 0 9px, color-mix(in srgb, var(--ink) 20%, transparent) 9px 12px) center / calc(100% - 140px) 12px no-repeat; }
body.lm-open { overflow: hidden; }
/* Narrower desktops: the right column moves under the keys. */
@media (max-width: 1180px) {
  .lm-case { grid-template-columns: 230px minmax(0, 1fr); grid-template-rows: none; grid-template-areas: "screen screen" "left layers" "keys keys" "side side" "grille grille"; }
  .lm-layers { grid-template-columns: repeat(4, max-content); } .lm-rg.wide { grid-column: span 2; }
  .lm-left { flex-direction: row; flex-wrap: wrap; align-items: flex-start; justify-content: space-around; gap: 12px; }
  .lm-left .lm-badge { flex-basis: 100%; }
  .lm-side { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 18px; }
  .lm-side .lm-tr, .lm-side .lm-site { grid-column: 1; } .lm-side .lm-slh { grid-column: 2; grid-row: 1; } .lm-side .lm-slots { grid-column: 2; grid-row: 2 / span 3; }
}
/* A phone: the same pieces stacked in order; the keys half a bar at a time, each 34 px or more. */
@media (max-width: 720px) {
  .lm-back { padding: 8px; }
  .lm { padding: 54px 12px 0; border-radius: 24px; }
  .lm-layers { grid-template-columns: 1fr 1fr; } .lm-rg.wide { grid-column: 1 / -1; }
  .lm-x { right: 10px; top: 10px; }
  .lm-case { grid-template-columns: minmax(0, 1fr); grid-template-rows: none; grid-template-areas: "left" "screen" "layers" "keys" "side" "grille"; gap: 14px; }
  .lm-left { flex-direction: row; flex-wrap: wrap; justify-content: space-around; gap: 10px; }
  .lm-left .lm-badge { flex-basis: auto; align-self: flex-start; margin-right: auto; }
  .lm-knob { width: 64px; height: 64px; } .lm-ring { -webkit-mask: radial-gradient(circle, transparent 27px, #000 28px); mask: radial-gradient(circle, transparent 27px, #000 28px); } .lm-face { inset: 7px; } .lm-ptr { height: 16px; }
  .lm-big { font-size: 24px; } .lm-s2 { flex-wrap: wrap; row-gap: 4px; } .lm-chords { margin-left: 0; }
  .lm-half { display: inline-flex; }
  .lm-row { grid-template-columns: 46px repeat(8, minmax(0, 1fr)); gap: 3px; }
  .lm-rn { font-size: 11px; }
  .lm-grid[data-half="0"] .h1, .lm-grid[data-half="1"] .h0 { display: none; }
  .lm-k { min-width: 34px; }
  .lm-side { display: flex; }
  .lm-grille { margin: 0 -12px; border-radius: 0 0 24px 24px; background-size: calc(100% - 60px) 10px; }
}
@media (prefers-reduced-motion: reduce) { .lm-k, .lm-play, .lm-r, .lm-tg { transition: none; } }
`;

/* ------------------------------------------------------------ the page's runtime */

/** The page's data: the presets, each owner's start, the names the runtime shows. */
export function loopMakerData() {
  return {
    presets: PRESETS.map((p) => ({ id: p.id, name: p.name })),
    progs: Object.fromEntries(Object.entries(PROGRESSIONS).map(([k, p]) => [k, { name: p.name, names: p.names }])),
    swing: SWING.map((s) => ({ id: s.id, name: s.name })),
    tempo: TEMPO,
    rows: DRUM_ROWS,
    rowNames: DRUM_NAME,
    thumbRows: THUMB_ROWS,
    phoneSteps: PHONE_STEPS,
    seed: musicSeed(),
  };
}

/** Every sound source the page needs, in order (soundFx, musicFx, the loop player, the check, the state). */
export const LOOP_MAKER_SOURCES = [SOUND_FX_PURE_SOURCE, SOUND_FX_RUNTIME_SOURCE, MUSIC_PURE_SOURCE, LOOP_PURE_SOURCE, LOOP_RUNTIME_SOURCE, LOOP_CHECK_SOURCE, MUSIC_STATE_SOURCE].join("\n");

export const LOOP_MAKER_JS = String.raw`
window.S1_MUSIC = (function () {
  var D = window.__LM, owner = 'nova', M = null, store = null;
  var PHONE = '(max-width: 720px)';
  function phone() { return matchMedia(PHONE).matches; }
  function E_(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* ---------------------------------------------------- the stores (the { read, write } seam) */
  // The slots: the site's store if it hands one over (window.S1_MUSIC_STORE(owner)), else this browser's, one key an
  // owner. Storage can be missing or throw (a private window): then nothing is remembered, and nothing breaks.
  function localStore(key) {
    return { read: function () { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
      write: function (v) { try { window.localStorage.setItem(key, v); } catch (e) { /* not remembered */ } } };
  }
  function storeFor(o) { return (window.S1_MUSIC_STORE && window.S1_MUSIC_STORE(o)) || localStore('ai-tcg.s1.music.' + o); }
  // The one music setting (Season 0's: on / off and the volume, ai-tcg.music).
  var prefStore = (window.S1_MUSIC_PREF) || localStore(MUS_PREF_KEY);
  var pref = musPrefParse(prefStore.read());
  function savePref() { prefStore.write(musPrefSerialize(pref)); }
  function load(o) {
    owner = o; store = storeFor(o);
    M = msParse(store.read(), D.seed[o] || { source: 'lobby', slots: [] });
  }
  function persist() { store.write(msSerialize(M)); }
  /* ---------------------------------------------------- the site music */
  // S.cur is the loop the site plays (or would): this page's own copy, so the Music tile's tries (render 120: steps,
  // tempo, groove at L) change what plays at once and never a slot. It follows what the source plays: a new source,
  // the next shuffled loop or a slot saved over drops the tries (S.curSig); pausing keeps them.
  var S = { playing: false, held: false, name: '', n: 0, src: 'lobby', cur: null, curBase: null, curSig: '', tried: false, half: 0, focus: { row: 'kick', step: 0 } };
  function curFor(src, it) {
    var sig = src + '|' + it.n + '|' + encodeLoop(it.loop);
    if (S.curSig !== sig) { S.cur = msCopy(it.loop); S.curBase = msCopy(it.loop); S.curSig = sig; S.tried = false; }
    return S.cur;
  }
  // What the tile shows: what plays now, else what would play on Play.
  function tileIt() {
    if (S.playing && S.cur) return { loop: S.cur, name: S.name };
    var src = msPlayable(M.source, M.slots), it = msSiteLoop(src, M.slots, src === 'shuffle' ? S.n : 0);
    return { loop: curFor(src, it), name: it.name };
  }
  function siteStart() {
    var src = msPlayable(M.source, M.slots), n = src === 'shuffle' ? msShuffleNext(M.slots, S.n, Math.random) : 0;
    var it = msSiteLoop(src, M.slots, n), l = curFor(src, it), c = checkLoop(l);
    if (!c.ok) { S.playing = false; return false; }
    LOOPS.setVolume(pref.volume);
    var ok = LOOPS.play(l, { id: 'site', steps: src === 'shuffle' ? 16 * 8 : 0, onEnd: function () { if (S.playing && msPlayable(M.source, M.slots) === 'shuffle') siteStart(); } });
    if (!ok) return false;
    S.playing = true; S.name = it.name; S.n = it.n; S.src = src;
    return true;
  }
  function siteStop() { if (LOOPS.playing() === 'site') LOOPS.stop(true); S.playing = false; }
  function sitePlay(on) {
    pref.muted = !on; savePref();
    if (on) siteStart(); else siteStop();
    drawPanel();
  }
  // The source changed (a chip, a slot cleared or saved): what plays follows at once if music is playing.
  function sourceChanged() { if (S.playing && !E.open) siteStart(); drawPanel(); }
  // "Ready": the setting is on, so the first press anywhere (not on a music control) starts it, as Season 0's does.
  function firstPress(e) {
    if (pref.muted || S.playing || E.open || S.held) return;
    if (e.target.closest && e.target.closest('[data-audio-ctl], .lm-back')) return;
    if (page() === 'watch') return;
    siteStart(); drawPanel();
  }
  document.addEventListener('pointerdown', firstPress, true);
  function page() { return location.hash.replace(/^#\/?/, '') || 'home'; }
  // Watch and Full screen play the match music: the site music steps aside there and comes back after.
  window.addEventListener('hashchange', function () {
    if (page() === 'watch') { if (S.playing) { siteStop(); S.held = true; } }
    else if (S.held) { S.held = false; siteStart(); }
    drawPanel();
  });
  /* ---------------------------------------------------- the top-bar button and its panel */
  var NOTE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
  function level(on) { return '<span class="mlvl' + (on ? ' on' : '') + '" aria-hidden="true"><i></i><i></i><i></i></span>'; }
  function nowName() { return S.playing ? S.name : msSourceName(msPlayable(M.source, M.slots), M.slots); }
  function btnState() { return S.playing ? 'playing' : pref.muted ? 'off' : 'ready'; }
  function buttonHtml() {
    var st = btnState(), nm = nowName();
    var label = st === 'off' ? 'Music, off' : st === 'ready' ? 'Music, ready: ' + nm + ' starts on your first click' : 'Music, playing ' + nm;
    return { label: label, state: st, inner: NOTE + (st === 'playing' ? level(true) : st === 'off' ? '<span class="moff" aria-hidden="true"></span>' : '') };
  }
  function panelHtml() {
    var src = M.source, any = M.slots.some(Boolean), on = S.playing;
    function chip(v, label, dis) { return '<button type="button" role="radio" data-src="' + v + '" data-keep aria-checked="' + (src === v) + '"' + (dis ? ' disabled' : '') + ' tabindex="' + (src === v ? 0 : -1) + '">' + label + '</button>'; }
    var chips = chip('lobby', 'Lobby') + chip('arena', 'Arena theme') + chip('shuffle', 'Shuffle my loops', !any) +
      M.slots.map(function (s, i) { return chip('slot:' + (i + 1), '<span class="sn">' + (i + 1) + '</span>' + (s ? E_(s.name) : 'Empty'), !s); }).join('');
    var play = msPlayable(src, M.slots);
    var fell = play !== src ? '<p class="sub fine">' + E_(msSourceName(src, M.slots)) + ' has nothing to play, so Lobby plays.</p>' : '';
    return '<p class="pop-t"><b>Music</b></p>' +
      '<div class="mnow" data-fact="now">' + level(on) + '<div><b>' + E_(nowName()) + '</b><span class="sub">' + E_(msSourceFrom(S.playing ? S.src : play)) + (on ? '' : pref.muted ? ' · off' : page() === 'watch' ? ' · paused while you watch' : ' · starts on your first click') + '</span></div></div>' +
      '<div class="mrow"><button type="button" class="btn" data-mus="play" data-keep data-audio-ctl aria-pressed="' + on + '">' + (on ? 'Pause' : 'Play') + '</button>' +
      '<label>Volume<input type="range" min="0" max="100" value="' + Math.round(pref.volume * 100) + '" data-mus="vol" data-audio-ctl aria-label="Music volume"></label></div>' +
      '<p class="mlab" id="mus-src-l">Plays on the site</p><div class="mchips" role="radiogroup" aria-labelledby="mus-src-l" data-audio-ctl>' + chips + '</div>' + fell +
      (any ? '' : '<p class="sub">Make a loop in the loop maker and save it to a slot; it can play here instead of Lobby.</p>') +
      '<button type="button" class="btn" data-lm-open data-audio-ctl>Open the loop maker</button>' +
      '<p class="sub fine">Matches on Watch always play the match music.</p>';
  }
  // The panel's button and body are drawn by the Home's top bar (right()); this keeps them current.
  function drawPanel() {
    var b = document.getElementById('music-b'), p = document.getElementById('music-p');
    if (!b || !p) return;
    var h = buttonHtml();
    b.classList.add('mus'); b.dataset.state = h.state; b.setAttribute('aria-label', h.label); b.setAttribute('data-audio-ctl', ''); b.innerHTML = h.inner;
    p.classList.add('mpop');
    var f = document.activeElement && p.contains(document.activeElement) ? (document.activeElement.dataset.src ? '[data-src="' + document.activeElement.dataset.src + '"]' : document.activeElement.dataset.mus ? '[data-mus="' + document.activeElement.dataset.mus + '"]' : null) : null;
    p.innerHTML = panelHtml();
    if (f && p.querySelector(f)) p.querySelector(f).focus({ preventScroll: true });
    drawTiles();
  }
  /* ---------------------------------------------------- the optional Music tile (render 120, musicTile.ts) */
  function tileView(t) {
    var it = tileIt(), src = msPlayable(M.source, M.slots), body = t.querySelector('[data-mt-body]');
    return { name: nowName(), gridName: it.name, from: msSourceFrom(S.playing ? S.src : src), playing: S.playing, muted: pref.muted, held: S.held,
      source: M.source, slots: M.slots.map(function (s) { return s && { n: s.n, name: s.name }; }), loop: it.loop, tried: S.tried,
      full: mtFits(body ? body.clientWidth : 0), half: S.half, focus: S.focus };
  }
  // A control's selector from its data-mt* attributes, so focus survives a redraw.
  function mtSel(el) {
    var a = [].slice.call(el.attributes).filter(function (x) { return /^data-mt/.test(x.name); });
    return a.length ? a.map(function (x) { return '[' + x.name + '="' + x.value + '"]'; }).join('') : null;
  }
  function drawTiles() {
    document.querySelectorAll('.tile[data-tile="music"]').forEach(function (t) {
      var body = t.querySelector('[data-mt-body]');
      if (!body) return;
      var a = document.activeElement, keep = a && body.contains(a) ? mtSel(a) : null;
      body.innerHTML = mtBody(t.dataset.size, tileView(t));
      if (keep) { var k = body.querySelector(keep) || body.querySelector('[data-mt-row][tabindex="0"]'); if (k) k.focus({ preventScroll: true }); }
    });
  }
  function tried() { S.tried = true; drawPanel(); }
  document.addEventListener('click', function (e) {
    var tile = e.target.closest('.tile[data-tile="music"]'), b = e.target.closest('button');
    if (!tile || !b || !tile.contains(b) || b.disabled || (!b.closest('[data-mt-body]') && b.dataset.mt == null)) return;
    var d = b.dataset, l;
    if (d.mt === 'play') { sitePlay(!S.playing); return; }
    if (d.mt === 'maker') {
      // With tries, the loop maker opens on them, unsaved (over unsaved edits it offers Undo, as a load does).
      var it = tileIt(), m = /^slot:(\d)$/.exec(msPlayable(M.source, M.slots)), had = S.tried ? msCopy(it.loop) : null;
      openMaker(b);
      if (had) { loadInto(had, m ? Number(m[1]) : 0, m ? '' : it.name, 'Your tries on ' + it.name + ', not saved yet. Save to keep them.'); E.dirty = true; drawAll(); }
      return;
    }
    if (d.mt === 'reset') { var base = msCopy(S.curBase); for (var k in base) S.cur[k] = base[k]; S.tried = false; drawPanel(); return; }
    if (d.mtSrc) { if (d.mtSrc !== M.source) { M.source = d.mtSrc; persist(); sourceChanged(); } return; }
    if (d.mtHalf) { S.half = Number(d.mtHalf); S.focus = { row: S.focus.row, step: S.half * 8 }; drawTiles(); return; }
    l = tileIt().loop;
    if (d.mtRow) { msToggle(l, d.mtRow, Number(d.mtStep)); S.focus = { row: d.mtRow, step: Number(d.mtStep) }; tried(); return; }
    if (d.mtTempo) { l.bpm = msTempo(l.bpm, Number(d.mtTempo)); tried(); return; }
    if (d.mtSwing) { if (l.swing !== d.mtSwing) { l.swing = d.mtSwing; tried(); } return; }
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t.closest || !t.closest('.tile[data-tile="music"]')) return;
    var dir = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!dir) return;
    // The grid: one tab stop, the arrow keys move across the steps shown and down the rows.
    if (t.dataset.mtRow) {
      var keys = [].slice.call(t.closest('.mt-grid').querySelectorAll('[data-mt-row]'));
      var steps = keys.filter(function (k) { return k.dataset.mtRow === LC_ROWS[0]; }).map(function (k) { return Number(k.dataset.mtStep); });
      var r = LC_ROWS.indexOf(t.dataset.mtRow) + dir[0], c = steps.indexOf(Number(t.dataset.mtStep)) + dir[1];
      if (r < 0 || r >= LC_ROWS.length || c < 0 || c >= steps.length) { e.preventDefault(); return; }
      var n = t.closest('.mt-grid').querySelector('[data-mt-row="' + LC_ROWS[r] + '"][data-mt-step="' + steps[c] + '"]');
      e.preventDefault(); t.tabIndex = -1; n.tabIndex = 0; n.focus(); S.focus = { row: LC_ROWS[r], step: steps[c] };
      return;
    }
    // The choices and the groove: radio groups (the arrows move and choose, as the panel's).
    var g = t.closest('[role="radiogroup"]');
    if (!g || t.getAttribute('role') !== 'radio') return;
    var all = [].slice.call(g.querySelectorAll('[role="radio"]:not(:disabled)')), i = all.indexOf(t);
    var nx = all[(i + (dir[0] + dir[1] < 0 ? all.length - 1 : 1)) % all.length];
    e.preventDefault(); nx.focus(); nx.click();
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-src], [data-mus="play"], [data-lm-open]');
    if (!t || !t.closest('#music-p')) return;
    if (t.dataset.lmOpen !== undefined) { openMaker(document.getElementById('music-b')); return; }
    if (t.dataset.mus === 'play') { sitePlay(!S.playing); return; }
    M.source = t.dataset.src; persist(); sourceChanged();
  });
  document.addEventListener('input', function (e) {
    if (e.target.dataset.mus !== 'vol') return;
    pref.volume = musClampVolume(Number(e.target.value) / 100); savePref(); LOOPS.setVolume(pref.volume);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('#music-p [role="radio"]');
    if (!t || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].indexOf(e.key) < 0) return;
    var all = [].slice.call(t.parentNode.querySelectorAll('[role="radio"]:not(:disabled)')), i = all.indexOf(t);
    var n = all[(i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? all.length - 1 : 1)) % all.length];
    e.preventDefault(); n.click(); var m = document.querySelector('#music-p [data-src="' + n.dataset.src + '"]'); if (m) m.focus();
  });
  /* ---------------------------------------------------- the loop maker */
  var E = { open: false, loop: null, slot: 0, from: 'Lobby', dirty: false, playing: false, head: -1, half: 0, undo: null, undoT: 0, timers: [], resume: false, opener: null, menu: 0, form: null, confirm: 0 };
  var root = null, dlg = null;
  function q(s) { return dlg.querySelector(s); }
  function qa(s) { return [].slice.call(dlg.querySelectorAll(s)); }
  function presetLoop(id) { return msCopy(MS_PRESETS[id].loop); }
  function assign(l) { var x = msCopy(l); for (var k in x) E.loop[k] = x[k]; }
  function snapshot() { return { loop: msCopy(E.loop), slot: E.slot, from: E.from, dirty: E.dirty }; }
  function openMaker(opener) {
    root = document.getElementById('lm'); dlg = root.querySelector('.lm');
    document.querySelectorAll('.tbp .pop').forEach(function (p) { if (!p.hidden) { p.hidden = true; var b = p.parentNode.querySelector('.tbb'); if (b) b.setAttribute('aria-expanded', 'false'); } });
    if (!E.loop) {
      // The loop on the site if it is a slot, else a new loop from Lobby.
      var m = /^slot:(\d)$/.exec(msPlayable(M.source, M.slots));
      if (m) { E.loop = msCopy(M.slots[Number(m[1]) - 1].loop); E.slot = Number(m[1]); E.from = ''; }
      else { E.loop = presetLoop('lobby'); E.slot = 0; E.from = 'Lobby'; }
      E.dirty = false;
    }
    E.open = true; E.opener = opener || document.activeElement;
    root.hidden = false; document.body.classList.add('lm-open');
    drawAll();
    if (M.notes.length) { say(M.notes.join(' ')); M.notes = []; }
    q('[data-lm="play"]').focus({ preventScroll: true });
  }
  function closeMaker() {
    if (!E.open) return;
    stopLoop();
    E.open = false; E.menu = 0; E.form = null; E.confirm = 0; presetsMenu(false);
    root.hidden = true; document.body.classList.remove('lm-open');
    if (E.resume) { E.resume = false; siteStart(); }
    drawPanel();
    var o = E.opener && document.contains(E.opener) ? E.opener : document.getElementById('music-b');
    if (o) o.focus({ preventScroll: true });
  }
  /* the screen */
  function say(msg, undo) {
    q('[data-scr="msg"]').textContent = msg || '';
    var u = q('[data-lm="undo"]');
    clearTimeout(E.undoT); E.undo = undo || null; u.hidden = !undo;
    if (undo) E.undoT = setTimeout(function () { E.undo = null; u.hidden = true; }, 5000);
  }
  function drawScreen() {
    var l = E.loop, p = D.progs[l.prog], bar = E.playing && E.head >= 0 ? E.bar : -1;
    var nm = E.slot ? 'Slot ' + E.slot + ' · ' + (M.slots[E.slot - 1] ? M.slots[E.slot - 1].name : 'empty') : 'New loop · from ' + E.from;
    q('[data-scr="name"]').textContent = nm + (E.dirty ? ' · edited' : '');
    q('[data-scr="state"]').textContent = E.playing ? 'Playing' : 'Stopped';
    q('[data-scr="bpm"]').textContent = l.bpm + ' BPM';
    q('[data-scr="groove"]').textContent = D.swing.filter(function (s) { return s.id === l.swing; })[0].name;
    q('[data-scr="chords"]').innerHTML = '<span class="vh">Chords: ' + E_(p.name) + ', </span>' + p.names.map(function (c, i) { return '<i' + (i === bar ? ' class="on"' : '') + ' aria-hidden="true">' + c + '</i>'; }).join('') + '<span class="vh">' + p.names.join(' ') + '</span>';
    q('[data-scr="layers"]').textContent = 'On: ' + msLayersLine(l);
    qa('[data-scr="pos"] i').forEach(function (i) { i.classList.toggle('on', Number(i.dataset.pos) === E.head); });
  }
  /* the keys: one tab stop, the arrow keys across */
  var focusKey = { r: 0, s: 0 };
  function drawKeys() {
    var g = q('.lm-grid'); g.dataset.half = String(E.half);
    qa('.lm-k').forEach(function (k) {
      var on = E.loop.drums[k.dataset.r].charAt(Number(k.dataset.s)) === 'x';
      k.setAttribute('aria-pressed', String(on));
      k.classList.toggle('ph', Number(k.dataset.s) === E.head);
    });
    qa('[data-half]').forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-checked', String(Number(b.dataset.half) === E.half)); });
    rove();
  }
  function rove() {
    if (phone() && Math.floor(focusKey.s / D.phoneSteps) !== E.half) focusKey.s = E.half * D.phoneSteps + (focusKey.s % D.phoneSteps);
    qa('.lm-k').forEach(function (k) { k.tabIndex = (k.dataset.r === D.rows[focusKey.r] && Number(k.dataset.s) === focusKey.s) ? 0 : -1; });
  }
  function keyAt(r, s) { return q('.lm-k[data-r="' + D.rows[r] + '"][data-s="' + s + '"]'); }
  function edited() { E.dirty = true; drawScreen(); drawSide(); }
  function toggleKey(k) {
    msToggle(E.loop, k.dataset.r, Number(k.dataset.s));
    focusKey = { r: D.rows.indexOf(k.dataset.r), s: Number(k.dataset.s) };
    drawKeys(); edited();
  }
  /* the knobs: sliders */
  var KN = {
    tempo: { min: D.tempo.min, max: D.tempo.max, step: D.tempo.step, get: function () { return E.loop.bpm; }, set: function (v) { E.loop.bpm = v; }, text: function (v) { return v + ' BPM'; } },
    groove: { min: 0, max: D.swing.length - 1, step: 1, get: function () { return D.swing.map(function (s) { return s.id; }).indexOf(E.loop.swing); }, set: function (v) { E.loop.swing = D.swing[v].id; }, text: function (v) { return D.swing[v].name; } },
  };
  function drawKnob(id) {
    var k = KN[id], v = k.get(), el = q('#lm-' + id), f = (v - k.min) / (k.max - k.min);
    el.setAttribute('aria-valuemin', k.min); el.setAttribute('aria-valuemax', k.max); el.setAttribute('aria-valuenow', v); el.setAttribute('aria-valuetext', k.text(v));
    el.style.setProperty('--rot', (-135 + 270 * f) + 'deg'); el.querySelector('.lm-ring').style.setProperty('--arc', (270 * f) + 'deg');
    q('[data-kv="' + id + '"]').textContent = k.text(v);
    var r = q('[data-kr="' + id + '"]'); r.min = k.min; r.max = k.max; r.step = k.step; r.value = v;
  }
  function setKnob(id, v) {
    var k = KN[id]; v = Math.max(k.min, Math.min(k.max, Math.round((v - k.min) / k.step) * k.step + k.min));
    if (v === k.get()) return;
    k.set(v); drawKnob(id); edited();
  }
  /* the layer switches and selectors */
  var RG = {
    bass: { get: function () { return E.loop.bass; }, set: function (v) { E.loop.bass = v; } },
    arp: { get: function () { return String(E.loop.arp); }, set: function (v) { E.loop.arp = Number(v); } },
    prog: { get: function () { return E.loop.prog; }, set: function (v) { E.loop.prog = v; } },
    voice: { get: function () { return E.loop.voice; }, set: function (v) { E.loop.voice = v; } },
  };
  function drawLayers() {
    ['pad', 'bells'].forEach(function (id) { var b = q('[data-sw="' + id + '"]'), on = !!E.loop[id]; b.setAttribute('aria-checked', String(on)); b.querySelector('.lm-tgt').textContent = on ? 'On' : 'Off'; });
    Object.keys(RG).forEach(function (id) {
      var v = RG[id].get();
      qa('[data-rg="' + id + '"] [role="radio"]').forEach(function (b) { var on = b.dataset.v === v; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    });
  }
  /* the slots */
  function thumb(l) {
    var w = 64, h = 20, dx = w / 16, dy = h / D.thumbRows.length, r = '';
    D.thumbRows.forEach(function (row, y) { for (var x = 0; x < 16; x++) if (l.drums[row].charAt(x) === 'x') r += '<rect x="' + (x * dx + 0.6).toFixed(1) + '" y="' + (y * dy + 0.8).toFixed(1) + '" width="' + (dx - 1.2).toFixed(1) + '" height="' + (dy - 1.6).toFixed(1) + '" rx="1"/>'; });
    return '<svg class="lm-thumb" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true"><rect class="t0" width="' + w + '" height="' + h + '" rx="3"/>' + r + '</svg>';
  }
  function slotHtml(s, i) {
    var n = i + 1, cur = E.slot === n, onSite = M.source === 'slot:' + n, nm = s ? E_(s.name) : 'Empty';
    var acts = !s ? '<button type="button" class="lm-btn" data-slot="save" data-n="' + n + '" aria-label="Save the loop in slot ' + n + '">Save here</button>'
      : '<button type="button" class="lm-btn" data-slot="' + (cur ? 'save' : 'load') + '" data-n="' + n + '" aria-label="' + (cur ? 'Save the loop over ' : 'Load ') + nm + '">' + (cur ? 'Save' : 'Load') + '</button>' +
        '<button type="button" class="lm-btn" data-slot="more" data-n="' + n + '" aria-haspopup="menu" aria-expanded="' + (E.menu === n) + '" aria-label="More for ' + nm + ': rename, clear, play on the site">⋯</button>';
    var meta = s ? thumb(s.loop) + '<span>' + s.loop.bpm + ' BPM · ' + E_(D.progs[s.loop.prog].name) + '</span>' + (onSite ? '<span class="tag">On the site</span>' : '') + (cur ? '<span class="tag">Open</span>' : '') : '<span>Save the loop here</span>';
    var menu = E.menu === n && s ? '<div class="lm-sm" role="menu" aria-label="' + nm + '">' +
      '<button type="button" role="menuitem" data-slot="rename" data-n="' + n + '">Rename</button>' +
      (cur ? '' : '<button type="button" role="menuitem" data-slot="over" data-n="' + n + '">Save this loop here</button>') +
      (onSite ? '' : '<button type="button" role="menuitem" data-slot="site" data-n="' + n + '">Play on the site</button>') +
      '<button type="button" role="menuitem" data-slot="clear" data-n="' + n + '">Clear</button></div>' : '';
    var form = '';
    if (E.form && E.form.n === n) {
      var f = E.form, eid = 'lm-err-' + n;
      form = '<div class="lm-form"><label for="lm-name-' + n + '">' + (f.mode === 'rename' ? 'New name' : 'Name') + '</label><input id="lm-name-' + n + '" data-name maxlength="40" value="' + E_(f.value) + '"' + (f.err ? ' aria-invalid="true" aria-describedby="' + eid + '"' : '') + '>' +
        '<button type="button" class="lm-btn lm-ok" data-slot="' + (f.mode === 'rename' ? 'rename-ok' : 'save-ok') + '" data-n="' + n + '">' + (f.mode === 'rename' ? 'Rename' : 'Save') + '</button><button type="button" class="lm-btn" data-slot="cancel" data-n="' + n + '">Cancel</button>' +
        (f.err ? '<p class="err" id="' + eid + '">' + E_(f.err) + '</p>' : '') + '</div>';
    } else if (E.confirm === n && s) {
      form = '<div class="lm-form" role="group" aria-label="Replace ' + nm + '?"><b class="lm-sl">Replace ' + nm + '?</b><button type="button" class="lm-btn lm-ok" data-slot="replace" data-n="' + n + '">Replace</button><button type="button" class="lm-btn" data-slot="cancel" data-n="' + n + '">Cancel</button></div>';
    }
    return '<li class="lm-slot' + (s ? '' : ' empty') + (cur ? ' cur' : '') + '" data-n="' + n + '"><span class="sn" aria-hidden="true">' + n + '</span><b class="nm"><span class="vh">Slot ' + n + ': </span>' + nm + '</b><span class="mt">' + meta + '</span><span class="act">' + acts + '</span>' + menu + form + '</li>';
  }
  function drawSide() {
    var keep = document.activeElement && dlg.contains(document.activeElement) && document.activeElement.closest('.lm-slots') ? sel(document.activeElement) : null;
    q('.lm-slots').innerHTML = M.slots.map(slotHtml).join('');
    var site = q('[data-lm="site"]'), on = !!E.slot && M.source === 'slot:' + E.slot;
    site.setAttribute('aria-checked', String(on)); site.disabled = !E.slot;
    q('#lm-sited').textContent = !E.slot ? 'Save it to a slot first; then it can play on Home, Agent, Results and Cards & Store.'
      : on ? 'Plays on Home, Agent, Results and Cards & Store' + (E.dirty ? ' (as saved; save to update it).' : '.') + ' Watch plays the match music.'
      : 'Now on the site: ' + msSourceName(msPlayable(M.source, M.slots), M.slots) + '.';
    var pb = q('[data-lm="play"]'); pb.setAttribute('aria-pressed', String(E.playing)); pb.querySelector('span').textContent = E.playing ? 'Pause' : 'Play'; pb.setAttribute('aria-label', (E.playing ? 'Pause' : 'Play') + ' the loop');
    if (keep) { var k = q(keep); if (k) k.focus({ preventScroll: true }); }
    if (E.form) { var inp = q('[data-name]'); if (inp && document.activeElement !== inp && E.form.focus) { E.form.focus = false; inp.focus(); inp.select(); } }
  }
  function sel(el) { return el.dataset.slot ? '[data-slot="' + el.dataset.slot + '"][data-n="' + el.dataset.n + '"]' : el.hasAttribute('data-name') ? '[data-name]' : null; }
  function drawAll() { drawScreen(); drawKeys(); drawKnob('tempo'); drawKnob('groove'); drawLayers(); drawSide(); }
  /* playing */
  function clearTimers() { E.timers.forEach(clearTimeout); E.timers = []; }
  function playLoop() {
    var c = checkLoop(E.loop);
    if (!c.ok) { say('Can’t play this loop: ' + c.reason); return; }
    if (S.playing) { E.resume = true; S.playing = false; }
    LOOPS.setVolume(pref.volume);
    var ok = LOOPS.play(E.loop, { id: 'maker', steps: 0, onStep: function (step, inSec) {
      E.timers.push(setTimeout(function () { if (!E.playing) return; E.head = step % 16; E.bar = (step >> 4) % 4; drawScreen(); qa('.lm-k').forEach(function (k) { k.classList.toggle('ph', Number(k.dataset.s) === E.head); }); }, Math.max(0, inSec * 1000)));
      if (E.timers.length > 64) E.timers.splice(0, 32);
    }, onEnd: function () { if (E.playing) { E.playing = false; E.head = -1; clearTimers(); drawAll(); } } });
    if (!ok) { say('This browser can’t play sound here.'); return; }
    E.playing = true; drawScreen(); drawSide();
  }
  function stopLoop() {
    if (!E.playing) return;
    E.playing = false; clearTimers();
    if (LOOPS.playing() === 'maker') LOOPS.stop(true);
    E.head = -1; drawScreen(); drawKeys(); drawSide();
  }
  /* loading, saving, the slots' actions */
  function loadInto(l, slot, from, msg) {
    var was = snapshot();
    assign(l); E.slot = slot; E.from = from; E.dirty = false; E.menu = 0; E.form = null; E.confirm = 0;
    drawAll();
    say(msg, was.dirty ? function () { assign(was.loop); E.slot = was.slot; E.from = was.from; E.dirty = was.dirty; drawAll(); say('Back to the loop you were editing.'); } : null);
  }
  function writeSlot(n, name, verb) {
    var r = msSave(M, n, name, E.loop, new Date().toISOString());
    if (!r.ok) return r.reason;
    var src = M.source; M = r.M; M.source = src; persist();
    E.slot = n; E.from = ''; E.dirty = false; E.form = null; E.confirm = 0; E.menu = 0;
    drawScreen(); drawSide(); say(verb + ' to slot ' + n + ': ' + M.slots[n - 1].name + '.');
    if (M.source === 'slot:' + n || M.source === 'shuffle') sourceChanged(); else drawPanel();
    return null;
  }
  function slotAction(a, n) {
    var s = M.slots[n - 1];
    if (a === 'more') { E.menu = E.menu === n ? 0 : n; E.form = null; E.confirm = 0; drawSide(); var f = q('.lm-sm [role="menuitem"]'); if (f) f.focus(); return; }
    E.menu = 0;
    if (a === 'load') { loadInto(s.loop, n, '', 'Loaded slot ' + n + ': ' + s.name + '.'); return; }
    if (a === 'save') {
      if (s) { E.confirm = n; E.form = null; drawSide(); q('[data-slot="replace"][data-n="' + n + '"]').focus(); return; }
      E.form = { n: n, mode: 'save', value: msSuggest(E.slot ? (M.slots[E.slot - 1] || {}).name : E.from, M.slots), err: '', focus: true }; E.confirm = 0; drawSide(); return;
    }
    if (a === 'over') { E.confirm = n; E.form = null; drawSide(); q('[data-slot="replace"][data-n="' + n + '"]').focus(); return; }
    if (a === 'replace') { var err = writeSlot(n, s.name, 'Saved'); if (err) say('Not saved: ' + err); else q('[data-slot="save"][data-n="' + n + '"]').focus(); return; }
    if (a === 'save-ok' || a === 'rename-ok') {
      var v = q('[data-name]').value;
      if (a === 'save-ok') { var e2 = writeSlot(n, v, 'Saved'); if (e2) { E.form.value = v; E.form.err = e2; drawSide(); q('[data-name]').focus(); } else q('[data-slot="save"][data-n="' + n + '"]').focus(); return; }
      var r = msRename(M, n, v);
      if (!r.ok) { E.form.value = v; E.form.err = r.reason; drawSide(); q('[data-name]').focus(); return; }
      var src = M.source; M = r.M; M.source = src; persist(); E.form = null; drawScreen(); drawSide(); drawPanel(); say('Renamed slot ' + n + ': ' + M.slots[n - 1].name + '.');
      q('[data-slot="more"][data-n="' + n + '"]').focus(); return;
    }
    if (a === 'rename') { E.form = { n: n, mode: 'rename', value: s.name, err: '', focus: true }; E.confirm = 0; drawSide(); return; }
    if (a === 'cancel') { E.form = null; E.confirm = 0; drawSide(); var b = q('[data-n="' + n + '"] .act .lm-btn'); if (b) b.focus(); return; }
    if (a === 'site') { M.source = 'slot:' + n; persist(); drawSide(); sourceChanged(); say(s.name + ' plays on the site.'); q('[data-slot="more"][data-n="' + n + '"]').focus(); return; }
    if (a === 'clear') {
      var c = msClear(M, n); M = c.M; persist();
      if (E.slot === n) { E.slot = 0; E.from = c.was.name; E.dirty = true; }
      drawScreen(); drawSide(); sourceChanged();
      say('Cleared slot ' + n + ' (' + c.was.name + ').', function () {
        M.slots[n - 1] = c.was; persist(); if (!E.slot && E.from === c.was.name) { E.slot = n; E.from = ''; }
        drawScreen(); drawSide(); sourceChanged(); say('Slot ' + n + ' is back: ' + c.was.name + '.');
      });
      var nb = q('[data-slot="save"][data-n="' + n + '"]'); if (nb) nb.focus();
      return;
    }
  }
  /* presets */
  function presetsMenu(on) {
    if (!dlg) return;
    var b = q('[data-lm="presets"]'), m = q('#lm-pm');
    m.hidden = !on; b.setAttribute('aria-expanded', String(on));
    if (on) m.querySelector('[role="menuitem"]').focus();
  }
  /* events, inside the dialog */
  function onClick(e) {
    if (!E.open) return;
    var t = e.target.closest('button');
    if (e.target === root) { closeMaker(); return; }
    if (!t || !dlg.contains(t)) { if (!e.target.closest('.lm-sm')) { if (E.menu) { E.menu = 0; drawSide(); } } return; }
    if (!t.closest('.lm-pw')) presetsMenu(false);
    if (t.closest('.lm-k')) { toggleKey(t); return; }
    if (t.dataset.lm === 'close') { closeMaker(); return; }
    if (t.dataset.lm === 'play') { if (E.playing) { stopLoop(); if (E.resume) { E.resume = false; siteStart(); drawPanel(); } } else playLoop(); return; }
    if (t.dataset.lm === 'undo') { var u = E.undo; say(''); if (u) u(); return; }
    if (t.dataset.lm === 'presets') { presetsMenu(q('#lm-pm').hidden); return; }
    if (t.dataset.preset) { var p = D.presets.filter(function (x) { return x.id === t.dataset.preset; })[0]; presetsMenu(false); loadInto(presetLoop(p.id), 0, p.name, 'Loaded the ' + p.name + ' preset as a new loop.'); q('[data-lm="presets"]').focus(); return; }
    if (t.dataset.lm === 'site') {
      if (!E.slot) return;
      var on = M.source === 'slot:' + E.slot;
      M.source = on ? 'lobby' : 'slot:' + E.slot; persist(); drawSide(); sourceChanged();
      say(on ? 'Lobby plays on the site again.' : M.slots[E.slot - 1].name + ' plays on the site.'); return;
    }
    if (t.dataset.half !== undefined && t.closest('.lm-half')) { E.half = Number(t.dataset.half); drawKeys(); return; }
    if (t.dataset.sw) { E.loop[t.dataset.sw] = !E.loop[t.dataset.sw]; drawLayers(); edited(); return; }
    var rg = t.closest('[data-rg]');
    if (rg && t.getAttribute('role') === 'radio') { RG[rg.dataset.rg].set(t.dataset.v); drawLayers(); edited(); return; }
    if (t.dataset.slot) { slotAction(t.dataset.slot, Number(t.dataset.n)); return; }
  }
  function onKey(e) {
    if (!E.open) return;
    var t = e.target;
    if (e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      if (!q('#lm-pm').hidden) { presetsMenu(false); q('[data-lm="presets"]').focus(); return; }
      if (E.menu) { var n0 = E.menu; E.menu = 0; drawSide(); q('[data-slot="more"][data-n="' + n0 + '"]').focus(); return; }
      if (E.form || E.confirm) { slotAction('cancel', (E.form || {}).n || E.confirm); return; }
      closeMaker(); return;
    }
    if (e.key === 'Tab') {
      // The dialog keeps focus inside it.
      var f = qa('button:not([disabled]):not([tabindex="-1"]), [role="slider"], input:not([hidden]):not([tabindex="-1"])').filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-name') && e.key === 'Enter') { e.preventDefault(); slotAction(E.form.mode === 'rename' ? 'rename-ok' : 'save-ok', E.form.n); return; }
    // The keys: arrows move (one tab stop), Space / Enter toggle (a button's own).
    if (t.classList && t.classList.contains('lm-k')) {
      var d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], Home: [0, -99], End: [0, 99] }[e.key];
      if (!d) return;
      e.preventDefault();
      var lo = phone() ? E.half * D.phoneSteps : 0, hi = phone() ? lo + D.phoneSteps - 1 : 15;
      var r = Math.max(0, Math.min(D.rows.length - 1, D.rows.indexOf(t.dataset.r) + d[0])), s = Number(t.dataset.s) + d[1];
      if (phone() && (s < lo || s > hi) && Math.abs(d[1]) === 1) { E.half = s < lo ? 0 : 1; s = Math.max(0, Math.min(15, s)); }
      else s = Math.max(lo, Math.min(hi, s));
      focusKey = { r: r, s: s }; drawKeys(); keyAt(r, s).focus(); return;
    }
    // The knobs.
    if (t.getAttribute && t.getAttribute('role') === 'slider') {
      var id = t.id.replace('lm-', ''), k = KN[id], v = k.get(), big = id === 'tempo' ? 3 : 1;
      var nv = { ArrowUp: v + k.step, ArrowRight: v + k.step, ArrowDown: v - k.step, ArrowLeft: v - k.step, PageUp: v + big * k.step, PageDown: v - big * k.step, Home: k.min, End: k.max }[e.key];
      if (nv === undefined) return;
      e.preventDefault(); setKnob(id, nv); return;
    }
    // Radio groups and menus: arrows move.
    var arrows = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (arrows.indexOf(e.key) >= 0 && t.getAttribute && (t.getAttribute('role') === 'radio' || t.getAttribute('role') === 'menuitem')) {
      e.preventDefault();
      var grp = [].slice.call(t.parentNode.querySelectorAll('[role="' + t.getAttribute('role') + '"]')), j = grp.indexOf(t);
      var nx = grp[(j + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? grp.length - 1 : 1)) % grp.length];
      if (t.getAttribute('role') === 'radio') nx.click();
      var again = t.getAttribute('role') === 'radio' && nx.dataset.half !== undefined ? q('.lm-half [data-half="' + nx.dataset.half + '"]') : nx.closest('[data-rg]') ? q('[data-rg="' + nx.closest('[data-rg]').dataset.rg + '"] [data-v="' + nx.dataset.v + '"]') : nx;
      (again || nx).focus();
    }
  }
  /* the knobs by pointer: drag up or right raises; on a phone a tap opens a plain slider */
  var drag = null;
  function onDown(e) {
    var k = e.target.closest && e.target.closest('.lm-knob');
    if (!k || !E.open) return;
    e.preventDefault(); k.focus();
    var id = k.id.replace('lm-', '');
    drag = { id: id, x: e.clientX, y: e.clientY, v: KN[id].get(), moved: false, pid: e.pointerId };
    try { k.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var k = KN[drag.id], px = drag.id === 'tempo' ? 7 : 28, d = ((e.clientX - drag.x) - (e.clientY - drag.y)) / px;
    if (Math.abs(d) >= 0.5) drag.moved = true;
    if (drag.moved) setKnob(drag.id, drag.v + Math.round(d) * k.step);
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var d = drag; drag = null;
    if (!d.moved && phone()) { var r = q('[data-kr="' + d.id + '"]'); r.hidden = !r.hidden; r.removeAttribute('aria-hidden'); r.tabIndex = r.hidden ? -1 : 0; r.setAttribute('aria-label', d.id === 'tempo' ? 'Tempo' : 'Groove'); if (!r.hidden) r.focus(); }
  }
  function onInput(e) { var r = e.target.closest && e.target.closest('[data-kr]'); if (r && E.open) setKnob(r.dataset.kr, Number(r.value)); }
  function onFocus(e) { var k = e.target.closest && e.target.closest('.lm-k'); if (k) focusKey = { r: D.rows.indexOf(k.dataset.r), s: Number(k.dataset.s) }; }
  function mount() {
    root = document.getElementById('lm'); if (!root) return;
    dlg = root.querySelector('.lm');
    root.addEventListener('click', onClick);
    root.addEventListener('keydown', onKey);
    root.addEventListener('pointerdown', onDown);
    root.addEventListener('pointermove', onMove);
    root.addEventListener('pointerup', onUp);
    root.addEventListener('pointercancel', onUp);
    root.addEventListener('input', onInput);
    root.addEventListener('focusin', onFocus);
    document.addEventListener('click', function (e) { var t = e.target.closest('[data-lm-open]'); if (t && !t.closest('#music-p')) openMaker(t); });
    document.addEventListener('click', function (e) { if (E.menu && !e.target.closest('.lm-sm, [data-slot="more"]')) { E.menu = 0; if (E.open) drawSide(); } }, true);
    matchMedia(PHONE).addEventListener('change', function () { if (E.open) drawKeys(); });
  }
  /* the owner (the prototype's two) */
  function setOwner(o) {
    if (o === owner && M) return;
    if (E.open) closeMaker();
    siteStop(); E.loop = null;
    S.cur = null; S.curBase = null; S.curSig = ''; S.tried = false; S.half = 0; S.n = 0;
    load(o); drawPanel();
  }
  load(owner);
  return { mount: mount, setOwner: setOwner, drawPanel: drawPanel, drawTiles: drawTiles, open: openMaker, close: closeMaker,
    state: function () { return { owner: owner, source: M.source, slots: M.slots.map(function (s) { return s && { n: s.n, name: s.name, bpm: s.loop.bpm }; }), site: { playing: S.playing, held: S.held, name: S.name, src: S.src, tried: S.tried, loop: S.cur && JSON.parse(encodeLoop(S.cur)), base: S.curBase && JSON.parse(encodeLoop(S.curBase)) }, maker: { open: E.open, slot: E.slot, from: E.from, dirty: E.dirty, playing: E.playing, head: E.head, half: E.half, loop: E.loop && JSON.parse(encodeLoop(E.loop)) }, pref: { muted: pref.muted, volume: pref.volume } }; } };
})();
`;
