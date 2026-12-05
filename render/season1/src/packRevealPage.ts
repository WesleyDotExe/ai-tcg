// The reveal on the pick page (render session 98): the storyboard's beats
// 5-8 and the Zero-Day takeover, from the stack of backs the tear leaves on
// screen (packWrapperPage.ts's TEAR_CLIENT). The pure parts are in
// packReveal.ts (REVEAL_JS); this is the page's CSS and client.
//
// The page holds no card before the tear: once the cut has run to the far
// edge, it asks the stand-in server (output/pack-standin.js, loaded only
// then) for the picked slot's cards; the cards are drawn by Season 0's own
// face code (the website's card-face bundle, output/card-face.js, the same
// packFaceHtml the Collection and the Season 0 opening draw).

import { FACTION_TELL_HEX } from "../../src/packOpening.js";
import { REVEAL_COLOURS, REVEAL_JS } from "./packReveal.js";

export const REVEAL_CSS = `
.rdim, .rblack, .rbloom { position: fixed; inset: 0; pointer-events: none; opacity: 0; }
.rdim { background: #000208; z-index: 30; }
.rblack { background: #000; z-index: 31; }
.rbloom { z-index: 34; mix-blend-mode: screen; background: radial-gradient(closest-side, var(--bc, #fff) 0%, color-mix(in srgb, var(--bc, #fff) 55%, transparent) 38%, transparent 100%); width: var(--bs, 70vmin); height: var(--bs, 70vmin); inset: auto; left: var(--bx, 50%); top: var(--by, 50%); translate: -50% -50%; }
.reveal { position: absolute; inset: 0; pointer-events: none; z-index: 32; }
.deck { position: absolute; left: 50%; top: 50%; width: var(--cw); height: calc(var(--cw) * 1.4); margin-left: calc(var(--cw) / -2); margin-top: calc(var(--cw) * -0.7); }
.deck .shake { position: absolute; inset: 0; }
.rc { position: absolute; inset: 0; perspective: 1600px; }
.rc .rin { position: absolute; inset: 0; transform-style: preserve-3d; }
.rc .rb, .rc .rf { position: absolute; inset: 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; border-radius: 6%/4.3%; }
.rc .rf { transform: rotateY(180deg); }
.rc.fade .rf { transform: none; opacity: 0; }
/* the dealt card's back: the default card back, the Horizon (owner 2026-12-03; render 125), from the page's --cardback */
.rc .rb { background: #0b0920 var(--cardback) center / 100% 100% no-repeat;
  box-shadow: inset 0 0 0 1px rgba(200,215,255,.3), 0 10px 28px rgba(0,0,0,.6); }
/* the back's veil (render 125): the Horizon is bright and finely drawn, so while the room dims for a build the back
   dims with it; trembling at 14 Hz at full brightness it flipped enough of the screen to fail the flash rule (gold
   and Zero-Day, 5.5-6 flashes a second); veiled, 1 a second (progress/render/evidence/season1-identity-s125/flash) */
.rc .rb .rd { position: absolute; inset: 0; border-radius: inherit; background: #05050f; opacity: 0; pointer-events: none; }
.rc .rb .rh { position: absolute; inset: 0; border-radius: inherit; opacity: 0; pointer-events: none; box-shadow: inset 0 0 calc(var(--cw) * .14) color-mix(in srgb, var(--gc, #7fe3ff) 85%, transparent), inset 0 0 0 2px var(--gc, #7fe3ff); background: radial-gradient(70% 55% at 50% 50%, color-mix(in srgb, var(--gc, #7fe3ff) 22%, transparent), transparent 75%); }
.rc .rg { position: absolute; inset: -22%; border-radius: 18%; opacity: 0; pointer-events: none; background: radial-gradient(closest-side, var(--gc, #7fe3ff) 30%, color-mix(in srgb, var(--gc, #7fe3ff) 40%, transparent) 62%, transparent 100%); filter: blur(10px); }
.rc .cface { position: absolute; inset: 0; --cw: 100%; }
.rc .cface .face { box-shadow: 0 10px 28px rgba(0,0,0,.6); }
.rc .ward { position: absolute; left: 50%; top: 50%; width: 150%; aspect-ratio: 1; translate: -50% -50%; opacity: 0; pointer-events: none; }
.rc .ward circle { fill: none; stroke: var(--wc); }
.rc .ring { position: absolute; inset: -9%; border-radius: 12%; opacity: 0; pointer-events: none; background: conic-gradient(from var(--ra, 0deg), ${REVEAL_COLOURS.ringA}, ${REVEAL_COLOURS.ringB}, ${REVEAL_COLOURS.ringA}, ${REVEAL_COLOURS.ringB}, ${REVEAL_COLOURS.ringA});
  -webkit-mask: radial-gradient(closest-side, transparent 86%, #000 88%, #000 96%, transparent 100%); mask: radial-gradient(closest-side, transparent 86%, #000 88%, #000 96%, transparent 100%); filter: blur(1.5px); }
@property --ra { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
.rc .ring.turn { animation: ringturn 12s linear infinite; }
@keyframes ringturn { to { --ra: 360deg; } }
.mote { position: fixed; width: 5px; height: 5px; border-radius: 50%; background: var(--wc); box-shadow: 0 0 6px var(--wc); pointer-events: none; z-index: 33; opacity: 0; }
.term { position: fixed; left: 50%; top: 50%; translate: -50% 0; width: min(560px, 92vw); z-index: 35; pointer-events: none; font: 600 clamp(12px, 2.2vw, 16px)/1.55 ui-monospace, Menlo, Consolas, monospace; color: ${REVEAL_COLOURS.phosphor}; text-shadow: 0 0 6px color-mix(in srgb, ${REVEAL_COLOURS.phosphor} 60%, transparent); opacity: 0; }
.term .ln { display: block; white-space: pre; overflow: hidden; }
.term .ln.h { font-size: 1.5em; letter-spacing: .14em; margin-bottom: .35em; }
.term .ln .band { display: inline-block; }
.term .cur { display: inline-block; width: .6em; height: 1.05em; vertical-align: -.15em; background: ${REVEAL_COLOURS.phosphor}; margin-left: 2px; }
.term .cur.blink { animation: curblink .8s steps(1) infinite; }
@keyframes curblink { 50% { opacity: 0; } }
.rnote-hint { font-size: 12.5px; color: var(--muted); }
.summary { position: absolute; inset: 0; display: grid; grid-template-rows: 1fr auto; justify-items: center; align-items: center; pointer-events: auto; padding: 12px 0 8px; }
.fan { position: relative; width: var(--fw); height: calc(var(--fw) * 1.4); }
.fan .fc { position: absolute; inset: 0; transform-origin: 50% 120%; }
.fan .fc .cface { position: absolute; inset: 0; --cw: 100%; }
.fan .fc .chip { position: absolute; left: 50%; bottom: -12px; translate: -50% 0; font: 700 10px system-ui, sans-serif; letter-spacing: .1em; padding: 3px 7px; border-radius: 999px; background: rgba(8,10,30,.92); border: 1px solid rgba(255,255,255,.28); color: #fff3cf; white-space: nowrap; z-index: 6; }
.fan .fc .new { position: absolute; left: 4px; top: -8px; font: 700 11px system-ui, sans-serif; letter-spacing: .08em; padding: 4px 7px; border-radius: 6px; background: #eef3ff; color: #0b1030; box-shadow: 0 3px 10px rgba(0,0,0,.5); z-index: 7; opacity: 0; }
.fan .fc .new.in { opacity: 1; }
.sumbar { display: grid; justify-items: center; gap: 8px; margin-top: 22px; text-align: center; }
.sumbar .pts { font: 700 15px system-ui, sans-serif; color: var(--ink); }
.sumbar .pts small { display: block; font-weight: 400; color: var(--muted); font-size: 12.5px; }
.sumbar .acts { display: flex; gap: 10px; }
.sumbar .pts small.left { margin-top: 2px; }
/* render 122: the summary's three ways on are links (each goes to a page), drawn as the room's buttons */
.sumbar .acts a { display: inline-flex; align-items: center; min-height: 44px; font: 700 14px system-ui, sans-serif; color: var(--ink); text-decoration: none; background: rgba(255,255,255,.08); border: 1.5px solid var(--ctl-edge); border-radius: 999px; padding: 0 20px; }
.sumbar .acts a:hover { background: rgba(255,255,255,.14); }
.sumbar .acts a:focus-visible { outline: 2px solid #8fa6ff; outline-offset: 4px; }
.sumbar .acts a.primary { background: #c9d4ff; color: #0b1030; border-color: #c9d4ff; }
/* The finishes' lasting shine (Season 0's CSS sheens) at the reveal's size: softer and slower. At full strength a
   gold sheen's band crossing a 300 px card read as two counted flashes a sweep (render 98's flash runs). */
.rc .face[class*="fx-css-"]::after, .fan .face[class*="fx-css-"]::after { opacity: .3; animation-duration: 7s; }
@media (prefers-reduced-motion: reduce) { .rc .ring.turn, .term .cur.blink { animation: none; } }
`;

