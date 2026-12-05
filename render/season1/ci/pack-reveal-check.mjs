// The opening's reveal after the tear, in headless Chromium (render session
// 98; the owner's Season 1 plan, phase 3, the opening rework part two, and
// FLASH.md's storyboard beats 5-8 and the Zero-Day takeover). Loads
// render/season1/output/pack-pick.html (built by season1/mockup/buildPacks.ts)
// and checks:
//
// The stand-in server: nothing of the cards before the tear (the stand-in's
// file isn't even requested, the page holds no card); once the pack is torn
// the page asks once, for the picked slot; the stand-in refuses a pack that
// isn't torn.
// The deal: the stack of backs the tear left becomes the deck, card for card.
// Beat 5, plain cards: one tap per card; the flip turns the card about its
// long edge (edge-on at the middle: a sliver, never a full-card cut); the
// next tap flies it off while the next one turns.
// Beat 6, the build: a held card waits face down and glowing; its tap dims
// the room and the back climbs its glow stages (only ever up), trembling;
// taps during the build and the hold are ignored.
// Beat 7, the hit: one bloom per hit (none for a pack with no hit), capped,
// at least a second after the last big light; the finish's shine after it.
// Zero-Day: the room goes dark, the terminal types ZERO-DAY DETECTED and the
// breach, the card arrives in a cold green-white with a green and violet ring;
// no colour on screen saturated red.
// Beat 8, the summary: the cards fan in with their finish and NEW badges, the
// pack points, Open another and Done; a Prototype pack's six cards.
// Reduce flashing (every light low), reduced motion (cross-fades, no tremble,
// no motes, no shake), the phone (real touch taps, the fan inside the
// screen), a swipe. Stills of each beat.
// Fails on any miss. Writes check.txt and stills to
// progress/render/evidence/season1-pack-reveal-s98/ (or the folder given).
//
//   node render/season1/ci/pack-reveal-check.mjs [outDir]

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const out = resolve(process.argv[2] ?? join(season1, '../../progress/render/evidence/season1-pack-reveal-s98'));
mkdirSync(out, { recursive: true });
const { loadChromium } = await import(pathToFileURL(resolve(season1, '../ci/pw.mjs')).href);
const chromium = await loadChromium();
const browser = await chromium.launch();
const url = (q = '') => pathToFileURL(join(season1, 'output', 'pack-pick.html')).href + q;

const lines = [];
let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else fail++; lines.push(`${cond ? 'PASS' : 'FAIL'} ${what}`); return cond; };
const note = (s) => lines.push(`     ${s}`);
const DESK = { width: 1280, height: 900 }, PHONE = { width: 390, height: 844 };
const shot = (page, name) => page.screenshot({ path: join(out, name), type: 'jpeg', quality: 84 });

