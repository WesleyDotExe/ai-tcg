// The Watch page's browser check (render session 115; the owner's 2026-12-01 order, point 7: "115 the Watch page").
// Loads render/season1/output/home.html#/watch in headless Chromium for Nova (her agent in a live match, six recent
// matches, three with a replay) and Wren (just signed up, no match), light and dark, at 1440 px and a phone (390 px),
// and checks:
//   - the page draws with no script error (its own or the arena's) and no sideways scroll, and spans the Home's width
//     (1280, 1440, 1920 px);
//   - the hero opens on the owner's own live match (else the first live one) and its scoreboard is the live feed's:
//     both agents, owners, factions, health, the turn, the viewers; no rating or tier on it (Ladder owns them);
//   - Ask for 2x only where the owner's agent plays; the arena is a stand-in page in its full mode, and says so;
//   - Live now: one card per live match the API serves, the owner's first, the one on screen pressed ("Watching");
//     Your replays: one row per match served with a replay, newest first; a new player gets words, not an empty box;
//   - the flows: Watch on another match moves it to the hero (and the arena to its stand-in), focused; Replay shows
//     the result in place of Live and names its request; Back to live; Ask for 2x names its request and its effect;
//     Full screen makes the arena the full-screen element; Results' Replay and the Watch live tile land here; the
//     quiet state (nothing live) says when the next round is; under reduced motion the arena doesn't start by itself;
//   - at most one filled button; every control 24 px or more (WCAG 2.5.8); a visible focus ring on every stop;
//   - text contrast from the pixels (each section shot with its text made transparent; the arena, a WebGL picture
//     with its own HUD, is left out): 4.5:1, 3:1 for large text;
// and writes stills (with squint and greyscale) to the evidence folder.
//
//   node render/season1/ci/watch-page-check.mjs progress/render/evidence/season1-watch-page-s115

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOTEXT_CSS } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-watch-page-s115'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.js', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}
const chromium = await loadPlaywright();
const browser = await chromium.launch();
const lines = [];
let pass = 0, fail = 0;
const say = (s = '') => { lines.push(s); console.log(s); };
const ok = (cond, what) => { if (cond) pass++; else fail++; say(`${cond ? 'PASS' : 'FAIL'} ${what}`); };

/** Text contrast inside each of the page's sections, from the pixels (ci/contrast.mjs's method; the Results check's). */
async function textContrast(page) {
  await page.addStyleTag({ content: NOTEXT_CSS });
  const secs = await page.$$('.wpg > section, .wt-cols > section');
  const out = [];
  for (const sec of secs) {
    const leaves = await sec.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const res = [];
      for (const e of el.querySelectorAll('*')) {
        if (e.closest('[aria-hidden="true"], .btn.pri, .vh, svg, .chip, .wt-stage, .pill')) continue;
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const q = e.getBoundingClientRect(); const s = getComputedStyle(e);
        if (q.width <= 1 || q.height <= 1 || s.visibility === 'hidden' || s.display === 'none') continue;
        const fill = s.backgroundImage === 'none' && /^rgb\(/.test(s.backgroundColor) ? s.backgroundColor : null;
        const fs = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
        res.push({ x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height, color: s.color, fill, large: fs >= 24 || (bold && fs >= 18.66), text: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) });
      }
      return res;
    });
    await sec.evaluate((el) => el.classList.add('__notext'));
    const png = (await sec.screenshot({ type: 'png' })).toString('base64');
    await sec.evaluate((el) => el.classList.remove('__notext'));
    const res = await page.evaluate(async ({ png, leaves }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
      const rgb = (c) => c.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => (c.startsWith('color(') ? v * 255 : v));
      return leaves.map((f) => {
        const d = g.getImageData(Math.max(0, Math.floor(f.x)), Math.max(0, Math.floor(f.y)), Math.max(1, Math.floor(f.w)), Math.max(1, Math.floor(f.h))).data;
        let sum = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { sum += L(d[i], d[i + 1], d[i + 2]); n++; }
        const bg = f.fill ? L(...rgb(f.fill)) : sum / n;
        const fg = L(...rgb(f.color));
        return { ...f, cr: (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) };
      });
    }, { png, leaves });
    out.push(...res);
  }
  const low = out.filter((r) => r.cr < (r.large ? 3 : 4.5));
  const worst = out.reduce((a, b) => (b.cr < a.cr ? b : a), { cr: 99, text: '' });
  return { n: out.length, worst, low };
}

