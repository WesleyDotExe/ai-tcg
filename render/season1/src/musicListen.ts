// The Season 1 music tool's listening page (render session 118; the owner's
// 2026-12-01 point 9: "the build starts by making every sound playable (each
// drum row's sound, each chord loop, each layer and voice) on a listening
// page, so the owner can check them by ear").
//
// Every item is a real Loop (musicSpec.ts, checked by checkLoop when the page
// is built) played by the loop player (loopPlayer.ts) for a set length, so
// what the owner hears here is exactly what the loop maker (render 119) will
// play: no separate demo sounds.
//
// Nothing plays by itself: each sound starts from its own Play button (the
// press makes the audio context); one sound at a time; Stop stops it.
//
// Pure: data in, an HTML string out. Fenced off: nothing outside
// render/season1/ imports it.

import { esc } from "../../src/site/siteModel.js";
import { SOUND_FX_PURE_SOURCE, SOUND_FX_RUNTIME_SOURCE } from "../../src/soundFx.js";
import { MUSIC_PURE_SOURCE } from "../../src/musicFx.js";
import { bCss } from "./homeMockupB.js";
import { homeArt } from "./homeFacts.js";
import { LOOP_PURE_SOURCE, LOOP_RUNTIME_SOURCE, loopS16, loopStep, loopTail } from "./loopPlayer.js";
import {
  DRUM_NAME, DRUM_ROWS, DRUM_VOICE, PRESETS, PROGRESSIONS, STEPS, SWING, TEMPO, VOICES,
  checkLoop, encodeLoop, type DrumRow, type Loop, type ProgId, type Voice,
} from "./musicSpec.js";

/* ------------------------------------------------------------ the items */

export type ListenGroup = "drums" | "perc" | "chords" | "layers" | "arp" | "groove" | "tempo" | "presets";
export const LISTEN_GROUPS: { id: ListenGroup; title: string; note: string }[] = [
  { id: "drums", title: "1. The six drum rows", note: "Each row's sound alone, four hits a bar. Kick, Snare, Hat and Shaker are the arena's own drums; Clap and Perc are new." },
  { id: "perc", title: "2. Perc in each faction voice", note: "Perc plays the chord's root in the loop's voice, so it changes with the Voice setting. Two bars (Am, then F) so the pitch moves." },
  { id: "chords", title: "3. The four chord loops", note: "The pad and the pulsing bass over each chord loop, all four bars once. All in A minor, one chord a bar." },
  { id: "layers", title: "4. The music layers", note: "Each layer alone, two bars, over the arena's chords." },
  { id: "arp", title: "5. The arpeggio in each voice", note: "The five faction voices the arena already plays, in eighths and sixteenths, two bars each. Swarm drops notes and Null breaks octaves on purpose (a little different each time)." },
  { id: "groove", title: "6. The three grooves", note: "Hats on every sixteenth with a kick on the beat, so the swing is easy to hear: the off sixteenths land late." },
  { id: "tempo", title: "7. The tempo range", note: "Arena, building at the slowest and fastest tempos the loop maker allows (the default is 104)." },
  { id: "presets", title: "8. The presets", note: "Every starting point the loop maker offers (Blank is silent, so it isn't here), all four bars once." },
];

export interface ListenItem { id: string; group: ListenGroup; name: string; line: string; tag?: "arena" | "new"; loop: Loop; steps: number }

const row = (on: number[]) => Array.from({ length: STEPS }, (_, i) => (on.includes(i) ? "x" : ".")).join("");
const EMPTY = row([]);
const QUARTERS = [0, 4, 8, 12];
const BLANK: Loop = PRESETS.find((p) => p.id === "blank")!.loop;
const drums = (d: Partial<Record<DrumRow, number[]>>): Loop["drums"] =>
  Object.fromEntries(DRUM_ROWS.map((r) => [r, d[r] ? row(d[r]!) : EMPTY])) as Loop["drums"];
const loop = (o: Partial<Loop>): Loop => ({ ...BLANK, ...o, drums: o.drums ?? BLANK.drums });
const ARENA_DRUMS: DrumRow[] = ["kick", "snare", "hat", "shaker"];