async function open(q, opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.phone ? PHONE : DESK, deviceScaleFactor: 1, reducedMotion: opts.reduce ? 'reduce' : 'no-preference', hasTouch: !!opts.phone, isMobile: !!opts.phone });
  const page = await ctx.newPage();
  const errors = [], requests = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => requests.push({ file: r.url().split('/').pop().split('?')[0], at: Date.now() }));
  await page.goto(url(q));
  await page.waitForTimeout(300);
  return { ctx, page, errors, requests, phone: !!opts.phone };
}
const R = (page) => page.evaluate(() => JSON.parse(JSON.stringify({ phase: window.__reveal.phase, top: window.__reveal.top, face: window.__reveal.face, events: window.__reveal.events, lights: window.__reveal.lights, n: window.__reveal.cards.length })));
// Pick (Enter) and tear (Enter: the 600 ms tear), then wait for the deck.
async function toDeck(g) {
  const { page } = g;
  await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(650);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
}
const tap = async (g) => { if (g.phone) { const c = await g.page.evaluate(() => { const r = document.querySelector('.deck').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); await g.page.touchscreen.tap(c.x, c.y); } else await g.page.keyboard.press('Enter'); };
// Taps until the summary, waiting for each card to take a tap; returns the taps made.
async function toSummary(g, maxTaps = 30) {
  let taps = 0;
  while (taps < maxTaps) {
    const s = await g.page.evaluate(() => ({ phase: window.__reveal.phase }));
    if (s.phase === 'summary' || s.phase === 'done') break;
    await g.page.waitForFunction(() => { const r = window.__reveal; return r.phase !== 'cards' || (r.face !== 'busy' && (r.face === 'down' || performance.now() >= r.holdUntil)); }, null, { timeout: 20000 });
    if ((await g.page.evaluate(() => window.__reveal.phase)) !== 'cards') break;
    await tap(g); taps++;
    await g.page.waitForTimeout(60);
  }
  await g.page.waitForFunction(() => window.__reveal.phase === 'done', null, { timeout: 5000 }).catch(() => {});
  return taps;
}
// A colour string's share of red in linear light (WCAG's saturated red: 0.8 or more), for every rgb() in it.
const RED_FN = `(s) => (String(s).match(/rgba?\\([^)]*\\)/g) || []).map((m) => { const v = m.match(/[\\d.]+/g).map(Number); if (v.length > 3 && v[3] === 0) return 0; const lin = v.slice(0, 3).map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); const sum = lin[0] + lin[1] + lin[2]; return sum > 0.02 ? lin[0] / sum : 0; })`;

// ---------- the stand-in server, the deal, plain cards, the build and a Gold hit (desktop) ----------
{
  const g = await open('?best=gold&rip=11');
  const { page, errors, requests } = g;
  await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(650);
  const before = await page.evaluate(() => ({ standin: typeof window.AITCG_STANDIN, cards: document.querySelectorAll('.rc, .cface').length, text: document.body.innerText }));
  ok(!requests.some((r) => r.file === 'pack-standin.js') && before.standin === 'undefined' && before.cards === 0 && !/Aegis Overwatch|Parity Checker/.test(before.text),
    `stand-in: after the pick and before the tear, no card on the page and the stand-in not even requested (requests: ${[...new Set(requests.map((r) => r.file))].join(', ')})`);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
  const r0 = await R(page);
  const o = await page.evaluate(() => window.__open.events.map((e) => Object.keys(e)[0]));
  ok(requests.filter((r) => r.file === 'pack-standin.js').length === 1 && JSON.stringify(r0.events.slice(0, 2)) === '[{"ask":3},{"answer":5}]' && o[0] === 'torn',
    `stand-in: asked once, for the picked slot (${JSON.stringify(r0.events[0])}), once the pack is torn (${o.join(' -> ')}); it answered five cards`);
  const refused = await page.evaluate(() => window.AITCG_STANDIN.open({ slot: 3 }).then(() => 'answered', (e) => 'refused: ' + e.message));
  ok(refused.startsWith('refused'), `stand-in: a pack that isn't torn gets no cards (${refused})`);
  const deck = await page.evaluate(() => ({ cards: document.querySelectorAll('.deck .rc').length, stack: getComputedStyle(document.querySelector('.slot.chosen .stack')).visibility, backs: [...document.querySelectorAll('.deck .rc .rb')].every((b) => getComputedStyle(b).backgroundImage.includes('data:image/webp') && b.textContent.trim() === ''), w: document.querySelector('.deck').getBoundingClientRect().width }));
  ok(deck.cards === 5 && deck.stack === 'hidden' && deck.backs, `deal: the stack the tear left became the deck: five backs (${deck.cards}), each the Horizon card back (render 125), ${Math.round(deck.w)} px wide; the old stack hidden (${deck.stack})`);
  await shot(page, 'deck-desktop.jpg');
  // beat 5: the first card snaps over: about its long edge, edge-on at the middle
  await page.keyboard.press('Enter');
  const mid = await page.evaluate(() => {
    const k = document.querySelector('.rc[data-i="0"]'), a = k.querySelector('.rin').getAnimations()[0];
    if (!a) return null; a.pause(); const T = a.effect.getTiming().duration;
    const w0 = k.getBoundingClientRect().width;
    const at = (t) => { a.currentTime = t; return k.querySelector('.rin').getBoundingClientRect().width / w0; };
    const res = { T, quarter: at(T * 0.25), half: at(T * 0.5), end: at(T * 0.999) }; a.play(); return res;
  });
  ok(mid && mid.T === 150 && mid.half < 0.12 && mid.quarter > 0.5 && mid.end > 0.9, `beat 5: a plain card turns in ${mid?.T} ms about its long edge: ${Math.round(mid?.quarter * 100)}% of its width a quarter of the way, ${Math.round(mid?.half * 100)}% at the middle (edge-on: a sliver, never a full-card cut), ${Math.round(mid?.end * 100)}% at the end`);
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter'); await page.waitForTimeout(450);
  let r = await R(page);
  ok(r.top === 1 && r.events.slice(-3).map((e) => Object.keys(e)[0]).join() === 'tap,fly,flip', `beat 5: the next tap flies the card off and turns the one under it, one tap a card (${r.events.slice(-3).map((e) => JSON.stringify(e)).join(' ')})`);
  await page.keyboard.press('Enter'); await page.waitForTimeout(450);
  await page.keyboard.press('Enter'); await page.waitForTimeout(450);
  r = await R(page);
  const wait = await page.evaluate(() => ({ g: +getComputedStyle(document.querySelector('.rc[data-i="3"] .rg')).opacity, h: +getComputedStyle(document.querySelector('.rc[data-i="3"] .rh')).opacity }));
  ok(r.top === 3 && r.face === 'down' && wait.g > 0.1 && wait.g <= 0.2, `beat 6: the Rare waits face down and glowing for its own tap (top ${r.top}, ${r.face}; glow ${wait.g.toFixed(2)}, under the flash line)`);
  await page.keyboard.press('Enter'); await page.waitForTimeout(120);
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  r = await R(page);
  ok(r.events.filter((e) => e.act === 'wait').length >= 2 && r.top === 3, `beat 6: taps during the build are ignored (${r.events.filter((e) => e.act === 'wait').length} ignored; still card ${r.top + 1})`);
  await page.waitForFunction(() => window.__reveal.face === 'up', null, { timeout: 6000 });
  r = await R(page);
  ok(r.lights.some((l) => l.what === 'settle') && !r.lights.some((l) => l.what === 'bloom'), `beat 6: a Rare isn't a hit: it lands on a soft settle (${r.lights.find((l) => l.what === 'settle')?.peak}), no bloom`);
  // the Gold: its build climbs, then one bloom
  await page.waitForFunction(() => performance.now() >= window.__reveal.holdUntil, null, { timeout: 5000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  await page.keyboard.press('Enter'); // into the Gold's build
  const samples = [];
  for (let k = 0; k < 16; k++) { await page.waitForTimeout(250); if (await page.evaluate(() => window.__reveal.events.some((e) => e.flip === 4))) break; samples.push(await page.evaluate(() => ({ g: +getComputedStyle(document.querySelector('.rc[data-i="4"] .rg')).opacity, d: +getComputedStyle(document.querySelector('.rdim')).opacity, tr: document.querySelector('.rc[data-i="4"] .rin').style.translate }))); if (k === 10) await shot(page, 'build-gold-stage3.jpg'); }
  const gl = samples.map((s) => s.g);
  const climbs = gl.every((v, i) => i === 0 || v >= gl[i - 1] - 0.005);
  ok(climbs && Math.max(...gl) > 0.55 && Math.max(...samples.map((s) => s.d)) > 0.5 && samples.some((s) => s.tr && s.tr !== '0px 0px'),
    `beat 6: the Gold's build, sampled every 250 ms until its flip: the room dims (to ${Math.max(...samples.map((s) => s.d)).toFixed(2)}), the back's glow only climbs (${gl.map((v) => v.toFixed(2)).join(' ')}), the card trembles`);
  r = await R(page);
  const stages = r.lights.filter((l) => l.what === 'glow' && l.at > r.lights.find((x) => x.what === 'settle').at);
  ok(stages.map((s) => s.colour).join() === '#7fe3ff,#c48bff,#ffcf6a' && stages.every((s, i) => !i || s.peak > stages[i - 1].peak), `beat 6: three stages in the tell's colours, each brighter (${stages.map((s) => `${s.colour} ${s.peak}`).join(', ')})`);
  await page.waitForFunction(() => window.__reveal.lights.some((l) => l.what === 'bloom'), null, { timeout: 8000 });
  await page.waitForTimeout(240);
  const peak = await page.evaluate(() => +getComputedStyle(document.querySelector('.rbloom')).opacity);
  await shot(page, 'hit-gold-bloom.jpg');
  await page.waitForTimeout(1300);
  r = await R(page);
  const bl = r.lights.filter((l) => l.what === 'bloom'), lastBefore = Math.max(...r.lights.filter((l) => l.at < bl[0].at && (l.what === 'bloom')).map((l) => l.at), -1e9);
  const after = await page.evaluate(() => ({ bloom: +getComputedStyle(document.querySelector('.rbloom')).opacity, shine: document.querySelector('.rc[data-i="4"] .face').classList.contains('fx-css-gold'), dim: +getComputedStyle(document.querySelector('.rdim')).opacity }));
  ok(bl.length === 1 && bl[0].colour === '#ffcf6a' && peak > 0.3 && peak <= 0.62 && bl[0].at - lastBefore >= 1000, `beat 7: one bloom for the Gold, in its colour (${bl[0]?.colour}), at ${peak.toFixed(2)} near its peak (capped at 0.62), more than a second after any other big light`);
  ok(after.bloom < 0.02 && after.shine && after.dim < 0.05, `beat 7: the bloom has fallen (${after.bloom.toFixed(3)}), the room is back up (${after.dim.toFixed(3)}), and the Gold's own shine is on (${after.shine})`);
  await shot(page, 'hit-gold-settled.jpg');
  // beat 8
  await page.waitForFunction(() => performance.now() >= window.__reveal.holdUntil, null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.phase === 'done', null, { timeout: 5000 });
  await page.waitForTimeout(700); // the NEW stamps land after the fan
  const sum = await page.evaluate(() => ({ fc: document.querySelectorAll('.fan .fc').length, news: document.querySelectorAll('.fan .new.in').length, chips: [...document.querySelectorAll('.fan .chip')].map((c) => c.textContent), pts: document.querySelector('.sumbar .pts').textContent, acts: [...document.querySelectorAll('.sumbar .acts a')].map((b) => b.textContent), focus: document.activeElement.textContent, names: [...document.querySelectorAll('.fan .fc')].map((f) => f.getAttribute('aria-label')) }));
  ok(sum.fc === 5 && sum.news === 2 && sum.chips.join() === 'GOLD' && /\+5 pack points/.test(sum.pts) && sum.acts.join() === 'Open another,Done' && sum.focus === 'Open another',
    `beat 8: the summary fans five cards (${sum.names.join('; ')}), NEW on the two new ones, the GOLD chip, "${sum.pts}", Open another (focused) and Done`);
  await page.waitForTimeout(500);
  await shot(page, 'summary-gold-desktop.jpg');
  const clip = await page.evaluate(() => [...document.querySelectorAll('.fan .new')].map((b) => { const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return top === b || b.contains(top); }));
  ok(clip.every(Boolean), `beat 8: every NEW badge shows on top, none under the next card (${clip.join(', ')})`);
  // render 122: Done is a link back to Cards & Store (render 116, finding 6; ci/opening-exits-check.mjs walks it)
  await Promise.all([page.waitForURL(/home\.html#\/cards$/), page.click('.sumbar .acts a[data-act="done"]')]);
  ok(/home\.html#\/cards$/.test(page.url()), `beat 8: Done goes back to Cards & Store (${page.url().split('/').pop()})`);
  ok(!errors.length, `Gold: no page error${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await g.ctx.close();
}

// ---------- a pack with no hit: no bloom, no dim build past the Rare ----------
{
  const g = await open('?best=plain');
  await toDeck(g);
  const taps = await toSummary(g);
  const r = await R(g.page);
  ok(r.phase === 'done' && !r.lights.some((l) => l.what === 'bloom') && taps === 7, `no hit: ${taps} taps to the summary (four plain cards one tap each, the Rare's build and its move on, the summary), no bloom anywhere`);
  ok(!g.errors.length, `no hit: no page error${g.errors.length ? `: ${g.errors.join(' | ')}` : ''}`);
  await g.ctx.close();
}

// ---------- Zero-Day: dark, the terminal, the arrival; no saturated red ----------
{
  const g = await open('?best=zeroDay&rip=5');
  const { page } = g;
  await toDeck(g);
  for (let k = 0; k < 6; k++) { const r = await R(page); if (r.top === 4) break; await page.waitForFunction(() => { const r = window.__reveal; return r.face !== 'busy' && (r.face === 'down' || performance.now() >= r.holdUntil); }, null, { timeout: 10000 }); await page.keyboard.press('Enter'); await page.waitForTimeout(80); }
  await page.waitForFunction(() => window.__reveal.top === 4 && window.__reveal.face === 'down', null, { timeout: 10000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.events.some((e) => e.terminal), null, { timeout: 12000 });
  const black = await page.evaluate(() => +getComputedStyle(document.querySelector('.rblack')).opacity);
  await page.waitForFunction(() => /FAILED/.test(document.querySelector('.term').textContent), null, { timeout: 8000 });
  const term = await page.evaluate(() => ({ text: [...document.querySelectorAll('.term .ln')].map((l) => l.textContent), colour: getComputedStyle(document.querySelector('.term')).color, cursor: !!document.querySelector('.term .cur.blink') }));
  ok(black > 0.85 && term.text[0] === 'ZERO-DAY DETECTED' && term.text.some((t) => /containment.*FAILED/.test(t)) && term.cursor, `Zero-Day: the room goes dark (${black.toFixed(2)}), the terminal types "${term.text[0]}" and the breach (${term.text.length} lines), in ${term.colour}, the cursor blinking`);
  await shot(page, 'zero-day-terminal.jpg');
  await page.waitForFunction(() => window.__reveal.lights.some((l) => l.what === 'bloom'), null, { timeout: 8000 });
  await page.waitForTimeout(600);
  await shot(page, 'zero-day-arrival.jpg');
  const z = await page.evaluate((RED) => {
    const red = eval(RED);
    const ring = document.querySelector('.rc[data-i="4"] .ring'), cs = getComputedStyle(ring);
    const all = [cs.backgroundImage, getComputedStyle(document.querySelector('.term')).color, getComputedStyle(document.querySelector('.rbloom')).backgroundImage, ...[...document.querySelectorAll('.rc .rg, .rc .rh')].map((e) => getComputedStyle(e).backgroundImage + ' ' + getComputedStyle(e).boxShadow), ...[...document.querySelectorAll('.rc .ward circle')].map((c) => getComputedStyle(c).stroke)].join(' ');
    return { ring: +cs.opacity, turning: ring.classList.contains('turn'), maxRed: Math.max(0, ...red(all)), bloom: window.__reveal.lights.filter((l) => l.what === 'bloom').map((l) => l.colour) };
  }, RED_FN);
  ok(z.ring > 0.5 && z.turning && z.bloom.join() === '#dcffee', `Zero-Day: the card arrives with one bloom in the cold green-white (${z.bloom.join()}) and the ring, a slow turning band (opacity ${z.ring.toFixed(2)})`);
  ok(z.maxRed < 0.8, `Zero-Day: no colour of the takeover, the glows, the bloom, the ring or the wards is saturated red (highest red share ${z.maxRed.toFixed(2)}, the line is 0.8)`);
  const taps = await toSummary(g);
  ok((await R(page)).phase === 'done', `Zero-Day: on to the summary (${taps} more taps)`);
  ok(!g.errors.length, `Zero-Day: no page error${g.errors.length ? `: ${g.errors.join(' | ')}` : ''}`);
  await g.ctx.close();
}

// ---------- Prototype: six cards; Reduce flashing ----------
{
  const g = await open('?best=prototype&flash=reduced');
  await toDeck(g);
  ok((await R(g.page)).n === 6, 'Prototype: the bonus sixth card joins the deck (six cards)');
  await toSummary(g);
  const r = await R(g.page);
  const fc = await g.page.evaluate(() => ({ n: document.querySelectorAll('.fan .fc').length, chips: [...document.querySelectorAll('.fan .chip')].map((c) => c.textContent) }));
  ok(fc.n === 6 && fc.chips.includes('PROTOTYPE'), `Prototype: the summary fans six cards with the PROTOTYPE chip (${fc.chips.join(', ')})`);
  const bl = r.lights.filter((l) => l.what === 'bloom'), glows = r.lights.filter((l) => l.what === 'glow');
  ok(bl.length === 1 && bl[0].peak < 0.08 && glows.every((l) => l.peak <= 0.2) && r.lights.filter((l) => l.what === 'dim').every((l) => l.peak <= 0.35), `Reduce flashing: every light low: the bloom ${bl.map((l) => l.peak).join()}, the glows ${glows.map((l) => l.peak).join(' ')}, the dims ${r.lights.filter((l) => l.what === 'dim').map((l) => l.peak).join(' ')}`);
  ok(!g.errors.length, `Prototype: no page error${g.errors.length ? `: ${g.errors.join(' | ')}` : ''}`);
  await g.ctx.close();
}

// ---------- reduced motion: cross-fades, no tremble, no motes, no shake ----------
{
  const g = await open('?best=gold', { reduce: true });
  const { page } = g;
  await toDeck(g);
  const fade = await page.evaluate(() => [...document.querySelectorAll('.rc')].every((k) => k.classList.contains('fade')));
  await page.keyboard.press('Enter'); await page.waitForTimeout(40);
  const anim = await page.evaluate(() => ({ rin: document.querySelector('.rc[data-i="0"] .rin').getAnimations().length, rf: document.querySelector('.rc[data-i="0"] .rf').getAnimations().length }));
  ok(fade && anim.rin === 0 && anim.rf === 1, `reduced motion: a card's face cross-fades in (${anim.rf} fade, ${anim.rin} turns)`);
  let motes = 0, shook = false, trembled = false;
  await page.exposeFunction('__seen', (m, s, t) => { motes = Math.max(motes, m); shook ||= s; trembled ||= t; });
  await page.evaluate(() => { const loop = () => { window.__seen(document.querySelectorAll('.mote').length, !!document.querySelector('.deck .shake') && document.querySelector('.deck .shake').getAnimations().length > 0, [...document.querySelectorAll('.rc .rin')].some((e) => e.style.translate && e.style.translate !== '0px 0px')); requestAnimationFrame(loop); }; loop(); });
  await toSummary(g);
  ok(motes === 0 && !shook && !trembled, `reduced motion: no motes (${motes}), no shake, no tremble, all the way to the summary`);
  ok((await R(page)).lights.filter((l) => l.what === 'bloom').length === 1, 'reduced motion: the Gold still lands its one bloom (the moment is kept)');
  await shot(page, 'summary-gold-reduced-motion.jpg');
  ok(!g.errors.length, `reduced motion: no page error${g.errors.length ? `: ${g.errors.join(' | ')}` : ''}`);
  await g.ctx.close();
}

// ---------- the phone: real touch taps, a swipe, the fan inside the screen ----------
{
  const g = await open('?best=fullArt', { phone: true });
  const { page } = g;
  await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(650);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
  const d = await page.evaluate(() => { const r = document.querySelector('.deck').getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width }; });
  ok(d.l >= 16 && d.r <= 390 - 16, `phone: the deck fits the screen with a gutter (${Math.round(d.l)}-${Math.round(d.r)} px, ${Math.round(d.w)} px wide)`);
  await tap(g); await page.waitForTimeout(400);
  // a swipe moves on as a tap does
  const c = await page.evaluate(() => { const r = document.querySelector('.deck').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const cdp = await g.ctx.newCDPSession(page);
  const tp = (x, y) => [{ x, y, id: 1, radiusX: 6, radiusY: 6, force: 1 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(c.x, c.y) });
  for (let k = 1; k <= 6; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(c.x + k * 18, c.y) }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  const r = await R(page);
  ok(r.events.some((e) => e.tap === 'swipe' && e.act === 'fly') && r.top === 1, `phone: a touch tap turns the first card, a swipe flies it off and turns the next (${r.events.filter((e) => e.tap).map((e) => `${e.tap}:${e.act}`).join(' ')})`);
  await shot(page, 'deck-phone.jpg');
  await toSummary(g);
  await page.waitForTimeout(600);
  const fan = await page.evaluate(() => { const rs = [...document.querySelectorAll('.fan .fc')].map((f) => f.getBoundingClientRect()); const b = document.querySelector('.sumbar').getBoundingClientRect(); return { l: Math.min(...rs.map((x) => x.left)), r: Math.max(...rs.map((x) => x.right)), bar: { l: b.left, r: b.right }, scroll: document.documentElement.scrollWidth }; });
  ok(fan.l >= 0 && fan.r <= 390 && fan.scroll <= 390, `phone: the summary's fan inside the screen (${Math.round(fan.l)}-${Math.round(fan.r)} px), no sideways scroll (${fan.scroll} px)`);
  await shot(page, 'summary-fullart-phone.jpg');
  ok(!g.errors.length, `phone: no page error${g.errors.length ? `: ${g.errors.join(' | ')}` : ''}`);
  await g.ctx.close();
}

// ---------- Open another: back to a fresh row ----------
{
  const g = await open('?best=foil');
  await toDeck(g); await toSummary(g);
  await Promise.all([g.page.waitForNavigation(), g.page.click('.sumbar .primary')]);
  await g.page.waitForTimeout(300);
  const s = await g.page.evaluate(() => ({ picked: window.__row.picked, slots: document.querySelectorAll('.slot').length, reveal: window.__reveal.phase }));
  ok(s.picked === null && s.slots === 7 && s.reveal === 'none', `Open another: a fresh row of seven packs, nothing picked (${JSON.stringify(s)})`);
  await g.ctx.close();
}

await browser.close();
const text = [`Pack reveal check (render session 98): ${pass} PASS, ${fail} FAIL`, ...lines].join('\n') + '\n';
writeFileSync(join(out, 'check.txt'), text);
console.log(text);
process.exit(fail ? 1 : 0);