const STAND_INS = ['arena-cortex-vs-aegis-sig-seed2.html', 'arena-swarm-vs-null-seed4.html'];
/** The arena inside the hero: its page, whether it plays, and its own errors. */
async function arenaState(page) {
  const fr = page.frames().find((f) => /arena-.*\.html/.test(f.url()));
  if (!fr) return null;
  await fr.waitForFunction(() => !!window.__s1, null, { timeout: 15000 }).catch(() => {});
  return fr.evaluate(() => ({ url: location.pathname.split('/').pop() + location.search, ok: !!window.__s1, mode: document.body.classList.contains('full'), play: document.getElementById('play')?.getAttribute('aria-pressed') }));
}

// The page uses the Home's width (as the Agent and Results pages).
for (const w of [1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(`${PAGE}?owner=nova&theme=light#/`);
  await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const r = document.querySelector('.ugrid').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  await page.evaluate(() => { location.hash = '#/watch'; });
  await page.waitForTimeout(300);
  const a = await page.evaluate(() => { const r = document.querySelector('.wpg').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  ok(Math.abs(a[0] - g[0]) <= 1 && Math.abs(a[1] - g[1]) <= 1, `${w} px: the Watch page spans the Home's width (page ${a[0]}-${a[1]}, Home's grid ${g[0]}-${g[1]})`);
  await page.close();
}

const API = JSON.parse(readFileSync(join(season1, 'mockup', 'data', 'home-data.json'), 'utf8')).owners;

for (const owner of ['nova', 'wren']) {
  const d = API[owner];
  const L = d.live;
  const first = L.matches.find((m) => m.matchId === L.mine) ?? L.matches[0];
  const order = [...L.matches].sort((a, b) => (a.matchId === L.mine ? -1 : b.matchId === L.mine ? 1 : 0));
  const reps = d.matches.matches.filter((m) => m.hasReplay);
  for (const theme of ['light', 'dark']) {
    for (const [w, h, dev] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(`${PAGE}?owner=${owner}&theme=${theme}#/watch`);
      await page.waitForSelector('.wpg');
      const arena = await arenaState(page);
      await page.waitForTimeout(300);
      const tag = `${owner} ${theme} ${dev}`;
      say(`\n== ${tag}`);
      ok(errs.length === 0, `${tag}: no script errors, the page's or the arena's ${errs.join(' | ')}`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= w, `${tag}: no sideways scroll (${sw} px in ${w})`);
      const f = await page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const head = [...document.querySelectorAll('.wt-now')].find((x) => !x.hidden);
        const side = (el) => ({ agent: el.querySelector('.wt-an b').textContent, ow: el.querySelector('.wt-ow').textContent, hp: el.querySelector('.wt-hn').textContent, bar: el.querySelector('.wt-hp i').style.width });
        const st = document.querySelector('.wt-stage').getBoundingClientRect();
        return {
          now: document.querySelector('.wt-hero').dataset.now, visible: document.querySelectorAll('.wt-now:not([hidden])').length,
          title: head.querySelector('.wt-t').textContent, live: !!head.querySelector('[data-live]'),
          sides: [...head.querySelectorAll('.wt-side')].map(side), turn: head.querySelector('.wt-turn b').textContent, viewers: head.querySelector('.wt-vw').textContent,
          heroText: head.textContent, ask: !!head.querySelector('.wt-2x'), speed: head.querySelector('[data-fact="speed"]').textContent,
          src: document.querySelector('.wt-arena').getAttribute('src'), cap: document.querySelector('.wt-cap').textContent, stage: [Math.round(st.width), Math.round(st.height)], vh: innerHeight,
          cards: [...document.querySelectorAll('.wt-live > li')].map((c) => ({ key: c.dataset.key, names: [...c.querySelectorAll('.wl-n b')].map((b) => b.textContent), hp: [...c.querySelectorAll('.wl-hn')].map((b) => b.textContent), chip: c.querySelector('.wt-chip')?.textContent ?? null, pressed: c.querySelector('[data-watch]').getAttribute('aria-pressed'), btn: c.querySelector('[data-watch]').textContent })),
          reps: [...document.querySelectorAll('.wt-rep > li')].map((r) => r.dataset.key),
          repWords: document.querySelector('#replays [data-fact="replays"]').textContent,
          pris: [...document.querySelectorAll('.wpg .btn.pri')].filter(vis).map((b) => b.textContent),
          small: [...document.querySelectorAll('.wpg button, .wpg a')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: r.width, h: r.height }; }).filter((r) => r.w < 24 || r.h < 24),
        };
      });
      ok(f.now === `live:${first.matchId}` && f.visible === 1, `${tag}: the hero opens on ${L.mine ? 'the owner\'s own live match' : 'the first live match'} (${f.now}), one head shown`);
      ok(f.title === `${first.p1.agentName} vs ${first.p2.agentName}` && f.live, `${tag}: its title is the two agents ("${f.title}"), marked Live`);
      const sideOk = (s, seat) => { const p = first[seat], n = first.now[seat]; return s.agent === p.agentName && s.ow.endsWith(`· ${p.faction}`) && s.hp.startsWith(`${n.health} of ${n.maxHealth}`) && s.bar === `${Math.round((100 * n.health) / n.maxHealth)}%`; };
      ok(f.sides.length === 2 && sideOk(f.sides[0], 'p1') && sideOk(f.sides[1], 'p2'), `${tag}: the scoreboard's two sides are the feed's: names, factions, health and bars (${f.sides.map((s) => `${s.agent} ${s.hp}`).join(' / ')})`);
      ok(f.turn === String(first.now.turn) && f.viewers === `${first.viewers} viewer${first.viewers === 1 ? '' : 's'}`, `${tag}: the turn (${f.turn}) and viewers ("${f.viewers}") are the feed's`);
      const rt = [first.p1.rating, first.p2.rating].map((r) => Math.round(r).toLocaleString('en-AU'));
      ok(!/Platinum|Bronze|Placement|Gold|Silver|Diamond|Mythic/.test(f.heroText) && !rt.some((r) => f.heroText.includes(r)), `${tag}: no rating or tier on the scoreboard (Ladder owns them)`);
      ok(f.ask === !!L.mine, `${tag}: Ask for 2× ${L.mine ? 'is offered: the owner\'s agent plays' : 'is not offered: only the players\' owners vote'} ("${f.speed.trim()}")`);
      ok(STAND_INS.some((p) => f.src?.startsWith(p + '?mode=full&embed=watch')) && /captured replay/.test(f.cap), `${tag}: the arena is a stand-in in its full mode (${f.src}), and the words say so`);
      ok(arena && arena.ok && arena.mode && arena.play === 'true', `${tag}: the arena page runs in the hero, full mode, playing (${arena && arena.url})`);
      ok(f.stage[1] >= 500 && f.stage[0] >= w - (dev === 'phone' ? 80 : 160), `${tag}: the arena is large: ${f.stage[0]} x ${f.stage[1]} px`);
      ok(f.cards.length === L.matches.length && f.cards.every((c, i) => c.key === `live:${order[i].matchId}` && c.names[0] === order[i].p1.agentName && c.names[1] === order[i].p2.agentName && c.hp[0] === String(order[i].now.p1.health) && c.hp[1] === String(order[i].now.p2.health)), `${tag}: Live now has one card per live match (${f.cards.length}), ${L.mine ? 'the owner\'s first, ' : ''}each with the feed's names and health`);
      ok(f.cards.filter((c) => c.pressed === 'true').length === 1 && f.cards.find((c) => c.pressed === 'true').key === f.now && f.cards.find((c) => c.pressed === 'true').btn === 'Watching', `${tag}: the card on screen says Watching, pressed; the rest Watch`);
      ok(L.mine ? f.cards[0].chip === 'Your match' : f.cards.every((c) => c.chip !== 'Your match'), `${tag}: "Your match" ${L.mine ? 'marks the owner\'s card' : 'marks nothing (no match of theirs is on)'}`);
      if (reps.length) ok(f.reps.length === reps.length && f.reps.every((k, i) => k === `replay:${reps[i].matchId}`), `${tag}: Your replays lists the ${reps.length} matches served with a replay, newest first`);
      else ok(f.reps.length === 0 && /No replays yet\. Each match .+ plays keeps its replay here/.test(f.repWords), `${tag}: no replay yet: the words say where they will be ("${f.repWords}")`);
      ok(f.pris.length <= 1, `${tag}: at most one filled button (${f.pris.join(', ') || 'none'})`);
      ok(f.small.length === 0, `${tag}: every control 24 px or more ${f.small.map((s) => `${s.t} ${s.w.toFixed(0)}x${s.h.toFixed(0)}`).join('; ')}`);
      await page.setViewportSize({ width: w, height: await page.evaluate(() => document.documentElement.scrollHeight) });
      await page.waitForTimeout(400);
      const c = await textContrast(page);
      ok(c.low.length === 0, `${tag}: text contrast over ${c.n} lines, lowest ${c.worst.cr.toFixed(2)}:1 ("${c.worst.text}") ${c.low.map((l) => `"${l.text}" ${l.cr.toFixed(2)}`).join('; ')}`);
      const file = `${owner}-${theme}-${dev}`;
      await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, `${file}.jpg`), fullPage: true });
      if (theme === 'light' && dev === 'desktop') {
        await page.addStyleTag({ content: 'body { filter: blur(7px); }' });
        await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, `${file}-squint.jpg`), fullPage: true });
        await page.addStyleTag({ content: 'body { filter: grayscale(1); }' });
        await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, `${file}-grey.jpg`), fullPage: true });
      }
      await page.close();
    }
  }
}