function items(): ListenItem[] {
  const out: ListenItem[] = [];
  for (const r of DRUM_ROWS)
    out.push({ id: `drum-${r}`, group: "drums", name: DRUM_NAME[r], line: DRUM_VOICE[r].charAt(0).toUpperCase() + DRUM_VOICE[r].slice(1), tag: ARENA_DRUMS.includes(r) ? "arena" : "new", loop: loop({ drums: drums({ [r]: QUARTERS }) }), steps: STEPS });
  for (const v of VOICES)
    out.push({ id: `perc-${v.toLowerCase()}`, group: "perc", name: `Perc · ${v}`, line: percLine(v), tag: "new", loop: loop({ voice: v, drums: drums({ perc: [0, 4, 8, 10, 12] }) }), steps: STEPS * 2 });
  for (const [id, p] of Object.entries(PROGRESSIONS))
    out.push({ id: `chords-${id}`, group: "chords", name: p.name, line: `${p.names.join(" – ")} (${p.roman})`, tag: id === "arena" ? "arena" : "new", loop: loop({ prog: id as ProgId, pad: true, bass: "pulse" }), steps: STEPS * 4 });
  out.push({ id: "layer-pad", group: "layers", name: "Pad", line: "The chord an octave down, two detuned saws a note, held for the bar", tag: "arena", loop: loop({ pad: true }), steps: STEPS * 2 });
  out.push({ id: "layer-pulse", group: "layers", name: "Bass · pulse", line: "Two long notes a bar on the chord's root", tag: "arena", loop: loop({ bass: "pulse" }), steps: STEPS * 2 });
  out.push({ id: "layer-drive", group: "layers", name: "Bass · drive", line: "Eighths on the root, the octave on the \u201cand\u201d of two and four", tag: "arena", loop: loop({ bass: "drive" }), steps: STEPS * 2 });
  out.push({ id: "layer-bells", group: "layers", name: "Bells", line: "The Mythic bell motif, every other bar (the arena rings it only for a Mythic)", tag: "arena", loop: loop({ bells: true }), steps: STEPS * 2 });
  for (const arp of [8, 16] as const) for (const v of VOICES)
    out.push({ id: `arp${arp}-${v.toLowerCase()}`, group: "arp", name: `${v} · ${arp === 8 ? "8ths" : "16ths"}`, line: ARP_LINE[v], tag: "arena", loop: loop({ arp, voice: v }), steps: STEPS * 2 });
  for (const s of SWING)
    out.push({ id: `groove-${s.id}`, group: "groove", name: s.name, line: s.pct ? `The off sixteenths ${s.pct}% of a sixteenth late` : "Every sixteenth on the grid", loop: loop({ swing: s.id, drums: drums({ kick: QUARTERS, hat: Array.from({ length: 16 }, (_, i) => i) }) }), steps: STEPS * 2 });
  const build = PRESETS.find((p) => p.id === "arena-build")!.loop;
  for (const bpm of [TEMPO.min, TEMPO.max])
    out.push({ id: `tempo-${bpm}`, group: "tempo", name: `${bpm} BPM`, line: `Arena, building at ${bpm === TEMPO.min ? "the slowest" : "the fastest"} tempo`, loop: { ...build, bpm }, steps: STEPS * 2 });
  for (const p of PRESETS) if (p.id !== "blank")
    out.push({ id: `preset-${p.id}`, group: "presets", name: p.name, line: p.line, loop: p.loop, steps: STEPS * 4 });
  return out;
}

const ARP_LINE: Record<Voice, string> = {
  Cortex: "Square blips, bright and exact",
  Aegis: "Low filtered saws, an octave down",
  Swarm: "Detuned triangles that drop about one note in five",
  Null: "Square notes that skip, break an octave or bend down",
  Neutral: "Soft sine bells with a high partial",
};
function percLine(v: Voice): string {
  return { Cortex: "A filtered square blip", Aegis: "A low filtered saw blip", Swarm: "A detuned triangle blip", Null: "A square blip that bends down an octave", Neutral: "A sine blip with a bell partial" }[v];
}

/** Every sound the page plays, each a checked Loop. Built once; the build throws on a loop the model refuses. */
export const LISTEN_ITEMS: ListenItem[] = items();
for (const it of LISTEN_ITEMS) {
  const c = checkLoop(it.loop);
  if (!c.ok) throw new Error(`listening item ${it.id}: ${c.reason}`);
}

/** How long an item plays, in seconds: its steps at its tempo, plus the last voices ringing out. */
export const itemSeconds = (it: ListenItem) => it.steps * loopS16(it.loop) + loopTail(it.loop);

/** What an item schedules over its length (seeded, so the page and the tests agree): voices, and the kinds. */
export function itemVoices(it: ListenItem, rand: () => number = () => 0.5) {
  let n = 0;
  for (let s = 0; s < it.steps; s++) n += loopStep(it.loop, s, rand).length;
  return n;
}

/* ------------------------------------------------------------ the page */

const PLAY = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path class="ip" d="M7 5v14l12-7z" fill="currentColor"/><path class="is" d="M6 6h12v12H6z" fill="currentColor"/></svg>';

