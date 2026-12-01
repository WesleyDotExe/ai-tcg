// The Season 1 music tool's design sheet (render session 110): the spec
// (MUSIC.md, src/musicSpec.ts) drawn for the owner to mark up, in the Home's
// glass, light and dark. DESIGN ONLY: the page makes no sound and nothing on
// it is wired into home.html (the owner's decision 24: spec first, build only
// after approval). The steps toggle and the phone's half-bar switch works, so
// the grid's feel and its target sizes can be judged; that is all.
//
// What it draws:
//   1. the top-bar Music button (off, ready, playing) and its panel, for Nova
//      (three saved loops, one playing on the site) and Wren (none yet);
//   2. the optional Home tile at S, M and L (Edit board adds it; it is not on
//      the default board, call 1);
//   3. the loop maker at 1440 px (a large panel over the page, no new menu
//      item, call 2) and on a phone (half a bar at a time);
//   4. what plays where.
// Every loop drawn is a real Loop of musicSpec.ts (a preset, or an edit of
// one), so nothing on the sheet is a pattern the model can't hold.
//
// Pure: data in, an HTML string out. Fenced off: nothing outside
// render/season1/ imports it.

import { FACTION_HEX, esc } from "../../src/site/siteModel.js";
import { bCss } from "./homeMockupB.js";
import { homeArt } from "./homeFacts.js";
import {
  DRUM_NAME, DRUM_ROWS, THUMB_ROWS, NAME_MAX, PHONE_STEPS, PRESETS, PROGRESSIONS, SLOT_COUNT, STEPS, SWING, TEMPO, VOICES,
  checkLoop, encodeLoop, hits, sourceName, type DrumRow, type Loop, type Slot, type Source,
} from "./musicSpec.js";

