// The optional Music tile on the Season 1 Home (render session 120; MUSIC.md "The sizes", the owner-approved spec):
// not on the default board, added with Edit board, removable there.
//   S  what is playing, and Play / Pause.
//   M  S, plus the choices (Lobby and the saved slots; the current source if it is the Arena theme or Shuffle).
//   L  M, plus the drum grid of what is playing (six rows, 20 px keys 24 px apart), the tempo nudge, the groove and
//      Open the loop maker. Steps tapped here are tried, not saved: they change what plays now, never a slot.
// Its buttons are secondary (the Home's one filled button still follows the loop: start, claim, open, tune), and it
// keeps the normal glass look; the loop maker's orange stays the instrument's.
//
// The tile's insides are one plain-JavaScript source (MUSIC_TILE_SOURCE): the page's music runtime (loopMaker.ts,
// window.S1_MUSIC) draws it live from its own state, and this module runs the same text at build time for the page's
// first paint, the fit checks and the tests. Nothing here plays sound.
//
// Pure: strings out. Fenced off: nothing outside render/season1/ imports it.

import { ICONS, esc } from "../../src/site/siteModel.js";
import { LOOP_CHECK_SOURCE, STEPS, type Loop, type Slot } from "./musicSpec.js";
import { MUSIC_STATE_SOURCE, musicSeed } from "./loopMaker.js";
import type { Size } from "./homeSpec.js";

/** A drum key's side and pitch on the tile (MUSIC.md: 20 px keys, 24 px apart). */
export const MT_KEY = 20;
export const MT_PITCH = 24;
/** The row names' column. */
export const MT_LABEL_W = 44;
/** The width a whole bar needs (the labels' column, then 16 keys each a pitch wide); narrower, the tile shows half a
 * bar with a switch. */
export const MT_FULL_W = MT_LABEL_W - (MT_PITCH - MT_KEY) + MT_PITCH * STEPS;

/** What the tile shows: the music runtime's state, as plain data. */
export interface MusicTileView {
  /** What plays (or would): its name, and where it comes from. */
  name: string;
  /** The loop on the grid's name (Shuffle: the loop it would play). */
  gridName?: string;
  from: string;
  playing: boolean;
  muted: boolean;
  /** Paused while the owner watches a match. */
  held: boolean;
  /** The owner's choice (lobby | arena | shuffle | slot:N). */
  source: string;
  slots: ({ n: number; name: string } | null)[];
  /** The loop on the grid: what plays now, with any tries. */
  loop: Loop;
  tried: boolean;
  /** Half a bar at a time (0: steps 1-8, 1: 9-16) when the whole bar doesn't fit; full = the whole bar. */
  full: boolean;
  half: 0 | 1;
  /** The key that holds the grid's one tab stop. */
  focus: { row: string; step: number };
}

