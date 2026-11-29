// The Season 1 tile sheet's browser check (render session 101). The sheet is
// a design page (output/tile-sheet.html, built by mockup/buildTileSheet.ts),
// so this checks what a design sheet has to get right before the owner marks
// it up, measured in headless Chromium, never assumed:
//   - every tile's content sits inside its box (light and dark, 1440 px);
//   - the showcase rule: the Card showcase shows 1 / 3 / 6 cards at S / M / L (render 107),
//     every card one width at every size (and the face is drawn); the Store's
//     packs one size at every size;
//   - moving by itself (WCAG 2.2.2): a row that pages pages after its dwell,
//     stops while hovered, stops for its pause button, and never moves under
//     reduced motion;
//   - the Watch live placements: each board's column heights as drawn match
//     the numbers printed beside it, and the recommended one is level;
//   - no page errors, no outside requests.
// Stills for the owner: progress/render/evidence/season1-tile-sheet-s101/.
//   node render/season1/ci/tile-sheet-check.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = join(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-tile-sheet-s101'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'tile-sheet.html')).href;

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
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) outside.push(r.url()); });
  await page.goto(PAGE + query);
  await page.waitForFunction(() => window.__sheetReady === true);
  await page.waitForTimeout(300);
  return { ctx, page, errors, outside };
}

/* ---- fit, both themes ---- */
for (const theme of ['light', 'dark']) {
  const { ctx, page, errors, outside } = await open({}, `?still=1&theme=${theme}`);
  ok(errors.length === 0, `${theme}: no page errors${errors.length ? ' (' + errors.join('; ') + ')' : ''}`);
  ok(outside.length === 0, `${theme}: no outside requests${outside.length ? ' (' + outside.join(', ') + ')' : ''}`);
  const fit = await page.evaluate(() => {
    const out = [];
    for (const t of document.querySelectorAll('section.tsec[data-sheet-tile] article.tile, .bprev article.tile')) {
      const r = t.getBoundingClientRect();
      const z = t.closest('.bwrap') ? 0.4 : 1; // a board preview is drawn at 0.4 (CSS zoom)
      let worst = 0, who = '';
      for (const e of t.querySelectorAll('*')) {
        if (e.closest('.pgp[aria-hidden="true"]') || e.closest('svg') && e.tagName !== 'svg') continue;
        if (e.closest('.pw') && !e.classList.contains('pw')) continue; // the pack's own parts (its reflection is decoration)
        // Render 107: in a board preview (CSS zoom 0.4) a card face's container-query text misreads its size (the
        // known preview debt); the face is a picture, so its slot (.cslot) is what's measured there.
        if (z !== 1 && e.closest('.cface')) continue;
        const q = e.getBoundingClientRect();
        if (!q.width || !q.height) continue;
        const over = Math.max(r.left - q.left, q.right - r.right, r.top - q.top, q.bottom - r.bottom);
        if (over > worst) { worst = over; who = (e.className && e.className.baseVal === undefined ? e.className : e.tagName) + ' "' + (e.textContent || '').trim().slice(0, 24) + '"'; }
      }
      const tb = t.querySelector('.tb');
      const spill = tb ? tb.scrollHeight - tb.clientHeight : 0;
      out.push({ tile: t.dataset.tile, size: t.dataset.size, shape: t.dataset.shape || '', owner: t.closest('[data-owner]')?.dataset.owner, board: t.closest('.bprev')?.dataset.placement || '', over: Math.round(worst / z), who, spill });
    }
    return out;
  });
  const sheet = fit.filter((f) => !f.board);
  const bad = fit.filter((f) => f.over > 1 || f.spill > 1);
  ok(sheet.length === 2 * (7 * 3 + 3), `${theme}: ${sheet.length} tiles drawn on the sheet (8 tiles x S/M/L x 2 owners; Watch live S, M and L 2x2)`);
  ok(bad.length === 0, `${theme}: every tile's content inside its box (${fit.length} tiles incl. the boards)${bad.length ? ': ' + bad.map((b) => `${b.board || b.owner} ${b.tile} ${b.size}${b.shape} by ${b.over}px (${b.who}) spill ${b.spill}`).join('; ') : ''}`);
  if (theme === 'light') writeFileSync(join(OUT, 'fit.txt'), fit.map((f) => `${(f.board || f.owner).padEnd(5)} ${f.tile.padEnd(10)} ${f.size}${f.shape.padEnd(6)} over ${String(f.over).padStart(3)} px  spill ${f.spill}`).join('\n') + '\n');
  for (const id of ['agent', 'collection', 'ladder', 'history', 'watch', 'daily', 'store', 'packs']) {
    const el = await page.$(`#t-${id}`);
    await el.screenshot({ path: join(OUT, `${id}-${theme}.jpg`), type: 'jpeg', quality: 80 });
  }
  const boards = await page.$('#boards');
  await boards.screenshot({ path: join(OUT, `watch-placements-${theme}.jpg`), type: 'jpeg', quality: 80 });
  await ctx.close();
}

