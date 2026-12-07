// The design review's evidence (progress/render/design-review.md, Part A;
// render session 99, the owner's 2026-11-29 review-and-fix pass on the Home).
// Loads render/season1/output/home.html in headless Chromium and, for each
// screen (Nova and Wren, the recommended board, light and dark, 1440 px and a
// phone; plus Nova's board at all-S / all-M / all-L in light at 1440 px):
//   - a screenshot, a "squint" still (blurred 7 px) and a greyscale still;
//   - the typography as the browser computed it, over every visible text
//     node: the font families, the weights (and how many characters each
//     carries), the sizes (the share of text under 12 px and under 14 px),
//     uppercase runs (and the longest), pure-black text, centred multi-line
//     text, and line height against font size;
//   - the non-text contrast of the controls (each button's, link-button's and
//     "?"'s edge or fill against the tile glass behind it, from the pixels);
//   - text contrast from the pixels (ci/contrast.mjs) for every tile.
// It reports; it does not fail (the judging is the review's, in
// progress/render/evidence/<folder>/review.md). Writes review-data.txt and the
// stills to the folder given.
//
//   node render/season1/ci/design-review.mjs progress/render/evidence/season1-design-review-s99/before

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contrast, NOTEXT_CSS } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-design-review-s99'));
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
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };

// Every visible text run's computed type, grouped.
const TYPE_JS = () => {
  const runs = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const el = n.parentElement;
    if (el.closest('.mock, .mockstrip, .q, [hidden], script, style, .arena916, .vh, .brand, .aw-logo, .mcard, [aria-hidden="true"]')) continue;
    // .aw-logo: the Afterweb logo at the page foot (render 123) is the brand's own lettering (Audiowide, Space Grotesk 500), exempt like .brand (render 127).
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) continue;
    if (s.color === 'rgba(0, 0, 0, 0)' || s.color.includes(', 0)')) continue;
    const fs = parseFloat(s.fontSize);
    const lh = s.lineHeight === 'normal' ? fs * 1.2 : parseFloat(s.lineHeight);
    const shown = s.textTransform === 'uppercase' ? text.toUpperCase() : text;
    const rg = document.createRange(); rg.selectNodeContents(n); const lines = new Set([...rg.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size;
    runs.push({
      text: text.slice(0, 40), n: text.length, family: s.fontFamily.split(',')[0].replace(/"/g, '').trim(), weight: Number(s.fontWeight), size: fs, lh: lh / fs,
      upper: s.textTransform === 'uppercase' || (/[A-Z]{4,}/.test(shown) && shown === shown.toUpperCase() && /[A-Z]/.test(shown)),
      black: /^rgb\(0, 0, 0\)/.test(s.color), centred: s.textAlign === 'center' && lines > 1, lines,
      tile: el.closest('.tile')?.dataset.tile ?? (el.closest('.topnav') ? 'topbar' : 'page'),
    });
  }
  return runs;
};

// Controls' non-text contrast: the control's own fill (or, for a ghost, its
// edge) against the glass a few px outside it, from the pixels.
const CONTROLS_JS = async () => {
  const items = [...document.querySelectorAll('.tile footer .btn, .tile footer button, .tile .qb, .tile .open, .tile .to, .topnav .nav, .topnav .wallet, .topnav .bell, .topnav .tbb')]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; });
  return items.map((e, i) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const ghost = e.matches('.qb') || (cs.backgroundColor === 'rgba(0, 0, 0, 0)' && cs.backgroundImage === 'none'); return { ghost, glyph: cs.color, disabled: e.disabled === true, pri: e.classList.contains('pri'), i, cls: e.className, tile: e.closest('.tile')?.dataset.tile ?? 'topbar', label: (e.textContent.trim() || e.getAttribute('aria-label') || '').slice(0, 24), x: r.left, y: r.top, w: r.width, h: r.height, link: !e.matches('button, .btn') && e.matches('.to') }; });
};