export const MUSIC_TILE_SOURCE = String.raw`
  var MT_PITCH = ${MT_PITCH}, MT_FULL_W = ${MT_FULL_W};
  function mtE(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var MT_PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5v14l12-7z" fill="currentColor"/></svg>';
  var MT_PAUSE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
  // The still level beside a playing source (three bars; it never moves: nothing on the site moves by itself).
  function mtLevel(on) { return '<span class="mlvl' + (on ? ' on' : '') + '" aria-hidden="true"><i></i><i></i><i></i></span>'; }
  function mtState(v) { return v.playing ? 'playing' : v.held ? 'paused while you watch' : v.muted ? 'off' : 'ready'; }
  // S: what is playing (the headline) and where it comes from.
  function mtNow(v) {
    var st = mtState(v);
    return '<div class="fx mt-now" data-fact="nowPlaying">' + mtLevel(v.playing) + '<div class="mt-nt"><b class="mt-nm" title="' + mtE(v.name) + '">' + mtE(v.name) + (v.tried ? '<span class="mt-tag">tried</span>' : '') + '</b>' +
      '<span class="sub" title="' + mtE(v.from + ' · ' + st) + '">' + mtE(v.from) + (v.playing ? '' : ' · ' + st) + '</span></div></div>';
  }
  function mtPlayBtn(v) {
    return '<button type="button" class="btn sm mt-pp" data-mt="play" aria-pressed="' + v.playing + '" aria-label="' + (v.playing ? 'Pause ' : 'Play ') + mtE(v.name) + '">' + (v.playing ? MT_PAUSE : MT_PLAY) + '<span>' + (v.playing ? 'Pause' : 'Play') + '</span></button>';
  }
  // M: the choices, one radio group (arrow keys move and choose, as the panel's). Lobby, the source if it is the
  // Arena theme or Shuffle (so the one chosen always shows), then the saved slots; empty slots are not drawn.
  function mtChoices(v) {
    function chip(val, label, title) {
      var on = v.source === val;
      return '<button type="button" role="radio" class="mt-c" data-mt-src="' + val + '" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" title="' + mtE(title) + '">' + label + '</button>';
    }
    var saved = v.slots.filter(Boolean);
    var cs = chip('lobby', 'Lobby', "Lobby, the site's own music");
    if (v.source === 'arena') cs += chip('arena', 'Arena theme', 'The match music, calm');
    if (v.source === 'shuffle') cs += chip('shuffle', 'Shuffle', 'Your loops, shuffled');
    cs += saved.map(function (s) { return chip('slot:' + s.n, '<span class="sn">' + s.n + '</span><span class="mt-cn">' + mtE(s.name) + '</span>', 'Slot ' + s.n + ': ' + s.name); }).join('');
    // Nothing checked would leave the group with no tab stop: the first chip takes it.
    if (!/aria-checked="true"/.test(cs)) cs = cs.replace('tabindex="-1"', 'tabindex="0"');
    var none = saved.length ? '' : '<span class="sub mt-hint">No loops yet: make one in the loop maker.</span>';
    return '<div class="fx mt-ch" data-fact="musicSlots"><span class="mt-l mt-chl" aria-hidden="true">Plays on the site</span><div class="mt-cs" role="radiogroup" aria-label="Plays on the site">' + cs + '</div>' + none + '</div>';
  }
  // L: the drum grid of what plays (one tab stop; the arrow keys move, Space or Enter toggles), the tempo nudge and
  // the groove, then Open the loop maker (with the tries, when there are any).
  function mtGrid(v) {
    var from = v.full ? 0 : v.half * 8, count = v.full ? 16 : 8, cols = [];
    for (var i = 0; i < count; i++) cols.push(from + i);
    var fr = v.focus && cols.indexOf(v.focus.step) >= 0 ? v.focus : { row: LC_ROWS[0], step: from };
    var rows = LC_ROWS.map(function (r) {
      return '<div class="mt-gr" role="row"><span class="mt-gl" role="rowheader">' + LC_ROW_NAME[r] + '</span>' + cols.map(function (c) {
        var on = v.loop.drums[r].charAt(c) === 'x';
        return '<span role="gridcell"><button type="button" class="mt-k' + (c % 4 === 0 ? ' beat' : '') + '" data-mt-row="' + r + '" data-mt-step="' + c + '" aria-pressed="' + on + '" aria-label="' + LC_ROW_NAME[r] + ', step ' + (c + 1) + '" tabindex="' + (fr.row === r && fr.step === c ? 0 : -1) + '"></button></span>';
      }).join('') + '</div>';
    }).join('');
    // Under the grid: the beat numbers for a whole bar; for half a bar, the switch in their place (it names the steps).
    var nums = v.full ? '<div class="mt-gr mt-nums" aria-hidden="true"><span class="mt-gl"></span>' + cols.map(function (c) { return '<span>' + (c % 4 === 0 ? c + 1 : '') + '</span>'; }).join('') + '</div>' : '';
    var under = v.full ? '' : '<span class="mt-half" role="group" aria-label="Which half of the bar"><button type="button" data-mt-half="0" aria-pressed="' + (v.half === 0) + '">Steps 1–8</button><button type="button" data-mt-half="1" aria-pressed="' + (v.half === 1) + '">Steps 9–16</button></span>';
    // Half a bar leaves room beside the grid: the switch stands there, not in a row of its own.
    return '<div class="mt-gw"><div class="mt-grid" role="grid" aria-label="Drums of ' + mtE(v.gridName || v.name) + ', steps ' + (from + 1) + ' to ' + (from + count) + '" style="--n:' + count + '">' + rows + nums + '</div>' + under + '</div>';
  }
  function mtMaker(v) {
    var l = v.loop;
    var tempo = '<span class="mt-tempo" role="group" aria-label="Tempo"><button type="button" class="btn sm mt-n" data-mt-tempo="-1" aria-label="Slower"' + (l.bpm <= LC_TEMPO.min ? ' disabled' : '') + '>−</button><b aria-live="polite">' + l.bpm + ' BPM</b><button type="button" class="btn sm mt-n" data-mt-tempo="1" aria-label="Faster"' + (l.bpm >= LC_TEMPO.max ? ' disabled' : '') + '>+</button></span>';
    var short = { straight: 'Straight', light: 'Light', heavy: 'Heavy' };
    var groove = '<span class="mt-groove" role="radiogroup" aria-label="Groove"><span class="mt-l" aria-hidden="true">Groove</span>' + LC_SWING.map(function (id) {
      var on = l.swing === id;
      return '<button type="button" role="radio" data-mt-swing="' + id + '" aria-checked="' + on + '" tabindex="' + (on ? 0 : -1) + '" aria-label="' + MS_SWING_NAME[id] + '">' + short[id] + '</button>';
    }).join('') + '</span>';
    var line = v.tried
      ? '<span class="sub mt-tl" role="status">Tried, not saved.</span><button type="button" class="btn sm" data-mt="reset">Undo tries</button>'
      : '<span class="sub mt-tl" role="status">Tap a step to try it. Tries aren\'t saved.</span>';
    return '<div class="fx mt-mk" data-fact="musicMaker">' + mtGrid(v) + '<div class="mt-row">' + tempo + groove + '</div>' +
      '<div class="mt-row mt-foot"><button type="button" class="btn sm mt-open" data-mt="maker">' + (v.tried ? 'Keep it in the loop maker' : 'Open the loop maker') + '</button>' + line + '</div></div>';
  }
  // The tile's insides at a size.
  function mtBody(size, v) {
    if (size === 'S') return mtNow(v) + '<div class="mt-foot1">' + mtPlayBtn(v) + '</div>';
    var head = '<div class="mt-head">' + mtNow(v) + mtPlayBtn(v) + '</div>';
    return head + mtChoices(v) + (size === 'L' ? mtMaker(v) : '');
  }
  // Whether the whole bar fits a grid this wide (else half a bar, with the switch).
  function mtFits(width) { return width >= MT_FULL_W; }
`;

