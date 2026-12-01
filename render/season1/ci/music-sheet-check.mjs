// The Season 1 music tool's design sheet, checked in headless Chromium (render session 110). The sheet is a design
// page (output/music-sheet.html, built by mockup/buildMusicSheet.ts) for the owner's approval; this measures what it
// has to get right before the owner marks it up, never assumed:
//   - no page errors, no outside requests, no audio made (no AudioContext is created) in light and dark;
//   - every tile's and panel's content sits inside its box, and the tiles keep their grid sizes (S 1x1, M 2x1, L 2x2);
//   - the steps are targets of 24 px or more apart (WCAG 2.5.8) at every size, the phone's 34 px;
//   - a step on and a step off differ by 3:1 or more, and an off step's edge is 3:1 or more on its glass (WCAG 1.4.11),
//     measured from the pixels in both themes;
//   - a step toggles on click and Space, the arrow keys move along the grid, the phone's half-bar switch shows the
//     other eight steps;
//   - the page fits a 390 px phone with no sideways scroll except inside the 1440 px tile rows.
// Stills for the owner: progress/render/evidence/season1-music-spec-s110/.
//   node render/season1/ci/music-sheet-check.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = join(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-music-spec-s110'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'music-sheet.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}

const lines = [];
let pass = 0, fail = 0;
const ok = (cond, what) => { (cond ? pass++ : fail++); lines.push(`${cond ? 'PASS' : 'FAIL'}  ${what}`); };

const chromium = await loadPlaywright();
const browser = await chromium.launch();

async function open(opts = {}, query = '?still=1') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__audio = 0;
    for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) { const C = window[k]; window[k] = function (...a) { window.__audio++; return new C(...a); }; }
  });
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) outside.push(r.url()); });
  await page.goto(PAGE + query);
  await page.waitForFunction(() => window.__musicReady === true);
  return { ctx, page, errors, outside };
}

// Mean relative luminance of a box in a PNG of the page (decoded in the page).
async function lum(page, png, boxes) {
  return page.evaluate(async ({ png, boxes }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return boxes.map((b) => {
      const d = g.getImageData(Math.round(b.x), Math.round(b.y), Math.max(1, Math.round(b.w)), Math.max(1, Math.round(b.h))).data;
      let s = 0, n = 0;
      for (let i = 0; i < d.length; i += 4) { s += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); n++; }
      return s / n;
    });
  }, { png, boxes });
}
const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