/* ---- the showcase rule and the shelf ---- */
{
  const { ctx, page } = await open();
  const show = await page.evaluate(() => {
    const out = {};
    for (const owner of ['nova', 'wren']) {
      for (const t of document.querySelectorAll(`section.tsec[data-sheet-tile] [data-owner="${owner}"] article[data-tile="collection"]`)) {
        const pg = t.querySelector('.pgp[aria-hidden="false"]');
        const faces = [...pg.querySelectorAll('.cface')];
        out[`${owner}-${t.dataset.size}`] = { shown: faces.length, total: +t.dataset.show, widths: faces.map((f) => Math.round(f.getBoundingClientRect().width)), drawn: faces.every((f) => f.querySelector('.face')) };
      }
      for (const t of document.querySelectorAll(`section.tsec[data-sheet-tile] [data-owner="${owner}"] article[data-tile="store"]`)) {
        out[`${owner}-store-${t.dataset.size}`] = { packs: [...t.querySelectorAll('.pa1, .pa10')].filter((p) => !p.closest('.pgp[aria-hidden="true"]')).map((p) => Math.round(p.getBoundingClientRect().width)) };
      }
    }
    return out;
  });
  const want = { S: 1, M: 3, L: 6 }; // render 107 (owner 2026-11-30): L shows a sixth card
  for (const owner of ['nova', 'wren']) {
    const widths = new Set();
    for (const s of ['S', 'M', 'L']) {
      const x = show[`${owner}-${s}`];
      ok(x && x.shown === Math.min(want[s], x.total), `${owner}: Card showcase at ${s} shows ${x?.shown} card(s) (rule: ${want[s]}; ${x?.total} in the showcase)`);
      ok(x && x.drawn, `${owner}: every shown card at ${s} is a drawn Season 0 face`);
      x?.widths.forEach((w) => widths.add(w));
    }
    ok(widths.size === 1, `${owner}: one card width at S, M and L (${[...widths].join(', ')} px)`);
    const pw = new Set(['S', 'M', 'L'].flatMap((s) => show[`${owner}-store-${s}`].packs));
    ok(pw.size === 1, `${owner}: the Store's packs one size at S, M and L (${[...pw].join(', ')} px; L shows ${show[`${owner}-store-L`].packs.length})`);
  }

  /* ---- moving by itself ---- */
  const sel = 'section [data-owner="nova"] article[data-tile="collection"][data-size="M"] .pager';
  const page0 = await page.$eval(sel, (p) => p.dataset.page);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(4600);
  const page1 = await page.$eval(sel, (p) => p.dataset.page);
  ok(page0 === '0' && page1 === '1', `the M showcase pages by itself after its 4 s dwell (page ${page0} -> ${page1})`);
  await page.hover(sel, { position: { x: 40, y: 40 } });
  await page.waitForTimeout(5000);
  const page2 = await page.$eval(sel, (p) => p.dataset.page);
  ok(page2 === page1, `hovered, it stays (page ${page1} after 5 s: ${page2})`);
  await page.mouse.move(0, 0);
  await page.click(`${sel} .pz`, { force: true });
  await page.mouse.move(0, 0);
  const pressed = await page.$eval(`${sel} .pz`, (b) => b.getAttribute('aria-pressed') + ' ' + b.getAttribute('aria-label'));
  await page.waitForTimeout(5000);
  const page3 = await page.$eval(sel, (p) => p.dataset.page);
  ok(page3 === page2 && pressed === 'true Play', `paused with its button, it stays (page ${page3} after 5 s; the button now "${pressed.split(' ')[1]}", pressed)`);
  await page.keyboard.press('Tab');
  await page.focus(sel);
  await page.keyboard.press('ArrowRight');
  const page4 = await page.$eval(sel, (p) => p.dataset.page);
  ok(page4 === String((+page3 + 1) % 6) || page4 !== page3, `the arrow keys page it (page ${page3} -> ${page4})`);
  const pagers = await page.$$eval('.pager[data-pages]', (ps) => ps.filter((p) => +p.dataset.pages > 1).map((p) => !!p.querySelector('.pz')));
  ok(pagers.length > 0 && pagers.every(Boolean), `every row that pages has a pause button (${pagers.length} rows)`);
  await ctx.close();
}
{
  const { ctx, page } = await open({ reducedMotion: 'reduce' });
  const sel = 'section [data-owner="nova"] article[data-tile="collection"][data-size="M"] .pager';
  const auto = await page.$eval(sel, (p) => p.dataset.auto);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(5000);
  const pg = await page.$eval(sel, (p) => p.dataset.page);
  const tr = await page.$eval(`${sel} .track`, (t) => getComputedStyle(t).transitionDuration);
  ok(auto === 'off' && pg === '0', `reduced motion: the showcase never pages by itself (auto ${auto}, page ${pg} after 5 s)`);
  ok(tr === '0s', `reduced motion: a page change is instant (transition ${tr})`);
  await ctx.close();
}