type MT = ReturnType<typeof makeMt>;
// Made on first use, not at import: loopMaker.ts reaches this module back through musicSheet.ts and homeFacts.ts, so
// its sources may not be defined yet while the modules load.
function makeMt() {
  return new Function(`${LOOP_CHECK_SOURCE}; ${MUSIC_STATE_SOURCE}; ${MUSIC_TILE_SOURCE}; return { mtBody, mtNow, mtChoices, mtMaker, mtFits, msSiteLoop, msPlayable, msSourceName, msSourceFrom };`)() as {
  mtBody(size: Size, v: MusicTileView): string;
  mtNow(v: MusicTileView): string;
  mtChoices(v: MusicTileView): string;
  mtMaker(v: MusicTileView): string;
  mtFits(width: number): boolean;
  msSiteLoop(source: string, slots: (Slot | null)[], n?: number): { loop: Loop; name: string; n: number };
  msPlayable(source: string, slots: (Slot | null)[]): string;
  msSourceName(source: string, slots: (Slot | null)[]): string;
  msSourceFrom(source: string): string;
  };
}
let mtCache: MT | null = null;
const mt = (): MT => (mtCache ??= makeMt());
export const mtBody = (size: Size, v: MusicTileView) => mt().mtBody(size, v);
export const mtNow = (v: MusicTileView) => mt().mtNow(v);
export const mtChoices = (v: MusicTileView) => mt().mtChoices(v);
export const mtMaker = (v: MusicTileView) => mt().mtMaker(v);
export const mtFits = (width: number) => mt().mtFits(width);