function card(it: ListenItem) {
  const sec = itemSeconds(it).toFixed(1);
  const bars = it.steps / STEPS;
  const tag = it.tag === "new" ? '<span class="tag new">New</span>' : it.tag === "arena" ? '<span class="tag">The arena\u2019s</span>' : "";
  return `<li class="it" data-item="${it.id}"><div class="ih"><b class="nm">${esc(it.name)}</b>${tag}</div>` +
    `<p class="ln">${esc(it.line)}</p>` +
    `<div class="if"><button type="button" class="btn play" data-play="${it.id}" aria-pressed="false" aria-label="Play ${esc(it.name)}">${PLAY}<span class="pl">Play</span></button>` +
    `<span class="meta" data-meta="${it.id}">${bars} bar${bars > 1 ? "s" : ""} · ${it.loop.bpm} BPM · ${sec} s</span></div></li>`;
}

const CSS = `
main { max-width: 1240px; }
.intro { max-width: 860px; font-size: 15px; line-height: 1.5; }
.intro p { margin: 0 0 8px; }
.ctl { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; padding: 8px 26px; font: 700 13px var(--sans); background: var(--glass); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border-bottom: 1px solid var(--glass-edge); }
.ctl .grp { display: inline-flex; align-items: center; gap: 6px; }
.ctl button { min-height: 32px; border: 0; border-radius: 9px; padding: 5px 12px; font: 700 13px var(--sans); cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.ctl button[aria-pressed="true"], .ctl button[aria-checked="true"] { background: var(--accent); color: #fff; box-shadow: none; }
.ctl button:disabled { color: var(--muted); box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--edge) 55%, transparent); cursor: default; }
.ctl input[type=range] { width: 120px; height: 24px; margin: 0; accent-color: var(--accent); }
.now { font-weight: 400; color: var(--muted); min-width: 0; }
.now b { color: var(--ink); }
section.lsec { margin: 30px 0 6px; }
section.lsec > h2 { font: 700 20px/1.2 var(--sans); margin: 0 0 4px; }
section.lsec > p.note { max-width: 860px; margin: 0 0 12px; font-size: 14px; line-height: 1.45; color: var(--muted); }
ul.items { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 12px; }
.it { display: flex; flex-direction: column; gap: 6px; padding: 12px 14px; border-radius: 16px; background: var(--glass); backdrop-filter: blur(20px) saturate(170%); -webkit-backdrop-filter: blur(20px) saturate(170%); box-shadow: var(--shadow), inset 0 0 0 1px var(--glass-edge); }
.it.on { box-shadow: var(--shadow), inset 0 0 0 2px var(--accent); }
.ih { display: flex; align-items: center; gap: 8px; }
.nm { font: 700 15px/1.25 var(--sans); }
.tag { margin-left: auto; font: 700 11px var(--sans); padding: 2px 8px; border-radius: 999px; color: var(--muted); background: var(--soft); white-space: nowrap; }
.tag.new { color: color-mix(in srgb, var(--ok) 55%, var(--ink)); background: color-mix(in srgb, var(--ok) 14%, transparent); }
.ln { margin: 0; font-size: 13px; line-height: 1.4; flex: 1; }
.if { display: flex; align-items: center; gap: 10px; }
.btn.play { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; min-width: 84px; padding: 0 14px; border: 0; border-radius: 999px; font: 700 13px var(--sans); cursor: pointer; background: var(--soft); box-shadow: inset 0 0 0 1.5px var(--edge); color: var(--ink); }
.btn.play .is { display: none; }
.btn.play[aria-pressed="true"] { background: var(--accent); color: #fff; box-shadow: none; }
.btn.play[aria-pressed="true"] .ip { display: none; } .btn.play[aria-pressed="true"] .is { display: inline; }
.btn.play:focus-visible, .ctl button:focus-visible, .ctl input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.meta { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
.nosound { display: none; margin: 10px 0; padding: 10px 14px; border-radius: 12px; background: color-mix(in srgb, var(--warn) 16%, transparent); font-size: 14px; }
.nosound.show { display: block; }
@media (max-width: 700px) { .ctl { padding: 8px 14px; } main { padding-left: 16px; padding-right: 16px; } }
`;

