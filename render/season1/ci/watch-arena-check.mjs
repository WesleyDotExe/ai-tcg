// Watch live's arena on the Home (render session 103, step c: the approved
// tile sheet's Watch live, L at 2x2 with the arena landscape). The tile embeds
// the real Season 1 arena page in its tile mode; this check drives it in
// headless Chromium and measures, from the frame itself:
//   - the arena loads in the tile, plays by itself (its beat moves) and draws
//     (its WebGL canvas is the frame's size, with no page errors);
//   - the tile's pause button stops it (the beat holds for 3 s) and plays it
//     again (the beat moves), its pressed state and label following the
//     arena's own messages (WCAG 2.2.2: moving content can be paused);
//   - the button is reachable by Tab and works with Enter;
//   - under reduced motion the arena starts still on a beat from the match's
//     middle and the button offers Play;
//   - the arena sits wholly inside the tile, landscape across its width at L,
//     portrait at M; the still under it is the same box;
//   - nothing is requested from outside the page's folder.
//
//   node render/season1/ci/watch-arena-check.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-watch-arena-s103'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}
const chromium = await loadPlaywright();
const browser = await chromium.launch();
const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) pass++; else fail++; say(`${ok ? 'PASS' : 'FAIL'} ${what}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(viewport, query, reducedMotion = 'no-preference') {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion });
  const page = await ctx.newPage();
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { if (!r.url().startsWith('file://') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outside.push(r.url()); });
  await page.goto(PAGE + query);
  return { ctx, page, errors, outside };
}
const arenaFrame = (page) => page.frames().find((f) => f.url().includes('embed=home'));
async function waitArena(page) {
  for (let i = 0; i < 60; i++) {
    const f = arenaFrame(page);
    if (f) { const ok = await f.evaluate(() => !!document.body.dataset.beat).catch(() => false); if (ok) return f; }
    await sleep(250);
  }
  return null;
}
const beatOf = (f) => f.evaluate(() => Number(document.body.dataset.beat));
const btn = (page) => page.evaluate(() => { const b = document.querySelector('.tile[data-tile="watch"] .pz[data-arena]'); return b ? { pressed: b.getAttribute('aria-pressed'), label: b.getAttribute('aria-label') } : null; });

for (const board of ['recommended', 'M']) {
  const size = board === 'recommended' ? 'L' : 'M';
  say(`\n=== Watch live ${size} (board ${board}, 1440x1200) ===`);
  const { ctx, page, errors, outside } = await open({ width: 1440, height: 1200 }, `?owner=nova&board=${board}`);
  const f = await waitArena(page);
  check(!!f, `${size}: the arena page loads inside the tile`);
  if (!f) { await ctx.close(); continue; }
  const geo = await page.evaluate(() => {
    const t = document.querySelector('.tile[data-tile="watch"]'), a = t.querySelector('iframe.arena3d'), p = t.querySelector('.arena.poster');
    const r = t.getBoundingClientRect(), q = a.getBoundingClientRect(), s = p.getBoundingClientRect();
    return { tw: r.width, th: r.height, w: q.width, h: q.height, inside: q.left >= r.left && q.right <= r.right && q.top >= r.top && q.bottom <= r.bottom, poster: Math.abs(s.width - q.width) < 1 && Math.abs(s.height - q.height) < 1, w0: t.dataset.w, h0: t.dataset.h };
  });
  say(`tile ${geo.w0}x${geo.h0} units, ${geo.tw.toFixed(0)}x${geo.th.toFixed(0)}px; arena ${geo.w.toFixed(0)}x${geo.h.toFixed(0)}px`);
  check(geo.inside && (size === 'L' ? geo.w >= geo.h && geo.w >= geo.tw - 34 && geo.w0 === '2' && geo.h0 === '2' : geo.h > geo.w), `${size}: the arena is wholly inside the tile, ${size === 'L' ? 'landscape across its width, the tile 2x2' : 'portrait'}`);
  check(geo.poster, `${size}: the still under the arena is the arena's own box (never an empty box while it loads)`);
  const canvas = await f.evaluate(() => { const c = document.querySelector('canvas'); return c ? { w: c.clientWidth, h: c.clientHeight, vw: innerWidth, vh: innerHeight, tile: document.body.classList.contains('tile'), embed: document.body.classList.contains('embed') } : null; });
  // Tile mode keeps its two slim HUDs above and below the 3D stage, so the canvas is the frame's width and most of its height.
  check(!!canvas && canvas.tile && canvas.embed && Math.abs(canvas.w - canvas.vw) <= 1 && canvas.h >= canvas.vh * 0.6, `${size}: the arena runs in its tile mode, its 3D canvas the frame's width and ${canvas ? Math.round(100 * canvas.h / canvas.vh) : 0}% of its height between the HUDs (${canvas ? canvas.w + 'x' + canvas.h + ' of ' + canvas.vw + 'x' + canvas.vh : 'none'})`);
  const b0 = await beatOf(f); await sleep(3500); const b1 = await beatOf(f);
  check(b1 > b0, `${size}: it plays by itself (beat ${b0} -> ${b1} in 3.5 s)`);
  const s0 = await btn(page);
  check(s0 && s0.pressed === 'false' && s0.label === 'Pause the arena', `${size}: the button offers Pause while it plays`);
  await page.click('.tile[data-tile="watch"] .pz[data-arena]');
  await sleep(500);
  const p0 = await beatOf(f); await sleep(3000); const p1 = await beatOf(f);
  const s1 = await btn(page);
  check(p0 === p1 && s1.pressed === 'true' && s1.label === 'Play the arena', `${size}: Pause stops it (beat held at ${p0} for 3 s) and the button offers Play`);
  await page.screenshot({ path: join(OUT, `watch-${size}-paused.jpg`), type: 'jpeg', quality: 82, clip: await page.evaluate(() => { const r = document.querySelector('.tile[data-tile="watch"]').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }) });
  // Keyboard: from Full screen, Shift+Tab reaches the button (a real key, so the focus ring shows); Enter plays it again.
  await page.focus('.tile[data-tile="watch"] .foot .btn[data-go="watch"]');
  await page.keyboard.press('Shift+Tab');
  const focused = await page.evaluate(() => document.activeElement?.matches('.pz[data-arena]') && getComputedStyle(document.activeElement).outlineStyle !== 'none');
  await page.keyboard.press('Enter');
  await sleep(3000);
  const k1 = await beatOf(f);
  const s2 = await btn(page);
  check(focused && k1 > p1 && s2.pressed === 'false', `${size}: the button takes focus with a ring, and Enter plays it again (beat ${p1} -> ${k1})`);
  check(!errors.length, `${size}: no page errors${errors.length ? ': ' + errors.join('; ') : ''}`);
  check(!outside.length, `${size}: nothing requested from outside the page's folder${outside.length ? ': ' + outside.slice(0, 3).join(', ') : ''}`);
  await ctx.close();
}