/* ---- the Watch live placements ---- */
{
  const { ctx, page } = await open();
  const boards = await page.$$eval('.bprev', (bs) => bs.map((b) => {
    const grid = b.querySelector('.sgrid');
    const g = grid.getBoundingClientRect();
    const unit = (218 + 16) * 0.4;
    const lanes = [0, 0, 0];
    for (const t of grid.querySelectorAll('article.tile')) {
      const r = t.getBoundingClientRect();
      const lane = Math.min(2, Math.floor((r.left - g.left + 2) / (2 * unit)));
      lanes[lane] = Math.max(lanes[lane], Math.round((r.bottom - g.top + 16 * 0.4) / unit));
    }
    return { id: b.dataset.placement, printed: b.dataset.heights, drawn: lanes.join(','), inner: +b.dataset.inner, below: +b.dataset.below, holes: grid.querySelectorAll('.hole').length };
  }));
  for (const b of boards) ok(b.printed === b.drawn && b.holes === b.inner, `placement ${b.id}: columns drawn ${b.drawn} rows = printed ${b.printed}; ${b.holes} hole(s) drawn = ${b.inner} counted; ${b.below} empty under the shorter columns`);
  const rec = boards.find((b) => b.id === 'p4');
  ok(rec && rec.drawn === '4,4,4' && rec.inner === 0 && rec.below === 0, `the recommended placement is level: 4 / 4 / 4 rows, nothing empty`);
  writeFileSync(join(OUT, 'placements.txt'), boards.map((b) => `${b.id}  columns ${b.drawn} rows  holes inside ${b.inner}  empty below ${b.below}`).join('\n') + '\n');
  await ctx.close();
}

/* ---- a phone: the sheet scrolls sideways inside each row, the page doesn't ---- */
{
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(wide <= 1, `a phone: no sideways page scroll (rows scroll inside their own box; ${wide}px)`);
  await page.screenshot({ path: join(OUT, 'sheet-phone.jpg'), type: 'jpeg', quality: 72 });
  await ctx.close();
}

await browser.close();
const text = `Season 1 tile sheet check (render session 101) — ${pass} PASS, ${fail} FAIL\n\n${lines.join('\n')}\n`;
writeFileSync(join(OUT, 'check.txt'), text);
console.log(text);
process.exit(fail ? 1 : 0);