const JS = String.raw`
(function () {
  var root = document.documentElement, q = new URLSearchParams(location.search), items = window.__LISTEN;
  function theme(t) { root.setAttribute('data-theme', t); document.querySelectorAll('[data-theme-btn]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-btn') === t)); }); }
  document.querySelectorAll('[data-theme-btn]').forEach(function (b) { b.addEventListener('click', function () { theme(b.getAttribute('data-theme-btn')); }); });
  theme(q.get('theme') === 'dark' ? 'dark' : 'light');
  if (q.has('still')) document.querySelector('.ctl').style.position = 'static';
  var now = document.getElementById('now'), stopAll = document.getElementById('stop'), rep = document.getElementById('repeat'), vol = document.getElementById('vol');
  var current = null, repeat = false;
  function btn(id) { return document.querySelector('[data-play="' + id + '"]'); }
  function show(id, bar) {
    document.querySelectorAll('[data-play]').forEach(function (b) {
      var on = b.getAttribute('data-play') === id, it = items[b.getAttribute('data-play')];
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', (on ? 'Stop ' : 'Play ') + it.name);
      b.querySelector('.pl').textContent = on ? 'Stop' : 'Play';
      b.closest('.it').classList.toggle('on', on);
    });
    stopAll.disabled = !id;
    if (!id) { now.innerHTML = 'Nothing playing. Press Play on any sound.'; return; }
    var it = items[id], bars = it.steps / 16;
    now.innerHTML = 'Playing <b>' + it.name.replace(/</g, '&lt;') + '</b>' + (repeat ? ', bar ' + (bar % bars + 1) + ' of ' + bars + ', repeating' : ', bar ' + (bar + 1) + ' of ' + bars);
  }
  function ended(id) { if (id === current) { current = null; show(null); } }
  function start(id) {
    var it = items[id], lastBar = -1;
    var ok = LOOPS.play(it.loop, { id: id, steps: repeat ? 0 : it.steps,
      onStep: function (step) { var b = step >> 4; if (b !== lastBar) { lastBar = b; show(id, b); } },
      onEnd: ended });
    if (!ok) { document.querySelector('.nosound').classList.add('show'); return; }
    current = id; show(id, 0);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-play]');
    if (!b) return;
    var id = b.getAttribute('data-play');
    if (current === id) { LOOPS.stop(); return; }
    start(id);
  });
  stopAll.addEventListener('click', function () { LOOPS.stop(); });
  rep.addEventListener('click', function () {
    repeat = !repeat; rep.setAttribute('aria-checked', String(repeat));
    if (current) start(current);
  });
  vol.addEventListener('input', function () { LOOPS.setVolume(Number(vol.value) / 100); });
  LOOPS.setVolume(Number(vol.value) / 100);
  show(null);
  window.__listenReady = true;
})();
`;

export function musicListenPage(): string {
  const art = homeArt();
  const data = Object.fromEntries(LISTEN_ITEMS.map((it) => [it.id, { name: it.name, steps: it.steps, loop: JSON.parse(encodeLoop(it.loop)) }]));
  const sections = LISTEN_GROUPS.map((g) => {
    const list = LISTEN_ITEMS.filter((it) => it.group === g.id);
    return `<section class="lsec" id="${g.id}" aria-labelledby="h-${g.id}"><h2 id="h-${g.id}">${esc(g.title)}</h2><p class="note">${esc(g.note)}</p><ul class="items">${list.map(card).join("")}</ul></section>`;
  }).join("");
  return `<!doctype html><html lang="en" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Music listening page</title>
<style>
${bCss(art)}
${CSS}
</style></head><body>
<div class="ctl" role="toolbar" aria-label="Listening controls">
<span class="grp"><span>Theme</span><button type="button" data-theme-btn="light" aria-pressed="true">Light</button><button type="button" data-theme-btn="dark" aria-pressed="false">Dark</button></span>
<label class="grp" for="vol">Volume <input id="vol" type="range" min="0" max="100" value="60"></label>
<span class="grp"><button type="button" id="repeat" role="switch" aria-checked="false">Repeat</button><button type="button" id="stop" disabled>Stop</button></span>
<span class="now" id="now" role="status" aria-live="polite"></span></div>
<main id="main">
<div class="top"><div><h1>Season 1 music: every sound</h1></div></div>
<div class="intro"><p>Every sound the loop maker can make, one at a time, for checking by ear (the owner's 2026-12-01 point 9). Each one is a real loop played by the loop maker's own player, so this is exactly what it will sound like. Nothing plays until you press Play; one sound plays at a time; Repeat keeps it going until Stop.</p>
<p>All the sound is made in code, like the match music: no audio files. ${LISTEN_ITEMS.length} sounds in ${LISTEN_GROUPS.length} groups.</p>
<p class="nosound" role="alert">This browser can't play sound here (no Web Audio).</p></div>
${sections}
</main>
${art.defs}
<script>window.__LISTEN = ${JSON.stringify(data).replace(/</g, "\\u003c")};</script>
<script>${SOUND_FX_PURE_SOURCE}
${SOUND_FX_RUNTIME_SOURCE}
${MUSIC_PURE_SOURCE}
${LOOP_PURE_SOURCE}
${LOOP_RUNTIME_SOURCE}</script>
<script>${JS}</script>
</body></html>`;
}
