// Render session 102 (the hardening pass): the top bar's pills (balance,
// Alerts, Music) measured 1.9-2.5:1 at 1x in the design review while the
// tiles' secondary buttons, with the same 1.5 px outline (`--edge`), measured
// 3.6-3.9:1. The suspicion (render 100's debt) was the 1x sampling of a thin
// edge on a round pill at a fractional x. This settles it from the pixels at
// device scale 1, 2 and 3: for each control, one horizontal scanline through
// its middle, the darkest (light theme) or the most contrasting pixel in the
// outline band on the left and the right side, against the median of the
// glass 4-10 CSS px outside. At 2x and 3x a 1.5 px outline covers at least one
// whole device pixel, so the band's extreme is the edge's own colour, not a
// blend with the glass.
//
//   node render/season1/ci/edge-dpr-check.mjs progress/render/evidence/season1-hardening-s102

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-hardening-s102'));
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
let fails = 0;

const SEL = '.topnav .wallet, .topnav .tbb, #grid .tile footer .btn:not(.pri):not([hidden]):not(:disabled)';

async function measure(theme, vw, dpr) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: 2400 }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  await page.goto(`${PAGE}?owner=nova&theme=${theme}`);
  await page.waitForSelector('main .top');
  await page.addStyleTag({ content: '.mockstrip { display: none !important; } *, *::before, *::after { transition: none !important; animation: none !important; }' });
  await page.waitForTimeout(200);
  const items = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; }).map((e) => { const r = e.getBoundingClientRect(); return { where: e.closest('.tile')?.dataset.tile ?? 'top bar', label: (e.getAttribute('aria-label') || e.textContent.trim()).replace(/\s+/g, ' ').slice(0, 26), x: r.left, y: r.top, w: r.width, h: r.height }; }), SEL);
  const png = (await page.screenshot({ type: 'png' })).toString('base64');
  const res = await page.evaluate(async ({ png, items, dpr, dark }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (x, y) => { const d = g.getImageData(Math.round(x), Math.round(y), 1, 1).data; return 0.2126 * lin(d[0]) + 0.7152 * lin(d[1]) + 0.0722 * lin(d[2]); };
    const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return items.map((t) => {
      const y = (t.y + t.h / 2) * dpr;
      const side = (x0, dir) => {
        // the glass: 4-10 CSS px outside the box
        const glass = []; for (let k = 4; k <= 10; k += 0.5) glass.push(L((x0 - dir * k) * dpr, y));
        glass.sort((a, b) => a - b); const gl = glass[glass.length >> 1];
        // the outline band: from 0.5 CSS px outside to 2.5 CSS px inside
        let best = 1;
        for (let k = -0.5 * dpr; k <= 2.5 * dpr; k++) { const v = cr(L(x0 * dpr + dir * k, y), gl); if (v > best) best = v; }
        return best;
      };
      return { ...t, left: side(t.x, 1), right: side(t.x + t.w - 1 / dpr, -1) };
    });
  }, { png, items, dpr, dark: theme === 'dark' });
  await ctx.close();
  return res;
}

const table = {};
try {
  for (const theme of ['light', 'dark']) for (const vw of [1440, 390]) {
    for (const dpr of [1, 2, 3]) {
      const res = await measure(theme, vw, dpr);
      for (const r of res) {
        const key = `${theme} ${vw < 600 ? 'phone' : vw} | ${r.where} "${r.label}"`;
        (table[key] ??= {})[dpr] = Math.min(r.left, r.right);
      }
    }
  }
  say('Edge contrast of the top bar pills and the tiles\' secondary buttons, by device scale (the weaker side of each control).');
  say('Pass: 3:1 or more at 2x and at 3x (WCAG 1.4.11; a 1x screen blends a 1.5 px outline with the glass).');
  say('');
  say('screen | control'.padEnd(64) + '  1x     2x     3x');
  const groups = { top: [], tile: [] };
  for (const [k, v] of Object.entries(table)) {
    const ok = v[2] >= 3 && v[3] >= 3;
    if (!ok) fails++;
    say(`${ok ? 'PASS' : 'FAIL'} ${k.padEnd(59)}  ${(v[1] ?? 0).toFixed(2)}   ${(v[2] ?? 0).toFixed(2)}   ${(v[3] ?? 0).toFixed(2)}`);
    (k.includes('| top bar') ? groups.top : groups.tile).push(v);
  }
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1].toFixed(2) : 'n/a'; };
  say('');
  for (const [name, vs] of Object.entries(groups)) say(`${name === 'top' ? 'top bar pills' : 'tile buttons'}: median 1x ${med(vs.map((v) => v[1]))}, 2x ${med(vs.map((v) => v[2]))}, 3x ${med(vs.map((v) => v[3]))} (${vs.length} measured)`);
  say(`\n${fails ? `${fails} FAIL` : 'all PASS'}`);
} finally {
  await browser.close();
  writeFileSync(join(OUT, 'edge-dpr.txt'), out.join('\n') + '\n');
}
process.exitCode = fails ? 1 : 0;