/** The view before anything plays (the page's first paint, the fit checks): the owner's stored music, ready. */
export function seedView(owner: string): MusicTileView {
  const seed = musicSeed()[owner] ?? { source: "lobby", slots: [null, null, null, null, null] };
  const play = mt().msPlayable(seed.source, seed.slots);
  const it = mt().msSiteLoop(play, seed.slots, 0);
  return {
    name: mt().msSourceName(play, seed.slots), from: mt().msSourceFrom(play), playing: false, muted: false, held: false,
    source: seed.source, slots: seed.slots.map((s) => (s ? { n: s.n, name: s.name } : null)), loop: it.loop, tried: false,
    full: true, half: 0, focus: { row: "kick", step: 0 },
  };
}

/** The tile's question and its arrow (Edit board's controls are the page's own). */
export const MUSIC_TILE_QUESTION = "What's playing, and can I make my own?";

/** The whole tile, as the Home's board draws it: the header (its name, the question, the arrow opening the loop
 * maker, Edit board's controls with Remove), then the insides. `edit` is the page's editControls for this tile. */
export function musicTileHtml(size: Size, owner: string, edit: string): string {
  const v = seedView(owner);
  return `<article class="tile sheet s-${size} mtile" data-tile="music" data-size="${size}" data-optional="" style="--c:#3aa6ff" aria-labelledby="h-music">` +
    `<header><h3 id="h-music">Music</h3>` +
    `<button type="button" class="qb" aria-expanded="false" aria-controls="q-music" aria-label="What is Music for?">?</button>` +
    `<button type="button" class="open" data-mt="maker" aria-label="Open the loop maker"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS.arrow}</svg></button>` +
    edit + `</header>` +
    `<p class="q" id="q-music">${esc(MUSIC_TILE_QUESTION)} What plays on the site's pages, from Lobby or your own loops; at L, try a change to its drums, tempo and groove without saving.</p>` +
    `<div class="mt-body" data-mt-body data-audio-ctl>${mt().mtBody(size, v)}</div>` +
    `</article>`;
}