async function controlContrast(page) {
  const items = await page.evaluate(CONTROLS_JS);
  const png = (await page.screenshot({ type: 'png', fullPage: true })).toString('base64');
  return page.evaluate(async ({ png, items }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (x, y, w, h) => { const d = g.getImageData(Math.max(0, Math.floor(x)), Math.max(0, Math.floor(y)), Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h))).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { s += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); n++; } return s / n; };
    const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const sy = window.scrollY;
    return items.map((t) => {
      if (t.link) return { ...t, cr: null };
      const y = t.y + sy;
      // Inside: a band 3 px in from the edge (the fill, not the label);
      // outside: a ring 3-6 px out (the glass behind).
      const outside = (lum(t.x + 4, y - 6, t.w - 8, 3) + lum(t.x + 4, y + t.h + 3, t.w - 8, 3)) / 2;
      if (t.disabled) return { ...t, cr: null };
      // A ghost (an icon or a "?" with no fill): its glyph colour is what
      // shows the control. Otherwise the best of the edge's first rows (an
      // outline) or the fill a few px in.
      if (t.ghost) { const m = t.glyph.match(/[\d.]+/g).map(Number); return { ...t, kind: 'glyph', cr: cr(0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]), outside) }; }
      const y0 = Math.round(y), y1 = Math.round(y + t.h) - 1;
      const rows = [0, 1, 2, 4].map((k) => (lum(t.x + 6, y0 + k, t.w - 12, 1) + lum(t.x + 6, y1 - k, t.w - 12, 1)) / 2);
      // Render session 100: a round control's top and bottom rows lie mostly
      // outside its curve (the top bar's 36 px pills read 1.7:1 with the same
      // outline the tiles' buttons read 3.7:1 with), so its left and right
      // edges at mid-height are read too, against the glass beside it; the
      // best of the two is the edge.
      const x0 = Math.round(t.x), x1 = Math.round(t.x + t.w) - 1, my = y + t.h / 4, mh = t.h / 2;
      const side = (lum(x0 - 6, my, 3, mh) + lum(x1 + 4, my, 3, mh)) / 2;
      const cols = [0, 1, 2].map((k) => (lum(x0 + k, my, 1, mh) + lum(x1 - k, my, 1, mh)) / 2);
      // Render session 102: averaging a 1 px column over half the height at
      // a fractional x blends the outline with the glass (the top bar's pills
      // read 1.9-2.5:1 that way and 3.9-4.4:1 along a scanline, at 1x, 2x and
      // 3x alike: ci/edge-dpr-check.mjs). So the outline is also read the way
      // the eye meets it: along the middle scanline, the band's most
      // contrasting pixel on each side against the median glass 4-10 px out,
      // the weaker side counting.
      const one = (x, yy) => lum(x, yy, 1, 1);
      const scan = (xe, dir) => { const yy = y + t.h / 2; const gl = []; for (let k = 4; k <= 10; k++) gl.push(one(xe - dir * k, yy)); gl.sort((a, b) => a - b); const g0 = gl[gl.length >> 1]; let b = 1; for (let k = -1; k <= 3; k++) b = Math.max(b, cr(one(xe + dir * k, yy), g0)); return b; };
      const scanEdge = Math.min(scan(x0, 1), scan(x1, -1));
      return { ...t, kind: t.pri ? 'fill' : 'edge', cr: Math.max(scanEdge, ...rows.map((v) => cr(v, outside)), ...cols.map((v) => cr(v, side))) };
    });
  }, { png, items });
}

async function open(viewport, query) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(PAGE + query);
  await page.waitForSelector('main .top');
  await page.addStyleTag({ content: NOTEXT_CSS + ' .mockstrip { display: none !important; }' });
  await page.waitForTimeout(150);
  return { page, ctx };
}

const pct = (a, b) => `${b ? Math.round((100 * a) / b) : 0}%`;
function typeReport(runs, label) {
  const chars = runs.reduce((s, r) => s + r.n, 0);
  const by = (k) => { const m = new Map(); for (const r of runs) m.set(r[k], (m.get(r[k]) ?? 0) + r.n); return [...m].sort((a, b) => b[1] - a[1]); };
  say(`  families: ${by('family').map(([f, n]) => `${f} ${pct(n, chars)}`).join(', ')}`);
  say(`  weights: ${by('weight').map(([w, n]) => `${w} ${pct(n, chars)}`).join(', ')} (${by('weight').length} in use)`);
  const small = runs.filter((r) => r.size < 12).reduce((s, r) => s + r.n, 0), mid = runs.filter((r) => r.size < 14).reduce((s, r) => s + r.n, 0);
  const sizes = by('size').slice(0, 8).map(([f, n]) => `${f}px ${pct(n, chars)}`).join(', ');
  say(`  sizes (most text first): ${sizes}; under 12 px ${pct(small, chars)}, under 14 px ${pct(mid, chars)}`);
  const up = runs.filter((r) => r.upper);
  const longest = up.sort((a, b) => b.n - a.n)[0];
  say(`  uppercase runs: ${up.length}${longest ? `, longest ${longest.n} chars ("${longest.text}", ${longest.tile})` : ''}`);
  say(`  pure black text: ${runs.filter((r) => r.black).length}; centred text over 1 line: ${runs.filter((r) => r.centred).map((r) => `"${r.text}" (${r.tile})`).join(', ') || 'none'}`);
  const multi = runs.filter((r) => r.lines > 1 && r.size < 20);
  const lhs = multi.map((r) => r.lh);
  say(`  multi-line body text: ${multi.length} runs, line height ${lhs.length ? `${Math.min(...lhs).toFixed(2)}-${Math.max(...lhs).toFixed(2)}, median ${lhs.sort((a, b) => a - b)[Math.floor(lhs.length / 2)].toFixed(2)}` : 'n/a'}`);
  return { weights: by('weight').length, families: by('family').map(([f]) => f), small: small / chars, mid: mid / chars, longestUpper: longest?.n ?? 0, black: runs.filter((r) => r.black).length };
}