export const MUSIC_UNIT = 218;
export const MUSIC_GAP = 16;
const MUSIC_ICON = '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>';
const svg = (d: string, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PLAY = '<path d="M7 5v14l12-7z" fill="currentColor" stroke="none"/>';
const PAUSE = '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" stroke="none"/>';

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.loop;

/* ------------------------------------------------------------ the two owners (made up for the sheet) */

/** The Season 0 owner API has no music yet, so the sheet's slots are made up, each a real Loop. */
export interface MusicOwner { id: string; who: string; slots: (Slot | null)[]; source: Source; playing: boolean }
const night: Loop = { ...preset("broken"), voice: "Null", bells: true, prog: "static" };
const lap: Loop = { ...preset("arena-peak"), voice: "Cortex", bpm: 120 };
const rain: Loop = { ...preset("half-time"), prog: "orbit", swing: "light" };
export const MUSIC_OWNERS: MusicOwner[] = [
  { id: "nova", who: "Nova, weeks in: three loops saved, Night shift playing on the site", playing: true, source: { kind: "slot", n: 1 },
    slots: [{ n: 1, name: "Night shift", loop: night, savedAt: "2026-11-28T21:14:00Z" }, { n: 2, name: "Victory lap", loop: lap, savedAt: "2026-11-25T08:02:00Z" }, null, { n: 4, name: "Rain on glass", loop: rain, savedAt: "2026-11-30T19:40:00Z" }, null] },
  { id: "wren", who: "Wren, just signed up: no loops yet, Lobby (the site's own music) ready to play", playing: false, source: { kind: "lobby" }, slots: [null, null, null, null, null] },
];
for (const o of MUSIC_OWNERS) for (const s of o.slots) if (s && !checkLoop(s.loop).ok) throw new Error(`sheet loop ${s.name} is not a valid loop`);

const nowLoop = (o: MusicOwner): Loop => (o.source.kind === "slot" ? o.slots[o.source.n - 1]!.loop : o.source.kind === "arena" ? preset("arena-calm") : preset("lobby"));
const nowFrom = (o: MusicOwner) => (o.source.kind === "slot" ? `Your loop · slot ${o.source.n}` : o.source.kind === "lobby" ? "The site's own music" : o.source.kind === "arena" ? "The match music, calm" : "Your loops, shuffled");
const nowName = (o: MusicOwner) => sourceName(o.source, o.slots);
const swingName = (l: Loop) => SWING.find((s) => s.id === l.swing)!.name;

/* ------------------------------------------------------------ parts */

const playBtn = (o: MusicOwner, cls = "") => `<button type="button" class="btn pp ${cls}" aria-pressed="${o.playing}" aria-label="${o.playing ? "Pause" : "Play"} ${esc(nowName(o))}">${svg(o.playing ? PAUSE : PLAY, 16)}<span>${o.playing ? "Pause" : "Play"}</span></button>`;

/** The still level beside a playing source: three bars, never animated (nothing on the site moves by itself). */
const level = (on: boolean) => `<span class="lvl${on ? " on" : ""}" aria-hidden="true"><i></i><i></i><i></i></span>`;

function nowPlaying(o: MusicOwner, big = false) {
  return `<div class="now${big ? " big" : ""}" data-fact="now">${level(o.playing)}<div class="nowt"><b class="nm">${esc(nowName(o))}</b><span class="sub">${esc(nowFrom(o))}${o.playing ? "" : " · paused"}</span></div></div>`;
}

/** The choices of what plays on the site: Lobby, Arena, Shuffle and the five slots, as one radio group. */
function sourceChips(o: MusicOwner, compact = false) {
  const on = (s: Source) => JSON.stringify(s) === JSON.stringify(o.source);
  const chip = (s: Source, label: string, extra = "", disabled = false) => `<button type="button" role="radio" class="chip${extra}" aria-checked="${on(s)}"${disabled ? " disabled" : ""}>${label}</button>`;
  const slots = o.slots.map((s, i) => s ? chip({ kind: "slot", n: (i + 1) as Slot["n"] }, `<span class="sn">${i + 1}</span>${esc(s.name)}`, " slot") : chip({ kind: "slot", n: (i + 1) as Slot["n"] }, `<span class="sn">${i + 1}</span>Empty`, " slot empty", true)).join("");
  const any = o.slots.some(Boolean);
  const themes = compact ? chip({ kind: "lobby" }, "Lobby") : chip({ kind: "lobby" }, "Lobby") + chip({ kind: "arena" }, "Arena theme") + chip({ kind: "shuffle" }, "Shuffle my loops", "", !any);
  return `<div class="chips" role="radiogroup" aria-label="What plays on the site" data-fact="sources">${themes}${slots}</div>`;
}

/** A drum grid: rows of step toggles, a beat every 4 steps, the playhead (a still) on one column. */
function grid(l: Loop, rows: readonly DrumRow[], opts: { from?: number; count?: number; head?: number; id: string; size: "tile" | "maker" | "phone" }) {
  const from = opts.from ?? 0, count = opts.count ?? STEPS;
  const cols = Array.from({ length: count }, (_, i) => from + i);
  const head = opts.head ?? -1;
  const body = rows.map((r) => `<div class="gr" role="row"><span class="gl" role="rowheader">${DRUM_NAME[r]}</span>` +
    cols.map((c) => `<button type="button" role="gridcell" class="st${c % 4 === 0 ? " beat" : ""}${c === head ? " head" : ""}" data-row="${r}" data-step="${c}" aria-pressed="${l.drums[r][c] === "x"}" aria-label="${DRUM_NAME[r]}, step ${c + 1}"></button>`).join("") + `</div>`).join("");
  const nums = `<div class="gr nums" aria-hidden="true"><span class="gl"></span>${cols.map((c) => `<span class="gn${c % 4 === 0 ? " beat" : ""}">${c % 4 === 0 ? c + 1 : ""}</span>`).join("")}</div>`;
  return `<div class="grid g-${opts.size}" role="grid" aria-label="Drums, steps ${from + 1} to ${from + count}" data-grid="${opts.id}" style="--n:${count}">${body}${nums}</div>`;
}

/** A slot's thumbnail: the four arena rows as dots, so slots are told apart at a glance. */
function thumb(l: Loop) {
  const w = 64, h = 20, dx = w / STEPS, dy = h / THUMB_ROWS.length;
  const dots = THUMB_ROWS.flatMap((r, y) => hits(l.drums[r]).map((x) => `<rect x="${(x * dx + 0.6).toFixed(1)}" y="${(y * dy + 0.8).toFixed(1)}" width="${(dx - 1.2).toFixed(1)}" height="${(dy - 1.6).toFixed(1)}" rx="1"/>`)).join("");
  return `<svg class="thumb" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><rect class="tb0" width="${w}" height="${h}" rx="3"/>${dots}</svg>`;
}

/* ------------------------------------------------------------ 1. the top-bar button and its panel */

function barButton(state: "off" | "ready" | "playing", name: string) {
  const label = state === "off" ? "Music, off" : state === "ready" ? `Music, ready: ${name} starts on your first click` : `Music, playing ${name}`;
  return `<button type="button" class="tbb mus" data-state="${state}" aria-label="${esc(label)}" aria-expanded="false">${svg(MUSIC_ICON)}${state === "playing" ? level(true) : state === "off" ? '<span class="off" aria-hidden="true"></span>' : ""}</button>`;
}

export function panelHtml(o: MusicOwner) {
  const vol = 60;
  return `<div class="pop mpop" role="dialog" aria-label="Music" data-owner="${o.id}" data-part="panel">` +
    `<p class="pop-t"><b>Music</b></p>${nowPlaying(o, true)}` +
    `<div class="prow">${playBtn(o)}<label class="vol"><span class="sub">Volume</span><input type="range" min="0" max="100" value="${vol}" aria-label="Music volume"></label></div>` +
    `<p class="lab2">Plays on the site</p>${sourceChips(o)}` +
    (o.slots.some(Boolean) ? "" : `<p class="sub">Make a loop and save it to a slot; it can play here instead of Lobby.</p>`) +
    `<button type="button" class="btn" data-go="maker">Open the loop maker</button>` +
    `<p class="sub fine">Matches on Watch always play the match music.</p></div>`;
}

/* ------------------------------------------------------------ 2. the Home tile */

type Size = "S" | "M" | "L";
export function musicTile(size: Size, o: MusicOwner) {
  const l = nowLoop(o);
  const head = `<header><h3>Music</h3><button type="button" class="qb" aria-label="What is Music for?">?</button><a class="open" href="#maker" aria-label="Open the loop maker">${svg('<path d="M9 6l6 6-6 6"/>', 16)}</a></header>`;
  let body = "";
  if (size === "S") body = nowPlaying(o) + `<div class="foot">${playBtn(o, "sm")}</div>`;
  if (size === "M") body = nowPlaying(o) + `<div class="foot">${playBtn(o, "sm")}</div>` + sourceChips(o, true);
  if (size === "L") body = `<div class="lhead">${nowPlaying(o)}${playBtn(o, "sm")}</div>` + sourceChips(o, true) +
    grid(l, DRUM_ROWS, { id: `${o.id}-L`, size: "tile", head: o.playing ? 6 : -1 }) +
    `<div class="tline"><span class="nudge"><button type="button" class="btn sm" aria-label="Slower">−</button><b>${l.bpm} BPM</b><button type="button" class="btn sm" aria-label="Faster">+</button></span><span class="sub">${esc(swingName(l))}</span><button type="button" class="btn sm mk" data-go="maker">Open the loop maker</button></div>` +
    (o.source.kind === "slot" ? `<p class="sub fine">Steps you tap here are tried, not saved: save in the loop maker.</p>` : `<p class="sub fine">Tap a step to try it; nothing is saved here.</p>`);
  return `<article class="tile ms s-${size}" data-tile="music" data-size="${size}" data-owner="${o.id}" aria-label="Music, ${size}">${head}<div class="tb">${body}</div></article>`;
}

/* ------------------------------------------------------------ 3. the loop maker */

function seg(name: string, options: { label: string; on: boolean; dot?: string }[]) {
  return `<div class="seg" role="radiogroup" aria-label="${esc(name)}">${options.map((x) => `<button type="button" role="radio" aria-checked="${x.on}">${x.dot ? `<i class="vd" style="--vc:${x.dot}"></i>` : ""}${esc(x.label)}</button>`).join("")}</div>`;
}
const sw = (name: string, on: boolean) => `<button type="button" role="switch" class="sw" aria-checked="${on}" aria-label="${esc(name)}"><i></i></button>`;

function layers(l: Loop) {
  const progs = (Object.keys(PROGRESSIONS) as (keyof typeof PROGRESSIONS)[]).map((k) => {
    const p = PROGRESSIONS[k];
    return `<button type="button" role="radio" class="prog" aria-checked="${l.prog === k}"><b>${esc(p.name)}</b><span class="ch">${p.names.map((n) => `<i>${n}</i>`).join("")}</span></button>`;
  }).join("");
  return `<div class="layers" data-part="layers">` +
    `<div class="ly wide"><span class="lab2">Chords <span class="sub">A minor, one a bar</span></span><div class="progs" role="radiogroup" aria-label="Chords">${progs}</div></div>` +
    `<div class="ly"><span class="lab2">Pad</span>${sw("Pad", l.pad)}</div>` +
    `<div class="ly"><span class="lab2">Bass</span>${seg("Bass", (["off", "pulse", "drive"] as const).map((b) => ({ label: b === "off" ? "Off" : b === "pulse" ? "Pulse" : "Drive", on: l.bass === b })))}</div>` +
    `<div class="ly"><span class="lab2">Arpeggio</span>${seg("Arpeggio", ([0, 8, 16] as const).map((a) => ({ label: a ? `${a}ths` : "Off", on: l.arp === a })))}</div>` +
    `<div class="ly"><span class="lab2">Bells</span>${sw("Bells", l.bells)}</div>` +
    `<div class="ly wide"><span class="lab2">Voice <span class="sub">the arpeggio and Perc, in a faction's sound</span></span>${seg("Voice", VOICES.map((v) => ({ label: v, on: l.voice === v, dot: FACTION_HEX[v] })))}</div>` +
    `</div>`;
}

function slotsBar(o: MusicOwner, editing: number) {
  return `<div class="slots" data-part="slots" role="list" aria-label="Save slots">` + o.slots.map((s, i) => {
    const n = i + 1, onSite = o.source.kind === "slot" && o.source.n === n;
    if (!s) return `<div class="slotc empty" role="listitem"><span class="sn">${n}</span><b>Empty</b><span class="sub">Save the loop here</span><div class="sa"><button type="button" class="btn sm">Save here</button></div></div>`;
    return `<div class="slotc${n === editing ? " cur" : ""}" role="listitem"><span class="sn">${n}</span><b class="nm">${esc(s.name)}</b>${thumb(s.loop)}` +
      `<span class="sub">${s.loop.bpm} BPM · ${esc(PROGRESSIONS[s.loop.prog].name)}${onSite ? "" : ""}</span>${onSite ? '<span class="pill2 ok">On the site</span>' : ""}${n === editing ? '<span class="pill2 off">Open here</span>' : ""}` +
      `<div class="sa"><button type="button" class="btn sm">${n === editing ? "Save" : "Load"}</button><button type="button" class="btn sm ghost" aria-label="More for ${esc(s.name)}: rename, clear, play on the site">⋯</button></div></div>`;
  }).join("") + `</div>`;
}

export function makerHtml(o: MusicOwner, phone: boolean) {
  const editing = o.slots.findIndex(Boolean) + 1; // the first saved loop is open (Nova: Night shift); Wren: a preset
  const l = editing ? o.slots[editing - 1]!.loop : preset("lobby");
  const title = editing ? o.slots[editing - 1]!.name : "New loop (from Lobby)";
  const transport = `<div class="tr" data-part="transport"><button type="button" class="btn pri pp" aria-pressed="false" aria-label="Play the loop">${svg(PLAY, 16)}<span>Play</span></button>` +
    `<span class="nudge"><button type="button" class="btn sm" aria-label="Slower">−</button><b>${l.bpm} BPM</b><button type="button" class="btn sm" aria-label="Faster">+</button></span>` +
    seg("Groove", SWING.map((s) => ({ label: s.name, on: s.id === l.swing }))) +
    `<button type="button" class="btn sm presets" aria-haspopup="menu">Presets ▾</button></div>`;
  const presetList = `<div class="plist" data-part="presets" aria-label="Presets">${PRESETS.map((p) => `<span class="pi"><b>${esc(p.name)}</b><span class="sub">${esc(p.line)}</span></span>`).join("")}</div>`;
  const drums = phone
    ? `<div class="half" role="radiogroup" aria-label="Which half of the bar"><button type="button" role="radio" aria-checked="true" data-half="0">Steps 1–8</button><button type="button" role="radio" aria-checked="false" data-half="1">Steps 9–16</button></div>` +
      `<div class="halves" data-owner="${o.id}">${grid(l, DRUM_ROWS, { id: `${o.id}-ph0`, size: "phone", from: 0, count: PHONE_STEPS })}${grid(l, DRUM_ROWS, { id: `${o.id}-ph1`, size: "phone", from: PHONE_STEPS, count: PHONE_STEPS }).replace('class="grid', 'hidden class="grid')}</div>`
    : grid(l, DRUM_ROWS, { id: `${o.id}-maker`, size: "maker" });
  return `<section class="maker${phone ? " phone" : ""}" role="dialog" aria-label="Loop maker" data-owner="${o.id}" data-part="maker">` +
    `<header class="mh"><div><h3>Loop maker</h3><p class="sub">Editing: <b>${esc(title)}</b>${editing ? ` · slot ${editing}` : ""}</p></div><button type="button" class="btn sm ghost" aria-label="Close the loop maker">Close</button></header>` +
    transport + (phone ? "" : presetList) + `<p class="lab2">Drums <span class="sub">one bar, repeated</span></p>` + drums +
    `<p class="lab2">Music</p>` + layers(l) +
    `<p class="lab2">Save slots <span class="sub">${SLOT_COUNT} on your account; names up to ${NAME_MAX} characters</span></p>` + slotsBar(o, editing) +
    `<div class="mfoot"><label class="chk"><input type="checkbox"${o.source.kind === "slot" && o.source.n === editing ? " checked" : ""}> Play this loop on the site</label><span class="sub">Saved loops play on Home, Agent, Results and Cards &amp; Store. Watch plays the match music.</span></div></section>`;
}

/* ------------------------------------------------------------ the page */

const CSS = `
main { max-width: 1500px; }
.sheet-intro { max-width: 920px; font-size: 15px; line-height: 1.5; }
.sheet-intro li { margin: 3px 0; }
.ctl { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 26px; font: 700 13px var(--sans); background: var(--glass); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1px solid var(--glass-edge); }
.ctl button { border: 0; border-radius: 9px; padding: 5px 12px; font: 700 13px var(--sans); cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.ctl button[aria-pressed="true"] { background: var(--accent); color: #fff; box-shadow: none; }
.ctl a { color: var(--accent); font-weight: 700; }
section.msec { margin: 34px 0 10px; }
section.msec > h2 { font: 700 22px/1.2 var(--sans); margin: 0 0 6px; }
.msec > p.note { max-width: 900px; margin: 0 0 12px; font-size: 14px; line-height: 1.5; }
.who { font: 700 13px var(--sans); color: var(--muted); margin: 14px 0 6px; }
.lab2 { font: 700 12.5px var(--sans); margin: 8px 0 4px; display: block; }
.lab2 .sub { font-weight: 400; margin-left: 4px; }
.sub { color: var(--muted); font-size: 12.5px; }
.fine { font-size: 12px; margin: 0; }
.nm { font: 700 15px/1.2 var(--sans); display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pill2 { display: inline-flex; width: max-content; align-items: center; gap: 6px; font: 700 12px var(--sans); padding: 2px 9px; border-radius: 999px; }
.pill2::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.pill2.ok { color: color-mix(in srgb, var(--ok) 50%, var(--ink)); background: color-mix(in srgb, var(--ok) 14%, transparent); }
.pill2.off { color: var(--muted); background: var(--soft); }
.btn.ghost { box-shadow: none !important; background: transparent; }
.btn:focus-visible, .chip:focus-visible, .st:focus-visible, .seg button:focus-visible, .sw:focus-visible, .prog:focus-visible, .half button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
/* the still level */
.lvl { display: inline-flex; align-items: flex-end; gap: 2px; height: 14px; flex: none; }
.lvl i { width: 3px; border-radius: 1px; background: color-mix(in srgb, var(--muted) 55%, transparent); }
.lvl i:nth-child(1) { height: 6px; } .lvl i:nth-child(2) { height: 13px; } .lvl i:nth-child(3) { height: 9px; }
.lvl.on i { background: var(--accent); }
/* 1. the bar */
.bars { display: flex; flex-direction: row; flex-wrap: wrap; gap: 16px; align-items: center; margin: 0 0 18px; }
figure.barfrag { margin: 0; }
.barfrag { display: flex; gap: 6px; align-items: center; padding: 10px 14px; border-radius: 16px; background: var(--glass); box-shadow: inset 0 0 0 1px var(--glass-edge); }
.barfrag figcaption { font: 700 12px var(--sans); color: var(--muted); margin-left: 8px; max-width: 180px; }
.tbb { display: inline-flex; align-items: center; gap: 5px; height: 36px; min-width: 36px; justify-content: center; padding: 0 10px; border: 0; border-radius: 999px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); font: 700 13px var(--sans); cursor: pointer; position: relative; }
.tbb[data-state="off"] { color: var(--muted); }
.tbb .off { position: absolute; left: 9px; right: 9px; top: 50%; height: 2px; background: currentColor; transform: rotate(-35deg); border-radius: 1px; }
.tbb[data-state="ready"] { box-shadow: inset 0 0 0 1.5px var(--accent); }
.pop.mpop { position: static; width: 340px; display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border-radius: 18px; background: var(--glass); backdrop-filter: blur(26px) saturate(180%); -webkit-backdrop-filter: blur(26px) saturate(180%); box-shadow: 0 14px 40px rgba(30,30,90,.24), inset 0 0 0 1px var(--glass-edge); }
:root[data-theme="dark"] .pop.mpop { background: color-mix(in srgb, var(--glass) 70%, #0b0f24); }
.pop p { margin: 0; } .pop .lab2 { margin: 4px 0 0; } .pop > .btn { align-self: flex-start; }
.panels { overflow-x: auto; display: flex; flex-wrap: wrap; gap: 28px; align-items: flex-start; }
.now { display: flex; align-items: center; gap: 10px; min-width: 0; }
.now .nowt { display: flex; flex-direction: column; min-width: 0; }
.now.big .nm { font-size: 18px; }
.prow { display: flex; align-items: center; gap: 12px; }
.vol { display: flex; align-items: center; gap: 8px; flex: 1; } .vol input { flex: 1; accent-color: var(--accent); min-width: 0; }
.btn.pp { gap: 6px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 3px 11px 3px 9px; border: 0; border-radius: 999px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); font: 700 12.5px var(--sans); color: var(--ink); cursor: pointer; max-width: 100%; }
.chip[aria-checked="true"] { background: color-mix(in srgb, var(--accent) 18%, var(--soft)); box-shadow: inset 0 0 0 2px var(--accent); }
.chip:disabled { color: var(--muted); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--edge) 60%, transparent); cursor: default; font-weight: 400; }
.sn { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: 6px; font: 700 11px var(--sans); background: color-mix(in srgb, var(--ink) 10%, transparent); flex: none; }
/* 2. the tile, on the 1440 px grid */
.sgrid { --u: ${MUSIC_UNIT}px; --g: ${MUSIC_GAP}px; display: grid; grid-template-columns: repeat(5, var(--u)); grid-auto-rows: var(--u); gap: var(--g); }
.scroll { overflow-x: auto; padding-bottom: 6px; }
.sgrid .s-S { grid-area: 1 / 1 / 2 / 2; } .sgrid .s-M { grid-area: 1 / 2 / 2 / 4; } .sgrid .s-L { grid-area: 1 / 4 / 3 / 6; }
.tile.ms { padding: 12px 14px; gap: 6px; border-radius: 22px; margin: 0; height: 100%; min-height: 0; }
.tile.ms header { gap: 6px; min-height: 26px; } .tile.ms h3 { font-size: 14.5px; }
.tile.ms .tb { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.tile.ms .foot { display: flex; gap: 8px; align-items: center; }
.tile.ms .btn.sm { padding: 5px 12px; font-size: 12.5px; min-height: 30px; }
.tile.ms.s-S .now { flex-direction: column; align-items: flex-start; gap: 6px; } .tile.ms.s-S .nowt { width: 100%; }
.tile.ms.s-S .tb { justify-content: space-between; }
.lhead { display: flex; align-items: center; gap: 10px; justify-content: space-between; } .lhead .now { flex: 1; }
.tline { display: flex; align-items: center; gap: 12px; } .tline .mk { margin-left: auto; }
.nudge { display: inline-flex; align-items: center; gap: 6px; } .nudge .btn.sm { width: 30px; min-height: 30px; padding: 0; font-size: 16px; } .nudge b { min-width: 64px; text-align: center; font-size: 13.5px; }
/* the drum grid */
.grid { --cell: 22px; --gap: 3px; display: flex; flex-direction: column; gap: var(--gap); }
.gr { display: grid; grid-template-columns: var(--lw, 52px) repeat(var(--n), var(--cell)); gap: var(--gap); align-items: center; }
.gl { font: 700 11.5px var(--sans); color: var(--muted); white-space: nowrap; }
.st { width: var(--cell); height: var(--cell); padding: 0; border: 0; border-radius: 5px; cursor: pointer; background: color-mix(in srgb, var(--ink) 7%, transparent); box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ink) 72%, transparent); }
.st.beat { box-shadow: inset 0 0 0 2.5px color-mix(in srgb, var(--ink) 80%, transparent); }
.st[aria-pressed="true"] { background: var(--accent); box-shadow: inset 0 -2px 0 rgba(0,0,0,.18); }
:root[data-theme="dark"] .st[aria-pressed="true"] { background: #8fa0ff; }
.st.head { outline: 2px solid color-mix(in srgb, var(--warn) 80%, var(--ink)); outline-offset: 1px; }
.gn { font: 400 10.5px var(--sans); color: var(--muted); text-align: left; }
.gr.nums { margin-top: -1px; }
.g-tile { --cell: 20px; --gap: 4px; --lw: 42px; }
.tile.ms.s-L { padding-left: 12px; padding-right: 12px; }
.g-tile .gl { font-size: 11px; }
.g-maker { --cell: 44px; --gap: 6px; --lw: 64px; }
.grid[hidden] { display: none; }
.g-phone { --cell: 34px; --gap: 5px; --lw: 54px; }
/* 3. the loop maker */
.maker { width: 1040px; flex: none; display: flex; flex-direction: column; gap: 6px; padding: 18px 22px 20px; border-radius: 26px; background: var(--glass); backdrop-filter: blur(28px) saturate(180%); -webkit-backdrop-filter: blur(28px) saturate(180%); box-shadow: 0 18px 50px rgba(30,30,90,.22), inset 0 0 0 1px var(--glass-edge); }
:root[data-theme="dark"] .maker { background: color-mix(in srgb, var(--glass) 75%, #0b0f24); }
.mh { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; } .mh h3 { margin: 0; font: 700 20px var(--sans); } .mh p { margin: 2px 0 0; }
.tr { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; margin: 6px 0; }
.seg { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 3px; border-radius: 12px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); }
.seg button { display: inline-flex; align-items: center; gap: 6px; border: 0; border-radius: 9px; min-height: 28px; padding: 3px 10px; font: 700 12.5px var(--sans); background: transparent; color: var(--ink); cursor: pointer; }
.seg button[aria-checked="true"] { background: var(--accent); color: #fff; }
.vd { width: 10px; height: 10px; border-radius: 50%; background: var(--vc); box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--ink) 40%, transparent); }
.sw { width: 44px; height: 26px; border: 0; border-radius: 999px; padding: 3px; cursor: pointer; background: color-mix(in srgb, var(--ink) 18%, transparent); box-shadow: inset 0 0 0 1.5px var(--edge); display: inline-flex; }
.sw i { width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); }
.sw[aria-checked="true"] { background: var(--accent); box-shadow: none; justify-content: flex-end; }
.layers { display: grid; grid-template-columns: repeat(4, minmax(0, auto)); gap: 8px 26px; align-items: start; justify-content: start; }
.ly { display: flex; flex-direction: column; gap: 4px; } .ly .lab2 { margin: 0; } .ly.wide { grid-column: 1 / -1; }
.progs { display: flex; flex-wrap: wrap; gap: 8px; }
.prog { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; padding: 7px 11px; border: 0; border-radius: 12px; cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); font: 700 13px var(--sans); }
.prog[aria-checked="true"] { box-shadow: inset 0 0 0 2px var(--accent); background: color-mix(in srgb, var(--accent) 14%, var(--soft)); }
.prog .ch { display: flex; gap: 4px; } .prog .ch i { font: 400 12px var(--sans); font-style: normal; padding: 0 5px; border-radius: 5px; background: color-mix(in srgb, var(--ink) 8%, transparent); }
.plist { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px 14px; padding: 10px 12px; border-radius: 14px; background: color-mix(in srgb, var(--ink) 4%, transparent); box-shadow: inset 0 0 0 1px var(--line); }
.plist .pi { display: flex; flex-direction: column; font-size: 12.5px; } .plist .pi .sub { font-size: 12px; }
.slots { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; }
.slotc { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 16px; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); min-width: 0; }
.slotc.cur { box-shadow: inset 0 0 0 2px var(--accent); }
.slotc.empty { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--edge) 60%, transparent); background: transparent; }
.slotc .sa { display: flex; gap: 6px; margin-top: auto; padding-top: 4px; }
.thumb .tb0 { fill: color-mix(in srgb, var(--ink) 8%, transparent); } .thumb rect:not(.tb0) { fill: var(--accent); }
.mfoot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-top: 8px; }
.chk { display: inline-flex; gap: 8px; align-items: center; font: 700 13.5px var(--sans); } .chk input { width: 18px; height: 18px; accent-color: var(--accent); }
.maker.phone { width: 390px; padding: 14px 16px 16px; border-radius: 22px; }
.maker.phone .layers { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.maker.phone .slots { grid-template-columns: minmax(0, 1fr); gap: 6px; }
.maker.phone .slotc { flex-direction: row; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 8px 10px; }
.maker.phone .slotc .sa { margin: 0 0 0 auto; padding: 0; }
.maker.phone .slotc.empty .sub { display: none; }
.maker.phone .tr { gap: 10px; }
.half { display: flex; gap: 6px; } .half button { flex: 1; min-height: 36px; border: 0; border-radius: 10px; font: 700 13px var(--sans); background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); cursor: pointer; }
.half button[aria-checked="true"] { background: color-mix(in srgb, var(--accent) 18%, var(--soft)); box-shadow: inset 0 0 0 2px var(--accent); }
.makers { display: flex; flex-wrap: wrap; gap: 28px; align-items: flex-start; }
table.where { border-collapse: collapse; font-size: 13.5px; max-width: 980px; background: var(--glass); border-radius: 14px; overflow: hidden; }
table.where th, table.where td { text-align: left; padding: 7px 12px; border-bottom: 1px solid var(--line); vertical-align: top; }
table.where th { font-weight: 700; }
@media (max-width: 900px) { .ctl { padding: 8px 14px; } }
`;

const JS = String.raw`
(function () {
  var root = document.documentElement, q = new URLSearchParams(location.search);
  function theme(t) { root.setAttribute('data-theme', t); document.querySelectorAll('[data-theme-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-btn') === t)); }); }
  document.querySelectorAll('[data-theme-btn]').forEach(function (b) { b.addEventListener('click', function () { theme(b.getAttribute('data-theme-btn')); }); });
  theme(q.get('theme') === 'dark' ? 'dark' : 'light');
  if (q.has('still')) document.querySelector('.ctl').style.position = 'static';
  // A step toggles (design only: no sound). Arrow keys move along the grid, Space / Enter toggle (a button's own).
  document.addEventListener('click', function (e) {
    var st = e.target.closest('.st'); if (st) { st.setAttribute('aria-pressed', String(st.getAttribute('aria-pressed') !== 'true')); return; }
    var h = e.target.closest('.half button');
    if (h) { var box = h.closest('.maker'); box.querySelectorAll('.half button').forEach(function (b) { b.setAttribute('aria-checked', String(b === h)); }); box.querySelectorAll('.halves .grid').forEach(function (g, i) { g.hidden = String(i) !== h.getAttribute('data-half'); }); }
  });
  document.addEventListener('keydown', function (e) {
    var st = e.target.closest && e.target.closest('.st'); if (!st) return;
    var row = st.parentElement, cells = [].slice.call(row.querySelectorAll('.st')), i = cells.indexOf(st), rows = [].slice.call(row.parentElement.querySelectorAll('.gr:not(.nums)')), r = rows.indexOf(row), t = null;
    if (e.key === 'ArrowRight') t = cells[i + 1]; if (e.key === 'ArrowLeft') t = cells[i - 1];
    if (e.key === 'ArrowDown' && rows[r + 1]) t = rows[r + 1].querySelectorAll('.st')[i]; if (e.key === 'ArrowUp' && rows[r - 1]) t = rows[r - 1].querySelectorAll('.st')[i];
    if (t) { t.focus(); e.preventDefault(); }
  });
  window.__musicReady = true;
})();
`;

export function musicSheetPage(): string {
  const art = homeArt();
  const [nova, wren] = MUSIC_OWNERS as [MusicOwner, MusicOwner];
  const bar = `<div class="bars">` +
    `<figure class="barfrag" data-part="bar">${barButton("off", "")}<figcaption>Off: the slash; a press switches it on</figcaption></figure>` +
    `<figure class="barfrag" data-part="bar">${barButton("ready", "Lobby")}<figcaption>Ready: on, starts on the first click anywhere (browsers need one)</figcaption></figure>` +
    `<figure class="barfrag" data-part="bar">${barButton("playing", "Night shift")}<figcaption>Playing: a still level; its name says what</figcaption></figure></div>`;
  const panels = `<div class="panels">${MUSIC_OWNERS.map((o) => `<div><p class="who">${esc(o.who)}</p>${panelHtml(o)}</div>`).join("")}</div>`;
  const tiles = MUSIC_OWNERS.map((o) => `<p class="who">${esc(o.who)}</p><div class="scroll"><div class="sgrid">${(["S", "M", "L"] as Size[]).map((s) => musicTile(s, o)).join("")}</div></div>`).join("");
  const makers = `<p class="who">${esc(nova.who)} · 1440 px</p><div class="scroll">${makerHtml(nova, false)}</div>` +
    `<div class="makers scroll"><div><p class="who">Nova on a phone (390 px): half a bar at a time</p>${makerHtml(nova, true)}</div><div><p class="who">Wren on a phone: no loops yet, a new loop from Lobby</p>${makerHtml(wren, true)}</div></div>`;
  const where = `<table class="where"><thead><tr><th>Where</th><th>What plays</th><th>Who chooses</th></tr></thead><tbody>
<tr><td>Home, Agent, Results, Cards &amp; Store</td><td>The site music: Lobby by default; or the arena theme, one of your five loops, or your loops shuffled</td><td>You, in the Music panel (saved on your account)</td></tr>
<tr><td>Watch and Full screen</td><td>The match music, as today: it follows the match (calm, building, peak) in the acting side's voice</td><td>Nobody: everyone watching hears the same score</td></tr>
<tr><td>Watch live on Home</td><td>Silent, as decided (owner 2026-11-12)</td><td>—</td></tr>
<tr><td>Pack opening</td><td>The site music keeps playing, dipped under the opening's sounds (as the match music dips under effects)</td><td>—</td></tr>
<tr><td>The loop maker</td><td>The loop being edited, from Play; the site music pauses while it plays and comes back after</td><td>You</td></tr>
</tbody></table>`;
  return `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Season 1 music tool</title>
<style>
${bCss(art)}
${CSS}
</style></head><body>
<div class="ctl" role="toolbar" aria-label="Sheet controls"><span>Theme</span><button type="button" data-theme-btn="light" aria-pressed="true">Light</button><button type="button" data-theme-btn="dark" aria-pressed="false">Dark</button>
<span style="margin-left:12px">Parts:</span><a href="#bar">Top bar and panel</a> <a href="#tile">Home tile</a> <a href="#maker">Loop maker</a> <a href="#where">What plays where</a></div>
<main id="main">
<div class="top"><div><h1>Season 1 music tool: the spec, drawn</h1></div></div>
<div class="sheet-intro"><p>A design sheet for the owner's approval (render session 110; the plan's phase 1 step 6). <b>Nothing here plays a sound and nothing is built into <code>home.html</code></b>: the tool is built only after the spec is approved. The steps toggle and the phone's half-bar switch works, so the grid's feel can be judged. The prose is <code>render/season1/MUSIC.md</code>; the model every loop on this page passes is <code>src/musicSpec.ts</code>.</p>
<ul><li><b>Fun and simple, not a full sequencer</b> (owner 2026-10-10): one bar of drums on six rows, repeated; four music layers with a few settings each; a tempo nudge and a groove. No piano roll, no song arrangement, no recording, no uploads.</li>
<li><b>Code-made sound only</b> (owner 2026-10-03): the same synthesised voices as the match music. The arena's own music is three presets of this model (calm, building, peak), proved step for step against the engine, so every loop starts as an edit of the game's own music.</li>
<li><b>Five save slots</b> on the account. A saved loop can play on the site's pages; matches keep the match music.</li>
<li><b>Nothing plays or moves by itself.</b> Music waits for a first click (as today); the level beside a playing source is still; the playhead moves only while you press Play in the loop maker.</li></ul></div>
<section class="msec" id="bar"><h2>1. The top-bar button and its panel</h2><p class="note">Music is a top-bar button on every page since layout C (owner 2026-11-29, point 4). The button shows the state; its panel is the player: what is playing, play / pause, the volume, the choice of what plays on the site, and the way into the loop maker.</p>${bar}${panels}</section>
<section class="msec" id="tile"><h2>2. The Home tile, S / M / L (optional; call 1)</h2><p class="note">Not on the default board: an owner adds it with Edit board. S is what is playing with play / pause; M adds the choices; L adds the drum grid of what is playing (all six rows), a tempo nudge and the groove, to try a change without opening the loop maker. Its one button is secondary (the board's one filled button follows the loop).</p>${tiles}</section>
<section class="msec" id="maker"><h2>3. The loop maker (call 2: a large panel, no new menu item)</h2><p class="note">Opens from the panel, the tile's arrow, or L. Top to bottom: the transport (Play is its one filled button), the presets, the drums, the music layers, the five slots, and whether this loop plays on the site. On a phone the grid shows half a bar (8 steps) so every step stays a ${34} px target.</p>${makers}</section>
<section class="msec" id="where"><h2>4. What plays where</h2>${where}</section>
</main>
${art.defs}
<script>window.__LOOPS = ${JSON.stringify(Object.fromEntries(PRESETS.map((p) => [p.id, encodeLoop(p.loop)]))).replace(/</g, "\\u003c")};</script>
<script>${JS}</script>
</body></html>`;
}

export { TEMPO };