export const REVEAL_CLIENT = `
${REVEAL_JS}
const FACTION_WARD = ${JSON.stringify(FACTION_TELL_HEX)};
const R = window.__reveal = { phase: 'none', asked: false, answer: null, askedAt: null, answerAt: null, top: 0, face: 'down', holdUntil: 0, busy: false, events: [], lights: [], lastBigLight: -1e9, cards: [] };
let deckEl = null, shakeEl = null, dimEl = null, blackEl = null, bloomEl = null, termEl = null, revealEl = null;
const FACE = () => window.SITE_FACE;
const reducedFlash = () => lessFlash.checked;
const now = () => performance.now();
const timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, Math.max(0, ms)); timers.push(t); return t; };
function logLight(what, peak, extra) { R.lights.push(Object.assign({ what, at: Math.round(now()), peak }, extra || {})); }
// Ramps an element's opacity from where it is to 'to' over ms (a light: never a jump).
function ramp(el, to, ms, easing) {
  const from = parseFloat(getComputedStyle(el).opacity) || 0;
  el.getAnimations().forEach((a) => { a.cancel(); });
  el.style.opacity = String(from);
  const a = el.animate([{ opacity: from }, { opacity: to }], { duration: Math.max(1, ms), easing: easing || 'ease-in-out', fill: 'forwards' });
  a.onfinish = () => { el.style.opacity = String(to); };
  return a;
}

// --- the stand-in server: asked for the cards only once the pack is torn ---
window.__askCards = function () {
  if (R.asked) return; R.asked = true; R.askedAt = Math.round(now()); R.events.push({ ask: S.picked });
  const go = () => window.AITCG_STANDIN.open({ slot: S.picked, best: O.best, torn: true }).then((a) => {
    R.answer = a; R.answerAt = Math.round(now()); R.events.push({ answer: a.cards.length });
    if (O.phase === 'opened' && R.phase === 'none') startReveal();
  }).catch(() => setNote('The cards could not be loaded. Reload the page to try again.'));
  if (window.AITCG_STANDIN) return go();
  const s = document.createElement('script'); s.src = 'pack-standin.js'; s.onload = go; s.onerror = () => setNote('The cards could not be loaded. Reload the page to try again.');
  document.head.appendChild(s);
};

// --- sound (WebAudio, no files; the Sound switch) ---
function tone(type, f0, f1, at, dur, gain) {
  const c = audio(); if (!c) return; const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  o.connect(g); g.connect(SND.master); o.start(t); o.stop(t + dur + 0.05);
}
function snapSound(pitch) { const c = audio(); if (!c) return; crinkle(0.5); tone('triangle', 1250 * pitch, 900 * pitch, 0, 0.07, 0.09); }
function riserSound(k) { tone('sawtooth', 160 * Math.pow(1.26, k), 320 * Math.pow(1.26, k), 0, 0.55, 0.035); tone('sine', 520 * Math.pow(1.26, k), 780 * Math.pow(1.26, k), 0.05, 0.5, 0.04); }
function bassSound(tier) { const w = tier === 'spectacle' ? 1 : tier === 'normal' ? 0.7 : 0.45; tone('sine', 110, 34, 0, 0.9, 0.6 * w); tone('triangle', 55, 30, 0, 0.6, 0.25 * w); }
function stingSound(hit) { [660, 830, 990, hit ? 1320 : 0].filter(Boolean).forEach((f, i) => tone('triangle', f, f, 0.04 + i * 0.06, 0.9, 0.035)); }
function landSound() { tone('sine', 300, 180, 0, 0.18, 0.12); crinkle(0.7); }
function keyClick() { const c = audio(); if (!c) return; tone('square', 2400 + Math.random() * 600, 2000, 0, 0.012, 0.012); }
function alarmSound() { tone('square', 440, 440, 0, 0.22, 0.03); tone('square', 330, 330, 0.26, 0.26, 0.03); }
function lowTone() { tone('sine', 62, 58, 0, 1.6, 0.18); }
function chordSound(k) { const f = 392 * Math.pow(1.122, k); [f, f * 1.25, f * 1.5].forEach((q) => tone('sine', q, q, 0, 0.7, 0.03)); }

// --- the layers: the dim, the blackout, the bloom (each a light the flash check reads) ---
function layers() {
  if (dimEl) return;
  dimEl = document.createElement('div'); dimEl.className = 'rdim';
  blackEl = document.createElement('div'); blackEl.className = 'rblack';
  bloomEl = document.createElement('div'); bloomEl.className = 'rbloom';
  termEl = document.createElement('div'); termEl.className = 'term'; termEl.setAttribute('aria-hidden', 'true');
  document.body.append(dimEl, blackEl, bloomEl, termEl);
}
const cardWidth = () => Math.round(Math.min(300, pick.clientWidth * 0.62, (Math.min(innerHeight, pick.clientHeight + 120) - 60) * 5 / 7));
function deckCentre() { const r = deckEl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width }; }

function faceMarkup(c) {
  const F = FACE(), layer = F.packFinishLayerName(c.reveal);
  return '<div class="cface" data-finish="' + c.finish + '" data-layer="' + (layer || '') + '">' + F.packFaceHtml(c, { settled: true }, R.answer.setCode) + '</div>';
}
function wardColour(faction) { return 'color-mix(in srgb, ' + (FACTION_WARD[faction] || FACTION_WARD.Neutral) + ' 60%, #ffffff)'; }

// --- the deal: the stack the tear left becomes the deck, card for card ---
function startReveal() {
  if (R.phase !== 'none' || !R.answer) return;
  R.phase = 'deal'; R.events.push({ deal: R.answer.cards.length });
  layers();
  revealEl = document.createElement('div'); revealEl.className = 'reveal';
  const W = cardWidth();
  revealEl.style.setProperty('--cw', W + 'px');
  deckEl = document.createElement('div'); deckEl.className = 'deck';
  shakeEl = document.createElement('div'); shakeEl.className = 'shake'; deckEl.appendChild(shakeEl);
  const n = R.answer.cards.length;
  R.cards = R.answer.cards.map((c, i) => {
    const el = document.createElement('div'); el.className = 'rc' + (REDUCED ? ' fade' : ''); el.dataset.i = String(i);
    el.style.zIndex = String(n - i);
    el.style.transform = 'translate(' + (Math.min(i, 4) * 1.2) + 'px,' + (-Math.min(i, 4) * 1.6) + 'px) rotate(' + ((Math.min(i, 4) - 2) * 0.8) + 'deg)';
    el.innerHTML = '<div class="rg"></div><div class="ring"></div><svg class="ward" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="40" stroke-width="1.6"/><circle r="46" stroke-width=".8" stroke-dasharray="3 5"/></svg>' +
      '<div class="rin"><div class="rb"><i class="rd"></i><i class="rh"></i></div><div class="rf">' + faceMarkup(c) + '</div></div>';
    el.style.setProperty('--wc', wardColour(c.face.faction));
    shakeEl.appendChild(el);
    return { c, el, plan: planCard(c), light: revealLight(c, reducedFlash()), face: 'down' };
  });
  revealEl.appendChild(deckEl);
  pick.appendChild(revealEl);
  // the face's text fit (Season 0's own), now that the faces are in the page
  for (const k of R.cards) { const f = k.el.querySelector('.face'); if (f) try { FACE().packFitText(f); } catch (_) {} }
  // from the stack's place and size to the deck's: the same backs, so nothing changes but their size
  const sr = stack.getBoundingClientRect(), dr = deckEl.getBoundingClientRect();
  const sx = sr.left + sr.width / 2 - (dr.left + dr.width / 2), sy = sr.top + sr.height / 2 - (dr.top + dr.height / 2), sc = sr.width / dr.width;
  stack.style.visibility = 'hidden';
  const dealMs = REDUCED ? 1 : 520;
  deckEl.animate([{ transform: 'translate(' + sx + 'px,' + sy + 'px) scale(' + sc + ')' }, { transform: 'none' }], { duration: dealMs, easing: 'cubic-bezier(.2,.8,.25,1)' });
  later(() => { R.phase = 'cards'; R.top = 0; R.face = 'down'; R.events.push({ ready: true }); waitingGlow(0); hint(); }, dealMs + 40);
}

function hint() {
  const k = R.cards[R.top];
  if (R.phase === 'summary' || !k) return;
  const tap = TOUCH ? 'Tap' : 'Click or press Enter';
  if (R.face === 'down') setNote(k.plan.mode === 'snap' ? tap + ' to turn the card over.' : tap + ': this one is face down and glowing.');
  else setNote(R.top + 1 >= R.cards.length ? tap + ' for the summary.' : tap + ' for the next card.');
}

// The glow: round the card and on its back (the back's halo turns away with it at the flip).
function glowTo(k, v, ms, easing, colour) {
  for (const el of [k.el.querySelector('.rg'), k.el.querySelector('.rh')]) { if (colour) el.style.setProperty('--gc', colour); ramp(el, v, ms, easing); }
}
// A held card arrives face down and glowing, waiting for its tap (low: under the flash line).
function waitingGlow(i) {
  const k = R.cards[i]; if (!k || k.plan.mode === 'snap') return;
  glowTo(k, Math.min(0.2, (k.light.glow[0] || 0.2) * 0.5), 600, 'ease-out', k.plan.stages.length ? k.plan.stages[0].colour : k.plan.colour);
}

// --- one tap: what it does is tapAction's call ---
function advance(how) {
  if (R.phase !== 'cards') return;
  const k = R.cards[R.top];
  const act = tapAction({ top: R.top, count: R.cards.length, face: R.face, holdDone: now() >= R.holdUntil, held: !!(k && k.plan.mode !== 'snap') });
  R.events.push({ tap: how, act, top: R.top });
  if (act === 'wait') return;
  audio();
  if (act === 'flip') return snapFlip(R.top);
  if (act === 'build') return build(R.top);
  if (act === 'fly') { fly(R.top); R.top++; R.face = 'down'; const nk = R.cards[R.top]; if (nk.plan.mode === 'snap') snapFlip(R.top); else { waitingGlow(R.top); hint(); } return; }
  if (act === 'summary') summary(); // the last card cross-fades into the fan (no cut, no fly)
}
window.__revealKey = () => advance('key');

// Reduced motion, or Reduce flashing (render 98: a bright face sweeping in edge-on, or arriving large, was itself a
// counted flash with the lights already low): the face cross-fades in instead, over as long as the turn would take.
const fades = () => REDUCED || reducedFlash();
function turn(k, ms) { // the flip: about the long edge, edge-on at the middle (a sliver, never a full-card cut)
  if (fades()) {
    const d = REDUCED ? REVEAL.fadeMs : Math.max(REVEAL.fadeMs * 2, ms);
    k.el.classList.add('fade');
    k.el.querySelector('.rf').animate([{ opacity: 0 }, { opacity: 1 }], { duration: d, easing: 'ease-in-out', fill: 'forwards' });
    k.el.querySelector('.rb').animate([{ opacity: 1 }, { opacity: 0 }], { duration: d, easing: 'ease-in-out', fill: 'forwards' });
    return d;
  }
  k.el.querySelector('.rin').animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: ms, easing: ms > 300 ? 'cubic-bezier(.45,0,.2,1)' : 'ease-in-out', fill: 'forwards' });
  return ms;
}
function snapFlip(i) {
  const k = R.cards[i]; R.face = 'busy'; k.face = 'busy';
  const ms = turn(k, REVEAL.snapFlipMs);
  snapSound(k.c.build.pitch || 1);
  R.events.push({ flip: i, mode: 'snap' });
  later(() => { k.face = 'up'; R.face = 'up'; R.holdUntil = now() + k.plan.holdMs; addShine(k); hint(); }, ms);
}
function fly(i) {
  const k = R.cards[i]; if (!k || k.gone) return; k.gone = true;
  const a = fades()
    ? k.el.animate([{ opacity: 1, transform: k.el.style.transform }, { opacity: 0, transform: k.el.style.transform + (REDUCED ? '' : ' translateX(40%)') }], { duration: REDUCED ? REVEAL.fadeMs : REVEAL.fadeMs * 2, fill: 'forwards' })
    : k.el.animate([{ transform: k.el.style.transform, opacity: 1 }, { transform: 'translate(135%, -6%) rotate(16deg)', opacity: 0 }], { duration: REVEAL.flyMs, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
  a.onfinish = () => { k.el.style.visibility = 'hidden'; };
  R.events.push({ fly: i });
}
function addShine(k) { const f = k.el.querySelector('.cface'); const layer = f && f.dataset.layer; if (layer) f.querySelector('.face').classList.add('fx-css-' + layer); }

// --- the build (beat 6): the room dims, the back climbs its glow stages, the card trembles faster each stage ---
let trem = null;
function trembleLoop() {
  if (!trem) return;
  const t = now() - trem.t0, a = trem.amp, el = trem.el;
  el.style.translate = (a * Math.sin(t / 1000 * Math.PI * 2 * trem.hz)).toFixed(2) + 'px ' + (a * 0.6 * Math.sin(t / 1000 * Math.PI * 2 * trem.hz * 0.77 + 1)).toFixed(2) + 'px';
  requestAnimationFrame(trembleLoop);
}
// How far the back's veil falls while the room dims for a build (0.55: the art at about 45% of its light).
const BACK_VEIL = 0.55;
function build(i) {
  const k = R.cards[i]; R.face = 'busy'; k.face = 'busy'; R.busy = true;
  const L = revealLight(k.c, reducedFlash()); k.light = L;
  R.events.push({ build: i, step: k.c.build.step, stages: k.plan.stages.length });
  ramp(dimEl, L.dim, reducedFlash() ? REVEAL.dimReducedMs : REVEAL.dimMs, 'ease-out');
  ramp(k.el.querySelector('.rd'), BACK_VEIL, reducedFlash() ? REVEAL.dimReducedMs : REVEAL.dimMs, 'ease-out');
  logLight('dim', L.dim);
  setNote('');
  if (!REDUCED) { trem = { el: k.el.querySelector('.rin'), t0: now(), amp: 0.4, hz: 14 }; requestAnimationFrame(trembleLoop); }
  k.plan.stages.forEach((s, n) => later(() => {
    glowTo(k, L.glow[n], 300, 'ease-out', s.colour); logLight('glow', L.glow[n], { stage: n + 1, colour: s.colour });
    riserSound(n);
    if (trem) { trem.amp = 0.8 + n * 0.9; trem.hz = 14 + n * 4; }
  }, s.at));
  if (k.plan.mode === 'zeroDay') later(() => zeroDay(i), k.plan.flipAt);
  else later(() => flipHeld(i), k.plan.flipAt);
}
function stopTremble(k) { trem = null; k.el.querySelector('.rin').style.translate = ''; }

// --- the hit (beat 7): the flip and the land; one bloom per hit ---
function flipHeld(i) {
  const k = R.cards[i];
  stopTremble(k);
  const ms = turn(k, REDUCED ? REVEAL.fadeMs : k.plan.flipMs);
  // the glow falls slowly as the face comes round (a fall of at least 400 ms: never a cut)
  glowTo(k, 0, Math.max(450, ms), 'ease-in');
  R.events.push({ flip: i, mode: 'held', ms });
  later(() => land(i), ms);
}
function land(i) {
  const k = R.cards[i], L = k.light, c = k.c;
  k.face = 'up'; R.face = 'up'; R.busy = false;
  if (k.plan.hit) {
    bloom(k.plan.colour, L.bloom, 1);
    bassSound(c.build.bass); stingSound(true);
    shake(c.build.shakePx, c.build.shakeMs);
    ward(k); motes(k);
    later(() => addShine(k), REVEAL.shineAfterMs);
  } else {
    // a held card that isn't a hit (a Rare, a Mythic, a Foil): a soft settle under the flash line, no bloom
    const g = k.el.querySelector('.rg'); g.style.setProperty('--gc', k.plan.colour);
    ramp(g, L.settle, 220, 'ease-out'); later(() => ramp(g, 0, REVEAL.settleMs, 'ease-in'), 240);
    logLight('settle', L.settle);
    landSound(); stingSound(false); if (c.build.ward !== 'none') ward(k);
    addShine(k);
  }
  ramp(dimEl, 0, REVEAL.roomUpMs, 'ease-in-out'); logLight('roomUp', 0);
  R.holdUntil = now() + k.plan.holdMs;
  R.events.push({ land: i, hit: k.plan.hit, finish: c.finish });
  later(hint, k.plan.holdMs);
}
function bloom(colour, peak, size) {
  const at = bloomStart(now(), R.lastBigLight), wait = at - now();
  later(() => {
    const d = deckCentre();
    bloomEl.style.setProperty('--bc', colour); bloomEl.style.setProperty('--bx', d.x + 'px'); bloomEl.style.setProperty('--by', d.y + 'px');
    bloomEl.style.setProperty('--bs', Math.round(Math.min(innerWidth, innerHeight) * 0.95 * size) + 'px');
    R.lastBigLight = now(); logLight('bloom', peak, { colour });
    const T = REVEAL.bloomRiseMs + REVEAL.bloomFallMs;
    bloomEl.getAnimations().forEach((a) => a.cancel());
    bloomEl.animate([{ opacity: 0 }, { opacity: peak, offset: REVEAL.bloomRiseMs / T, easing: 'ease-in' }, { opacity: 0 }], { duration: T, easing: 'ease-out', fill: 'forwards' });
  }, wait);
}
function shake(px, ms) {
  if (REDUCED || !px) return;
  // with Reduce flashing the jolt stays small: a bright card shaking 9-12 px flips the blocks along its edges (a counted flash on its own)
  if (reducedFlash()) px = Math.min(px, 3);
  const frames = [], n = 10;
  for (let f = 0; f <= n; f++) { const a = px * (1 - f / n) * (1 - f / n); frames.push({ transform: f === n ? 'none' : 'translate(' + (a * (f % 2 ? -1 : 1)).toFixed(1) + 'px,' + (a * 0.5 * (f % 3 ? 1 : -1)).toFixed(1) + 'px)' }); }
  shakeEl.animate(frames, { duration: ms, easing: 'linear' });
}
function ward(k) { // the faction's ward flares and turns (motion: a thin ring, not a light)
  const w = k.el.querySelector('.ward'); if (k.c.build.ward === 'none' || k.c.face.faction === 'Neutral') return;
  if (REDUCED) { w.animate([{ opacity: 0 }, { opacity: 0.8 }, { opacity: 0 }], { duration: 1400, fill: 'forwards' }); return; }
  const turns = k.c.build.ward === 'double' ? 140 : 80;
  w.animate([{ opacity: 0, transform: 'scale(.7) rotate(0deg)' }, { opacity: 0.85, transform: 'scale(1) rotate(' + (turns / 2) + 'deg)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.2) rotate(' + turns + 'deg)' }], { duration: 1500, easing: 'ease-out', fill: 'forwards' });
}
function motes(k) { // motes in the faction's colour (motion; small)
  if (REDUCED) return;
  const d = deckCentre(), n = Math.min(48, Math.round(k.c.build.motes / 3)), col = wardColour(k.c.face.faction);
  for (let m = 0; m < n; m++) {
    const el = document.createElement('div'); el.className = 'mote'; el.style.setProperty('--wc', col); el.style.left = d.x + 'px'; el.style.top = d.y + 'px';
    document.body.appendChild(el);
    const ang = Math.random() * Math.PI * 2, r = d.w * (0.6 + Math.random() * 0.9);
    const a = el.animate([{ transform: 'translate(-50%,-50%)', opacity: 0 }, { opacity: 0.9, offset: 0.15 }, { transform: 'translate(calc(-50% + ' + (Math.cos(ang) * r).toFixed(0) + 'px), calc(-50% + ' + (Math.sin(ang) * r).toFixed(0) + 'px))', opacity: 0 }], { duration: 900 + Math.random() * 700, delay: Math.random() * 120, easing: 'cubic-bezier(.15,.7,.3,1)' });
    a.onfinish = () => el.remove();
  }
}

// --- the Zero-Day takeover (7a-7c): dark, the terminal, the arrival; no saturated red ---
function zeroDay(i) {
  const k = R.cards[i], L = k.light;
  stopTremble(k);
  R.events.push({ takeover: 'zeroDay', card: i });
  // 7a: the room goes dark (slow: one change), the card hangs still above it
  ramp(blackEl, L.black, reducedFlash() ? ZERO_DAY.blackReducedMs : ZERO_DAY.blackMs, 'ease-in'); logLight('black', L.black);
  ramp(dimEl, 0, ZERO_DAY.blackMs);
  revealEl.style.zIndex = '33';
  lowTone();
  // 7b: the terminal types, in phosphor green; the breach is motion (bands of text slip), not light
  later(() => {
    termEl.innerHTML = ZERO_DAY_LINES.map((l, n) => '<span class="ln' + (n ? '' : ' h') + '">&nbsp;</span>').join(''); // each line holds its height before it's typed
    termEl.style.opacity = '1'; logLight('terminal', L.terminal);
    // above the card, clear of it (the card hangs in the dark below the text)
    const d = deckCentre(), th = termEl.getBoundingClientRect().height || 160; termEl.style.top = Math.max(10, d.y - d.w * 0.7 - th - 22) + 'px';
    let t = 0;
    const cur = document.createElement('span'); cur.className = 'cur' + (REDUCED ? '' : ' blink');
    ZERO_DAY_LINES.forEach((line, n) => {
      const el = termEl.children[n];
      for (let c = 1; c <= line.length; c++) later(() => { el.textContent = line.slice(0, c); el.appendChild(cur); if (c % 2) keyClick(); }, t + c * ZERO_DAY.typeMs);
      t += line.length * ZERO_DAY.typeMs + ZERO_DAY.lineGapMs;
      if (n === ZERO_DAY_LINES.length - 1) later(() => { alarmSound(); if (!REDUCED) slip(); }, t);
    });
    R.events.push({ terminal: ZERO_DAY_LINES.length });
    later(() => arrive(i), t + ZERO_DAY.holdMs);
  }, (reducedFlash() ? ZERO_DAY.blackReducedMs : ZERO_DAY.blackMs) + 100);
}
function slip() { // the glitch: lines of the text slide sideways and back (transforms only)
  [...termEl.children].forEach((el, n) => el.animate([{ transform: 'none' }, { transform: 'translateX(' + ((n % 2 ? -1 : 1) * (6 + n * 3)) + 'px)' }, { transform: 'translateX(' + ((n % 2 ? 1 : -1) * 4) + 'px)' }, { transform: 'none' }], { duration: 420, delay: n * 40, easing: 'steps(4, end)' }));
}
function arrive(i) {
  const k = R.cards[i], L = k.light;
  ramp(termEl, 0, ZERO_DAY.fadeMs);
  // 7c: the card arrives large and settles, one bloom in the cold green-white, the ring a slow turning band of green and violet
  const ms = turn(k, 600);
  if (!fades()) k.el.animate([{ scale: ZERO_DAY.fromScale }, { scale: 1 }], { duration: ZERO_DAY.arriveMs, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'none' });
  later(() => {
    bloom(REVEAL_COLOURS.zeroDayBloom, L.bloom, 1.05);
    ramp(blackEl, 0, 1000, 'ease-in-out'); logLight('roomUp', 0);
    const ring = k.el.querySelector('.ring'); ramp(ring, 0.9, 700); if (!REDUCED) ring.classList.add('turn');
    bassSound('spectacle'); stingSound(true); shake(k.c.build.shakePx, k.c.build.shakeMs); motes(k);
    k.face = 'up'; R.face = 'up'; R.busy = false; revealEl.style.zIndex = '';
    later(() => addShine(k), REVEAL.shineAfterMs);
    R.holdUntil = now() + k.plan.holdMs; R.events.push({ land: i, hit: true, finish: k.c.finish });
    later(hint, k.plan.holdMs);
  }, ms * 0.5);
}

// --- the summary (beat 8): the cards fan in with their finishes and NEW badges; pack points; Open another / Done ---
function summary() {
  if (R.phase === 'summary') return;
  R.phase = 'summary'; R.events.push({ summary: R.cards.length });
  for (const el of [dimEl, blackEl]) ramp(el, 0, 400);
  const n = R.cards.length, narrow = pick.clientWidth < 600;
  // the fan's width: its spread (in card widths) plus a card and its turn's overhang, inside the stage
  const spread = Math.abs(fanPose(0, n, narrow).x) * 2;
  const fw = Math.round(Math.min(narrow ? 130 : 170, (pick.clientWidth - 24) / (spread + 1.3)));
  const isNew = newOnce(R.cards.map((k) => k.c)), news = isNew.filter(Boolean).length;
  const sum = document.createElement('div'); sum.className = 'summary'; sum.setAttribute('role', 'region'); sum.setAttribute('aria-label', 'The pack: ' + n + ' cards');
  // What's next (owner 2026-11-29, call 4 on render 98): the open's answer says how many packs still wait (the site's
  // POST /api/packs/open answers the wallet: wallet.unopenedPacks.length). Some wait: Open another goes straight into
  // the next one's row. None: Get packs goes to the Store. Done goes back to Cards & Store (render 116, finding 6).
  const left = Math.max(0, Number(R.answer.waitingAfter) || 0);
  const next = left ? '<a class="primary" data-act="again" href="' + SITE.next(left) + '">Open another</a>' : '<a class="primary" data-act="getpacks" href="' + SITE.cards('store') + '">Get packs</a>';
  const waitLine = left ? (left === 1 ? '1 more pack waiting' : left + ' more packs waiting') : 'No more packs waiting';
  sum.innerHTML = '<div class="fan" style="--fw:' + fw + 'px"></div><div class="sumbar"><div class="pts">+' + R.answer.packPoints + ' pack points<small>' + (news ? news + ' new to your collection' : 'No new cards this time') + '</small><small class="left">' + waitLine + '</small></div>' +
    '<div class="acts">' + next + '<a data-act="done" href="' + SITE.cards() + '">Done</a></div></div>';
  // the cross-fade: the deck fades out while the fan fades in (the screen's light moves slowly, never a cut)
  const oldDeck = deckEl;
  oldDeck.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: REDUCED ? 'none' : 'scale(.94)' }], { duration: REVEAL.sumFadeMs, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => oldDeck.remove();
  revealEl.appendChild(sum); revealEl.style.pointerEvents = 'auto';
  sum.querySelector('.fan').animate([{ opacity: 0 }, { opacity: 1 }], { duration: REVEAL.fanFadeMs, delay: 120, easing: 'ease-in-out', fill: 'backwards' });
  const fan = sum.querySelector('.fan');
  R.cards.forEach((k, i) => {
    const p = fanPose(i, n, narrow), F = FACE(), c = k.c, label = F.packFinishLabel(c.finish);
    const el = document.createElement('div'); el.className = 'fc'; el.dataset.i = String(i);
    el.innerHTML = faceMarkup(c) + (label ? '<span class="chip">' + label + '</span>' : '') + (isNew[i] ? '<span class="new">NEW</span>' : '');
    el.setAttribute('aria-label', c.face.name + (label ? ', ' + label : '') + (isNew[i] ? ', new' : ''));
    el.style.transform = 'translate(' + (p.x * 100) + '%,' + (p.y * 100) + '%) rotate(' + p.rot + 'deg)';
    el.style.zIndex = String(i + 1);
    fan.appendChild(el);
    const f = el.querySelector('.face'); if (f) { try { F.packFitText(f); } catch (_) {} const layer = el.querySelector('.cface').dataset.layer; if (layer) later(() => f.classList.add('fx-css-' + layer), REVEAL.fanShineAfterMs); }
    // the deal is motion only (the fan's light is its one slow fade, above)
    if (!REDUCED) el.animate([{ transform: 'translate(0,8%) rotate(0deg) scale(.9)' }, { transform: el.style.transform }], { duration: REVEAL.fanMs, delay: i * REVEAL.fanStepMs, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  });
  let s = 0;
  R.cards.forEach((k, i) => { if (!isNew[i]) return; const at = (REDUCED ? REVEAL.fanFadeMs : REVEAL.fanMs + n * REVEAL.fanStepMs + 200) + s * REVEAL.stampStepMs; const q = s++; later(() => { const b = fan.children[i].querySelector('.new'); b.classList.add('in'); if (!REDUCED) b.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-in' }); chordSound(q); }, at); });
  pick.parentElement.classList.add('summed'); // the summary's bar says it; the status line stays for screen readers only
  setNote(n + ' cards' + (news ? ', ' + news + ' new' : '') + '. Pack points: +' + R.answer.packPoints + '. ' + waitLine + '.');
  sum.querySelectorAll('[data-act]').forEach((a) => a.addEventListener('click', () => { R.events.push({ [a.dataset.act]: a.getAttribute('href') }); }));
  later(() => { R.phase = 'done'; sum.querySelector('.acts .primary').focus({ preventScroll: true }); }, REVEAL.fanFadeMs + 150);
}

// --- input: a tap or click, a swipe, Enter / Space / the right arrow ---
let rp = null;
const interactive = (t) => t && t.closest && t.closest('button, a, input, label, select, textarea');
document.addEventListener('pointerdown', (e) => { if (R.phase !== 'cards' || interactive(e.target)) return; rp = { x: e.clientX, y: e.clientY }; });
document.addEventListener('pointerup', (e) => { if (!rp || R.phase !== 'cards') { rp = null; return; } const d = Math.hypot(e.clientX - rp.x, e.clientY - rp.y); rp = null; advance(d > 40 ? 'swipe' : 'tap'); });
document.addEventListener('keydown', (e) => { if (R.phase !== 'cards' || interactive(e.target)) return; if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); advance('key'); } });
window.__startReveal = () => { if (R.answer) startReveal(); };
`;