for (const theme of ['light', 'dark']) {
  const { ctx, page, errors, outside } = await open({}, `?still=1&theme=${theme}`);
  await page.waitForTimeout(200);
  ok(errors.length === 0, `${theme}: no page errors${errors.length ? ' (' + errors.join('; ') + ')' : ''}`);
  ok(outside.length === 0, `${theme}: no outside requests${outside.length ? ' (' + outside.join(', ') + ')' : ''}`);
  ok((await page.evaluate(() => window.__audio)) === 0, `${theme}: no AudioContext made (design only: the sheet makes no sound)`);

  // Fit: every part's content inside its box; the tiles' sizes on the grid.
  const fit = await page.evaluate(() => [...document.querySelectorAll('.tile.ms, .pop.mpop, .maker')].map((t) => {
    const r = t.getBoundingClientRect();
    let worst = 0, who = '';
    for (const e of t.querySelectorAll('*')) {
      if (e.closest('svg') && e.tagName !== 'svg') continue;
      if (e.closest('[hidden]')) continue;
      const q = e.getBoundingClientRect(); if (!q.width || !q.height) continue;
      const over = Math.max(r.left - q.left, q.right - r.right, r.top - q.top, q.bottom - r.bottom);
      if (over > worst) { worst = over; who = `${e.tagName.toLowerCase()}.${e.className} "${(e.textContent || '').trim().slice(0, 20)}"`; }
    }
    return { part: t.dataset.part || 'tile', size: t.dataset.size || '', owner: t.dataset.owner, w: Math.round(r.width), h: Math.round(r.height), over: Math.round(worst), who };
  }));
  for (const f of fit) ok(f.over <= 1, `${theme}: ${f.owner} ${f.part}${f.size ? ' ' + f.size : ''} content inside its box${f.over > 1 ? ` (${f.over} px over: ${f.who})` : ''}`);
  const want = { S: [218, 218], M: [452, 218], L: [452, 452] };
  for (const f of fit.filter((x) => x.size)) ok(Math.abs(f.w - want[f.size][0]) <= 1 && Math.abs(f.h - want[f.size][1]) <= 1, `${theme}: ${f.owner} tile ${f.size} is ${f.w} x ${f.h} (the grid's ${want[f.size].join(' x ')})`);

  // Targets: the pitch between neighbouring steps, per grid.
  const pitch = await page.evaluate(() => [...document.querySelectorAll('.grid:not([hidden])')].map((g) => {
    const r = [...g.querySelectorAll('.gr:not(.nums)')].map((row) => [...row.querySelectorAll('.st')].map((s) => s.getBoundingClientRect()));
    let px = 99, py = 99, side = 99;
    for (let y = 0; y < r.length; y++) for (let x = 0; x < r[y].length; x++) {
      const a = r[y][x]; side = Math.min(side, a.width, a.height);
      if (r[y][x + 1]) px = Math.min(px, r[y][x + 1].left + r[y][x + 1].width / 2 - (a.left + a.width / 2));
      if (r[y + 1]) py = Math.min(py, r[y + 1][x].top + r[y + 1][x].height / 2 - (a.top + a.height / 2));
    }
    return { id: g.dataset.grid, px: +px.toFixed(1), py: +py.toFixed(1), side: +side.toFixed(1) };
  }));
  for (const p of pitch) ok(p.px >= 24 && p.py >= 24, `${theme}: grid ${p.id} steps ${p.side} px, ${p.px} px apart across and ${p.py} down (24 or more, WCAG 2.5.8)`);
  const phone = pitch.filter((p) => p.id.includes('-ph'));
  ok(phone.length > 0 && phone.every((p) => p.side >= 34), `${theme}: the phone's steps are 34 px or more (${phone.map((p) => p.side).join(', ')})`);

  // Non-text contrast from the pixels: an on step against an off one, an off step's edge against the glass beside it.
  for (const id of ['nova-maker', 'nova-L']) {
    const g = await page.$(`[data-grid="${id}"]`);
    await g.scrollIntoViewIfNeeded();
    const boxes = await g.evaluate((el) => {
      const R = el.getBoundingClientRect();
      const on = el.querySelector('.st[aria-pressed="true"]:not(.head)').getBoundingClientRect();
      const off = el.querySelector('.st[aria-pressed="false"]:not(.head):not(.beat)').getBoundingClientRect();
      const rel = (q, inset) => ({ x: q.left - R.left + inset, y: q.top - R.top + inset, w: q.width - 2 * inset, h: q.height - 2 * inset });
      // the edge: a 1 px strip just inside the off step's left side; the glass: the gap just left of it.
      // The edge is the strongest of the three 1 px columns at the step's left side (the outline may sit on a
      // fractional pixel, so a single column can read an anti-aliased blend of it and the glass).
      const col = (dx) => ({ x: off.left - R.left + dx, y: off.top - R.top + 5, w: 1, h: off.height - 10 });
      return [rel(on, 4), rel(off, 4), col(0), col(1), col(2), col(-3)];
    });
    const png = (await g.screenshot({ type: 'png' })).toString('base64');
    const [lOn, lOff, e0, e1, e2, lGlass] = await lum(page, png, boxes);
    const lEdge = [e0, e1, e2].sort((x, y) => cr(y, lGlass) - cr(x, lGlass))[0];
    ok(cr(lOn, lOff) >= 3, `${theme}: ${id} an on step against an off step ${cr(lOn, lOff).toFixed(2)}:1 (3:1, WCAG 1.4.11)`);
    ok(cr(lEdge, lGlass) >= 3, `${theme}: ${id} an off step's edge on its glass ${cr(lEdge, lGlass).toFixed(2)}:1 (3:1)`);
  }

  for (const id of ['bar', 'tile', 'maker', 'where']) await (await page.$('#' + id)).screenshot({ path: join(OUT, `${id}-${theme}.png`) });
  await ctx.close();
}

// Interaction (design only): toggling, the keys, the half-bar switch.
{
  const { ctx, page } = await open();
  const sel = '[data-grid="nova-maker"] .st[data-row="snare"][data-step="2"]';
  const before = await page.getAttribute(sel, 'aria-pressed');
  await page.click(sel);
  ok((await page.getAttribute(sel, 'aria-pressed')) !== before, `a click toggles a step (snare, step 3: ${before} -> ${await page.getAttribute(sel, 'aria-pressed')})`);
  await page.focus(sel); await page.keyboard.press('Space');
  ok((await page.getAttribute(sel, 'aria-pressed')) === before, 'Space toggles it back');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
  const at = await page.evaluate(() => [document.activeElement.dataset.row, document.activeElement.dataset.step].join(' '));
  ok(at === 'clap 3', `the arrow keys move along the grid (right then down from snare 3: ${at})`);
  const maker = page.locator('.maker.phone[data-owner="nova"]');
  const vis = () => maker.evaluate((m) => [...m.querySelectorAll('.halves .grid')].map((g) => !g.hidden));
  ok(JSON.stringify(await vis()) === '[true,false]', 'the phone shows steps 1-8 first');
  await maker.locator('.half button[data-half="1"]').click();
  ok(JSON.stringify(await vis()) === '[false,true]', 'Steps 9-16 shows the other half');
  await ctx.close();
}

// A phone: the page has no sideways scroll outside the tile rows (the 1440 px grid scrolls in its own box).
{
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  ok(w[0] <= w[1], `phone: no sideways page scroll (${w[0]} in ${w[1]})`);
  await (await page.$('.maker.phone[data-owner="nova"]')).screenshot({ path: join(OUT, 'maker-phone-light.png') });
  await ctx.close();
}

await browser.close();
const head = `music-sheet-check (render session 110): ${pass} PASS, ${fail} FAIL\n`;
writeFileSync(join(OUT, 'check.txt'), head + lines.join('\n') + '\n');
console.log(head + lines.filter((l) => l.startsWith('FAIL')).join('\n'));
process.exitCode = fail ? 1 : 0;