// The flows, Nova at 1440 px in light.
{
  const d = API.nova;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  say('\n== flows (nova light desktop)');
  const now = () => page.evaluate(() => ({ now: document.querySelector('.wt-hero').dataset.now, src: document.querySelector('.wt-arena').getAttribute('src'), st: document.getElementById('wt-st').textContent, focus: document.activeElement === document.querySelector('.wt-hero'), live: !!document.querySelector('.wt-now:not([hidden]) [data-live]'), cap: document.querySelector('.wt-cap').textContent, stand: document.querySelector('[data-stand-name]').textContent }));
  // The Watch live tile lands here: its arrow and its Full screen.
  for (const sel of ['.tile[data-tile="watch"] a.open', '.tile[data-tile="watch"] .btn:has-text("Full screen")']) {
    await page.goto(`${PAGE}?owner=nova&theme=light#/`);
    await page.waitForSelector('.ugrid');
    await page.click(sel);
    await page.waitForSelector('.wpg');
    const r = await now();
    ok(r.now === `live:${d.live.mine}`, `the Watch live tile's ${sel.includes('open') ? 'arrow' : 'Full screen'} opens Watch on the owner's match (${r.now})`);
  }
  // Watch another match.
  const other = d.live.matches.find((m) => m.matchId !== d.live.mine);
  const before = await now();
  await page.click(`.wt-live [data-watch="live:${other.matchId}"]`);
  await page.waitForTimeout(300);
  let r = await now();
  const pressed = await page.evaluate(() => [...document.querySelectorAll('.wt-live [aria-pressed="true"]')].map((b) => b.dataset.watch));
  ok(r.now === `live:${other.matchId}` && r.focus && pressed.length === 1 && pressed[0] === r.now, `Watch on ${other.p1.agentName} vs ${other.p2.agentName} moves it to the hero, focused, its card pressed`);
  ok(r.src !== before.src && STAND_INS.some((p) => r.src.startsWith(p)) && r.cap.includes(r.stand), `the arena moves to that match's stand-in (${r.src.split('?')[0]}), named under it ("${r.stand}")`);
  ok(!(await page.evaluate(() => !!document.querySelector('.wt-now:not([hidden]) .wt-2x'))), 'a match the owner\'s agent isn\'t in offers no 2× vote');
  // A replay.
  const rep = d.matches.matches.find((m) => m.hasReplay);
  await page.click(`.wt-rep [data-watch="replay:${rep.matchId}"]`);
  await page.waitForTimeout(300);
  r = await now();
  const res = await page.evaluate(() => document.querySelector('.wt-now:not([hidden]) .wt-res').textContent);
  ok(r.now === `replay:${rep.matchId}` && !r.live && /^\S+ ?Won against/.test(res.trim()) && res.includes(`${rep.turns} turns`), `Replay shows ${rep.matchId}: its result in place of Live ("${res.trim()}")`);
  ok(r.st.includes(`GET /api/matches/${rep.matchId}/replay`) && /doesn't serve replays/.test(r.cap), `the replay names its request ("${r.st}") and the words say a stand-in plays`);
  await page.click('.wt-now:not([hidden]) [data-watch]:has-text("Back to live")');
  await page.waitForTimeout(200);
  r = await now();
  ok(r.now === `live:${d.live.mine}` && r.st === '', `Back to live returns to the owner's match (${r.now})`);
  // Ask for 2x.
  await page.click('.wt-now:not([hidden]) .wt-2x');
  r = await now();
  const asked = await page.getAttribute('.wt-now:not([hidden]) .wt-2x', 'aria-pressed');
  ok(asked === 'true' && r.st.includes(`PUT /api/live/${d.live.mine}/speed { "ask": true }`) && /agrees to what you ask/.test(r.st), `Ask for 2× is pressed and names its request and what happens ("${r.st}")`);
  await page.click('.wt-now:not([hidden]) .wt-2x');
  r = await now();
  ok((await page.getAttribute('.wt-now:not([hidden]) .wt-2x', 'aria-pressed')) === 'false' && r.st.includes('{ "ask": false }'), 'a second press takes the ask back');
  // Full screen.
  await page.click('.wt-now:not([hidden]) .wt-fs');
  await page.waitForTimeout(500);
  const fs = await page.evaluate(() => document.fullscreenElement && document.fullscreenElement.classList.contains('wt-arena'));
  ok(fs, 'Full screen makes the arena the full-screen element');
  await page.evaluate(() => document.exitFullscreen && document.fullscreenElement && document.exitFullscreen());
  await page.waitForTimeout(300);
  // The quiet state (nothing live): the page's own head for it.
  await page.evaluate(() => window.S1_WATCH.show('quiet'));
  const q = await page.evaluate(() => ({ text: document.querySelector('.wt-now:not([hidden])').textContent, stage: document.querySelector('.wt-stage').hidden, btn: document.querySelector('.wt-now:not([hidden]) [data-watch]')?.dataset.watch }));
  ok(/No match is on/.test(q.text) && /next round starts on the hour/.test(q.text) && q.stage && q.btn === `replay:${d.matches.matches.find((m) => m.hasReplay).matchId}`, `nothing live: "No match is on", when the next round is, no empty arena, and Replay your last match (${q.btn})`);
  await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, 'flow-quiet.jpg') });
  // From Results: Replay opens Watch with the match replaying.
  await page.goto(`${PAGE}?owner=nova&theme=light#/results`);
  await page.waitForSelector('.rs');
  const rid = await page.getAttribute('#history .lnk[data-replay]', 'data-replay');
  await page.click('#history .lnk[data-replay]');
  await page.waitForSelector('.wpg');
  await page.waitForTimeout(300);
  r = await now();
  ok(r.now === `replay:${rid}` && r.focus && r.st.includes(`/api/matches/${rid}/replay`), `Results' Replay opens Watch with ${rid} replaying, the hero focused`);
  const under = await page.evaluate(() => { const t = document.querySelector('.wt-now:not([hidden]) .wt-t').getBoundingClientRect(), n = document.querySelector('.topnav').getBoundingClientRect(); return [Math.round(t.top), Math.round(n.bottom)]; });
  ok(under[0] >= under[1], `the replay's title lands below the sticky top bar (title at ${under[0]} px, bar ends at ${under[1]} px)`);
  await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, 'flow-replay.jpg') });
  // Your replays' link goes to Results' match history.
  await page.click('#replays a[data-go="results"]');
  await page.waitForSelector('.rs');
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.activeElement === document.getElementById('history')), '"Every match, with its log, in Results" lands on Results\' match history');
  // Focus rings: tab through the page.
  await page.goto(`${PAGE}?owner=nova&theme=light#/watch`);
  await page.waitForSelector('.wpg');
  await page.evaluate(() => document.querySelector('.wt-hero').focus());
  const noRing = [];
  let stops = 0;
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const t = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.closest('.wpg') || e.tagName === 'IFRAME') return null; const s = getComputedStyle(e); return { t: (e.textContent || '').trim().slice(0, 24), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
    if (t) { stops++; if (!t.ring) noRing.push(t.t); }
  }
  ok(noRing.length === 0 && stops >= 6, `every focus stop on the page shows a 2 px ring (${noRing.join(', ') || `${stops} stops`})`);
  ok(errs.length === 0, `no script errors in the flows ${errs.join(' | ')}`);
  await page.close();
}