async function stills(page, name) {
  await page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 78, fullPage: true });
  await page.evaluate(() => { document.documentElement.style.filter = 'blur(7px)'; });
  await page.waitForTimeout(60);
  await page.screenshot({ path: join(OUT, `${name}-squint.jpg`), type: 'jpeg', quality: 70, fullPage: true });
  await page.evaluate(() => { document.documentElement.style.filter = 'grayscale(1)'; });
  await page.waitForTimeout(60);
  await page.screenshot({ path: join(OUT, `${name}-grey.jpg`), type: 'jpeg', quality: 72, fullPage: true });
  await page.evaluate(() => { document.documentElement.style.filter = ''; });
}

const summary = [];
try {
  const screens = [];
  for (const owner of ['nova', 'wren']) for (const theme of ['light', 'dark']) {
    screens.push({ owner, theme, vw: 1440, vh: 900, board: '' });
    screens.push({ owner, theme, vw: 390, vh: 844, board: '' });
  }
  for (const board of ['S', 'M', 'L']) screens.push({ owner: 'nova', theme: 'light', vw: 1440, vh: 900, board });
  for (const sc of screens) {
    const name = `${sc.owner}-${sc.vw < 600 ? 'phone' : sc.vw}-${sc.theme}${sc.board ? `-all-${sc.board}` : ''}`;
    say(`\n=== ${name} ===`);
    const { page, ctx } = await open({ width: sc.vw, height: sc.vh }, `?owner=${sc.owner}&theme=${sc.theme}${sc.board ? `&board=${sc.board}` : ''}`);
    await stills(page, name);
    const runs = await page.evaluate(TYPE_JS);
    const t = typeReport(runs, name);
    // Controls and text contrast on a tall page: no scrolling and no resize
    // between reading the boxes and taking the pixels.
    const tall = await open({ width: sc.vw, height: 3200 }, `?owner=${sc.owner}&theme=${sc.theme}${sc.board ? `&board=${sc.board}` : ''}`);
    const ctl = await controlContrast(tall.page);
    const weak = ctl.filter((c) => c.cr !== null && c.cr < 3).sort((a, b) => a.cr - b.cr);
    const edges = ctl.filter((c) => c.kind === 'edge').map((c) => c.cr).sort((a, b) => a - b);
    say(`  controls' edge against the glass: ${ctl.filter((c) => c.cr !== null).length} measured (secondary edges ${edges.length ? `${edges[0].toFixed(2)}-${edges.at(-1).toFixed(2)}, median ${edges[edges.length >> 1].toFixed(2)}` : 'none'}), ${weak.length} under 3:1${weak.length ? ': ' + weak.slice(0, 12).map((c) => `${c.tile} "${c.label}" (${c.kind}) ${c.cr.toFixed(2)}`).join('; ') : ''}`);
    const cx = await contrast(tall.page, '#grid > .tile');
    await tall.ctx.close();
    const prim = await page.evaluate(() => [...document.querySelectorAll('#grid .tile :is(footer, .foot) .btn.pri')].filter((b) => !b.hidden).map((b) => `${b.closest('.tile').dataset.tile} "${b.textContent.trim()}"`));
    say(`  filled primary buttons on the board: ${prim.length} (${prim.join(', ') || 'none'})`);
    const lowT = cx.perTile.filter((p) => p.worst < 4.5);
    say(`  text contrast (pixels): lowest ${cx.worst.toFixed(2)} (${cx.who}); tiles under 4.5:1: ${lowT.map((p) => `${p.tile} ${p.size} ${p.worst.toFixed(2)} ${p.who}`).join('; ') || 'none'}`);
    summary.push({ name, ...t, weakControls: weak.length, lowestText: cx.worst, primaries: prim.length });
    await ctx.close();
  }
  say('\n=== summary ===');
  for (const s of summary) say(`${s.name.padEnd(28)} weights ${s.weights}  families ${s.families.join('/')}  <12px ${pct(s.small, 1)}  <14px ${pct(s.mid, 1)}  longest caps ${s.longestUpper}  black ${s.black}  controls<3:1 ${s.weakControls}  text min ${s.lowestText.toFixed(2)}  primaries ${s.primaries}`);
} finally {
  await browser.close();
  writeFileSync(join(OUT, 'review-data.txt'), out.join('\n') + '\n');
}