say('\n=== reduced motion (L, 1440x1200) ===');
{
  const { ctx, page, errors } = await open({ width: 1440, height: 1200 }, '?owner=nova', 'reduce');
  const f = await waitArena(page);
  check(!!f, 'reduced motion: the arena loads');
  if (f) {
    await sleep(800);
    const info = await f.evaluate(() => ({ beat: Number(document.body.dataset.beat), beats: window.__s1.beats }));
    await sleep(3000);
    const b1 = await beatOf(f);
    const s = await btn(page);
    check(info.beat === b1 && info.beat >= Math.floor((info.beats - 1) * 0.5), `reduced motion: it starts still, mid-match (beat ${info.beat} of ${info.beats}, held for 3 s)`);
    check(s.pressed === 'true' && s.label === 'Play the arena', 'reduced motion: the button offers Play');
    await page.screenshot({ path: join(OUT, 'watch-L-reduced-motion.jpg'), type: 'jpeg', quality: 82, clip: await page.evaluate(() => { const r = document.querySelector('.tile[data-tile="watch"]').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }) });
  }
  check(!errors.length, `reduced motion: no page errors${errors.length ? ': ' + errors.join('; ') : ''}`);
  await ctx.close();
}

say('\n=== dark theme still (L) ===');
{
  const { ctx, page } = await open({ width: 1440, height: 1200 }, '?owner=wren&theme=dark');
  const f = await waitArena(page);
  if (f) { await sleep(4000); await page.screenshot({ path: join(OUT, 'watch-L-dark-wren.jpg'), type: 'jpeg', quality: 82, clip: await page.evaluate(() => { const r = document.querySelector('.tile[data-tile="watch"]').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }) }); }
  await ctx.close();
}

await browser.close();
say(`\n${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
process.exit(fail ? 1 : 0);
