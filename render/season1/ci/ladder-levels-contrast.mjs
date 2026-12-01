// The ladder as levels (render session 109, owner 2026-11-30: "run the design review (contrast of the dimmed tiers,
// nothing by colour alone)"). Loads render/season1/output/ladder-states.html in headless Chromium and, for every
// Ladder M and L in every state on each of the grid's three units, in light and in dark, measures the outline of each
// dimmed tier (a tier still to climb: dimmed glass with a faint outline) against the glass behind the ladder, read
// from the pixels in the rung gap beside it. Non-text contrast (WCAG 1.4.11) asks 3:1. Fails under it.
//
//   node render/season1/ci/ladder-levels-contrast.mjs [outDir]

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-ladder-tile-s109'));
mkdirSync(OUT, { recursive: true });
const lines = [];
let pass = 0, fail = 0;
const check = (ok, msg) => { (ok ? pass++ : fail++); lines.push(`${ok ? 'PASS' : 'FAIL'} ${msg}`); };

// Playwright, found as tile-states-check.mjs finds it.

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}

const chromium = await loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(join(season1, 'output', 'ladder-states.html')).href);
for (const theme of ['light', 'dark']) {
  await page.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
  await page.waitForTimeout(200);
  const svgs = await page.$$('.tile[data-tile="ladder"]:is([data-size="M"], [data-size="L"]) svg.ladr');
  let worst = 99, who = '', n = 0;
  for (const svg of svgs) {
    const meta = await svg.evaluate((s) => {
      const sec = s.closest('section'); const tile = s.closest('.tile');
      const r = s.getBoundingClientRect();
      const bands = [...s.querySelectorAll('rect.band.dim')].map((b) => {
        const q = b.getBoundingClientRect(); const v = s.classList.contains('v');
        // The glass beside the band: 3 px left of a vertical rail (between it and the level's emblem), 4 px above a
        // horizontal one, at three points along the band (the median is taken, so a stray label or lead is ignored).
        return { tier: b.nextElementSibling?.dataset.tier ?? '?', stroke: getComputedStyle(b).stroke, pts: [0.25, 0.5, 0.75].map((f) => (v ? { x: q.left - 3 - r.left, y: q.top + f * q.height - r.top } : { x: q.left + f * q.width - r.left, y: q.top - 4 - r.top })) };
      });
      return { state: sec.dataset.case, unit: sec.dataset.unit, size: tile.dataset.size, bands };
    });
    if (!meta.bands.length) continue;
    const png = (await svg.screenshot({ type: 'png' })).toString('base64');
    const res = await page.evaluate(async ({ png, bands }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (r, gg, bb) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(bb);
      return bands.map((b) => {
        const ls = b.pts.map((p) => { const d = g.getImageData(Math.max(0, Math.round(p.x * 2)), Math.max(0, Math.round(p.y * 2)), 1, 1).data; return L(d[0], d[1], d[2]); }).sort((a, z) => a - z);
        const m = b.stroke.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => (b.stroke.startsWith('color(') ? v * 255 : v));
        const fg = L(m[0], m[1], m[2]), bg = ls[1];
        return { tier: b.tier, cr: (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05) };
      });
    }, { png, bands: meta.bands });
    for (const x of res) { n++; if (x.cr < worst) { worst = x.cr; who = `${meta.state} ${meta.size} ${meta.unit}px ${x.tier}`; } }
  }
  check(worst >= 3, `${theme}: every dimmed tier's outline is 3:1 or more against the glass, from the pixels (${n} outlines; lowest ${worst.toFixed(2)}:1, ${who})`);
}
await browser.close();
const txt = `Ladder levels: the dimmed tiers' outline contrast (render session 109) — ${pass} PASS, ${fail} FAIL\n\n${lines.join('\n')}\n`;
writeFileSync(join(OUT, 'levels-contrast.txt'), txt);
console.log(txt);
process.exit(fail ? 1 : 0);