// The arena's live transport (render 117): a live head gives the arena `live=1`; the feed releases moves on its own
// clock; Back and the scrubber reach only what is out, Forward stops at the last move out, the local 1x / 2x is
// gone (the page's Ask for 2× is the match's speed), and Go live returns to the newest move. A replay keeps the
// replay's transport.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`${PAGE}?owner=nova&theme=light#/watch`);
  await page.waitForSelector('.wpg');
  say('\n== the live transport (nova light desktop)');
  const a = await arenaState(page);
  const fr = page.frames().find((f) => /arena-.*\.html/.test(f.url()));
  const T = () => fr.evaluate(() => { const $ = (id) => document.getElementById(id); return { speed: !$('speed').hidden && $('speed').getClientRects().length > 0, golive: $('golive').hidden ? null : $('golive').textContent, atLive: document.body.dataset.atLive, released: Number(document.body.dataset.released), beat: Number(document.body.dataset.beat), beats: window.__s1.beats, max: Number($('scrub').max), next: $('next').disabled, label: $('scrub').getAttribute('aria-label'), pos: $('pos').textContent }; });
  ok(a && a.url.includes('live=1'), `a live head gives the arena its live transport (${a && a.url})`);
  let t = await T();
  ok(!t.speed && t.golive !== null, `no local speed button on a live match; Go live is there ("${t.golive}")`);
  ok(t.max === t.released && t.released < t.beats - 1, `the scrubber reaches only the released moves (max ${t.max} = released ${t.released} of ${t.beats - 1})`);
  await page.waitForTimeout(3500);
  const t2 = await T();
  ok(t2.released > t.released && t2.beat === t2.released && t2.atLive === 'true' && t2.golive === '● Live' && t2.next, `the feed releases moves and the arena follows the newest, Forward off at it (released ${t.released} -> ${t2.released}, on ${t2.beat}, "${t2.golive}")`);
  // Pause and step back: behind live; the feed goes on; Forward stops at the last move out; Go live returns.
  await fr.click('#play');
  const paused = (await T()).beat;
  await fr.click('#prev'); await fr.click('#prev');
  const t3 = await T();
  ok(t3.beat === paused - 2 && t3.atLive === 'false' && t3.golive === 'Go live' && !t3.next, `paused and two moves back: behind live, "Go live" offered, Forward on (on ${t3.beat}, released ${t3.released})`);
  ok(!t2.pos.includes('/') && !t3.pos.includes('/') && /\d+ moves? behind$/.test(t3.pos), `a live view never shows the match's length; behind live it says how far ("${t2.pos}"; "${t3.pos}")`);
  await fr.evaluate(() => { const sc = document.getElementById('scrub'); sc.value = String(window.__s1.beats - 1); sc.dispatchEvent(new Event('input')); });
  const t4 = await T();
  ok(t4.beat <= t4.released && t4.beat < t4.beats - 1, `the scrubber can't go past the last move out (asked for ${t4.beats - 1}, shows ${t4.beat}, released ${t4.released})`);
  await page.waitForTimeout(2500);
  await fr.click('#golive');
  const t5 = await T();
  ok(t5.beat === t5.released && t5.atLive === 'true' && t5.released > t3.released, `Go live jumps to the newest move and plays on (on ${t5.beat} = released ${t5.released}; the feed kept going while paused, from ${t3.released})`);
  // A replay keeps the replay's transport.
  const key = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-watch^="replay:"]')].find((x) => x.getClientRects().length); return b && b.dataset.watch; });
  if (key) {
    await page.locator(`[data-watch="${key}"]`).filter({ visible: true }).first().click();
    await page.waitForTimeout(600);
    const ar = await arenaState(page);
    const fr2 = page.frames().find((f) => /arena-.*\.html/.test(f.url()));
    const r = await fr2.evaluate(() => ({ speed: !document.getElementById('speed').hidden, golive: !document.getElementById('golive').hidden, max: Number(document.getElementById('scrub').max), beats: window.__s1.beats }));
    ok(!ar.url.includes('live=1') && r.speed && !r.golive && r.max === r.beats - 1, `a replay keeps the replay's transport: 1x / 2x, the whole match on the scrubber, no Go live (${ar.url})`);
  } else ok(false, 'a replay to open on the page (none shown)');
  await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, 'live-transport.jpg') });
  ok(errs.length === 0, `no script errors in the live transport ${errs.join(' | ')}`);
  await page.close();
}

// Reduced motion: the arena waits for its own Play (WCAG 2.2.2, 2.3.3).
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${PAGE}?owner=nova&theme=light#/watch`);
  await page.waitForSelector('.wpg');
  const a = await arenaState(page);
  ok(a && !a.url.includes('play=1') && a.play === 'false', `under reduced motion the arena doesn't start by itself (${a && a.url}, playing ${a && a.play})`);
  await ctx.close();
}

await browser.close();
say(`\n${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
process.exit(fail ? 1 : 0);