/** The tile's look: the Home's glass and its accent; nothing in it moves by itself. */
export const MUSIC_TILE_CSS = `
.mtile .mt-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.mtile.s-S .mt-body { justify-content: space-between; }
/* The arrow is a button (it opens the loop maker over the page, not another page), drawn as the other tiles' links. */
.mtile button.open { border: 0; padding: 0; cursor: pointer; font: inherit; background: transparent; }
.mt-now { display: flex; align-items: center; gap: 10px; min-width: 0; }
.mt-nt { display: flex; flex-direction: column; min-width: 0; line-height: 1.25; }
.mt-nm { font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mtile.s-S .mt-nm { font-size: 16px; }
.mt-nt .sub { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mtile.s-S .mt-nt .sub { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.mt-tag { margin-left: 6px; padding: 0 6px; border-radius: 999px; font-size: 11px; font-weight: 700; vertical-align: 1px; background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--ink); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 55%, transparent); }
.mt-head { display: flex; align-items: center; gap: 10px; } .mt-head .mt-now { flex: 1 1 auto; }
.mt-pp { display: inline-flex; align-items: center; gap: 6px; flex: none; min-height: 32px; padding: 5px 14px; }
.mt-foot1 { display: flex; }
.mt-ch { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
/* M: the choices sit at the tile's foot under their name; L has no room for the name (the group is named for
   assistive tech at every size). */
.mtile.s-M .mt-ch { margin-top: auto; } .mtile:not(.s-M) .mt-chl { display: none; }
.mt-cs { display: flex; flex-wrap: nowrap; gap: 6px; min-width: 0; }
/* One row: a long list shortens the names (each in full in its title and accessible name; the panel lists them). */
.mt-c { flex: 0 1 auto; min-width: 0; overflow: hidden; display: inline-flex; align-items: center; gap: 6px; max-width: 100%; min-height: 30px; padding: 3px 11px 3px 8px; border: 0; border-radius: 999px; cursor: pointer; font: 700 12.5px var(--sans); color: var(--ink); background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); }
.mt-c:first-child { flex: none; padding-left: 11px; }
.mt-c .mt-cn { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* The picked choice: the accent deepened, so its white text holds 4.5:1 in both themes (the plain accent is 4.4:1 in
   light and 3.2:1 in dark under white). */
.mt-c[aria-checked="true"] { color: #fff; background: var(--mt-pick); box-shadow: none; }
.mtile { --mt-pick: color-mix(in srgb, var(--accent) 74%, #000); }
.mt-c .sn { flex: none; display: inline-grid; place-items: center; min-width: 18px; height: 18px; border-radius: 6px; font: 700 11px var(--sans); background: color-mix(in srgb, var(--ink) 10%, transparent); }
.mt-c[aria-checked="true"] .sn { background: rgba(0,0,0,.28); color: #fff; }
.mt-hint { line-height: 1.35; }
/* L: the drum grid (MUSIC.md: 20 px keys, 24 px apart), the glass's own colours: an off key outlined, an on key
   filled with the site's accent and marked with a dark bar (never colour alone). */
.mtile.s-L { padding-left: 12px; padding-right: 12px; }
.mtile.s-L .mt-body { gap: 6px; }
.mt-mk { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.mt-grid { display: flex; flex-direction: column; gap: ${MT_PITCH - MT_KEY}px; }
.mt-gr { display: grid; grid-template-columns: ${MT_LABEL_W - (MT_PITCH - MT_KEY)}px repeat(var(--n), ${MT_KEY}px); gap: ${MT_PITCH - MT_KEY}px; align-items: center; }
.mt-gr > span[role="gridcell"] { display: block; width: ${MT_KEY}px; height: ${MT_KEY}px; }
.mt-gl { font: 700 11px var(--sans); color: var(--muted); white-space: nowrap; }
.mt-k { display: block; width: ${MT_KEY}px; height: ${MT_KEY}px; padding: 0; border: 0; border-radius: 5px; cursor: pointer; background: color-mix(in srgb, var(--ink) 6%, transparent); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--ink) 58%, transparent); }
.mt-k.beat { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--ink) 74%, transparent); }
.mt-k[aria-pressed="true"] { background: var(--accent); box-shadow: inset 0 -4px 0 rgba(0,0,0,.42); }
:root[data-theme="dark"] .mt-k[aria-pressed="true"] { background: #8fa0ff; box-shadow: inset 0 -4px 0 rgba(10,12,40,.62); }
.mt-k:focus-visible { outline: 2.5px solid var(--accent); outline-offset: 2px; }
.mt-nums > span { font: 400 11px var(--sans); color: var(--muted); }
.mt-nums { margin-top: -2px; }
.mt-gw { display: flex; align-items: flex-start; gap: 12px; }
.mt-half { display: flex; flex-direction: column; gap: 6px; }
.mt-half button, .mt-groove button { min-height: 26px; min-width: 26px; padding: 2px 9px; border: 0; border-radius: 8px; cursor: pointer; font: 700 12px var(--sans); color: var(--ink); background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); }
.mt-half button[aria-pressed="true"], .mt-groove button[aria-checked="true"] { color: #fff; background: var(--mt-pick); box-shadow: none; }
.mt-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; min-width: 0; }
.mt-l { font: 700 11.5px var(--sans); color: var(--muted); margin-right: 2px; }
.mt-tempo, .mt-groove { display: inline-flex; align-items: center; gap: 5px; }
.mt-n { width: 28px; min-height: 28px; padding: 0; font-size: 16px; line-height: 1; }
.mt-tempo b { min-width: 58px; text-align: center; font-size: 13px; }
.mt-foot { flex-wrap: nowrap; }
/* L: Open the loop maker at the tile's foot, as the board's other actions; the spare height sits above it. */
.mtile.s-L .mt-mk { flex: 1 1 auto; } .mtile.s-L .mt-foot { margin-top: auto; }
.mt-tl { min-width: 0; line-height: 1.3; }
.mt-open { flex: none; }
.mtile .mt-body .btn.sm { min-height: 28px; }
`;
