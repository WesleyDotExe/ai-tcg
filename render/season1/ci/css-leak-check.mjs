// The CSS leak check (render session 117, the hardening pass). Every Season 1 page and tile shares one stylesheet
// (`GRID_CSS` in src/homePage.ts), so a bare class one page styles can land on another page's element of the same
// name. It happened twice: render 115's `.wt` (Watch live S's dark turn pill) on the Watch page's root, and Watch's
// `.wl` live card (a rounded, outlined box with padding) on the Results table's W–L cells, which then looked like
// buttons and widened the table until the agents' names broke mid-word.
//
// Loads render/season1/output/home.html in headless Chromium for Nova and Wren at 1440 px and a phone (390 px), on
// Home and on each page (Agent, Results, Cards & Store, Watch), and for every element on screen lists the rules that
// match it (hover, focus and active states counted as if on, every @media / @container branch counted whatever the
// width, so a leak at another width or on hover is found too). A rule from one page's own CSS block matching an
// element on another page, or on Home, is a FAIL. Rules from the tiles' shared blocks are expected on pages (the
// pages reuse the tiles' drawings) and are only counted.
//
//   node render/season1/ci/css-leak-check.mjs [evidence-folder]

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { tsImport } from 'tsx/esm/api';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = process.argv[2] ? resolve(process.argv[2]) : null;
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;
const src = (f) => pathToFileURL(join(season1, 'src', f)).href;

const [agent, results, cards, watch] = await Promise.all(['agentPage.ts', 'resultsPage.ts', 'cardsPage.ts', 'watchPage.ts'].map((f) => tsImport(src(f), import.meta.url)));
/** Each page's own block, by the route that shows it. */
const PAGE_CSS = { agent: agent.AGENT_PAGE_CSS, results: results.RESULTS_PAGE_CSS, cards: cards.CARDS_PAGE_CSS, watch: watch.WATCH_PAGE_CSS };
const ROUTES = ['home', 'agent', 'results', 'cards', 'watch'];

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright/index.js', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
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
const ok = (c, m) => { if (c) pass++; else fail++; say(`${c ? 'PASS' : 'FAIL'}  ${m}`); };

/** In the page: which page block's rules match which elements of the route on screen. */
function leaks({ blocks, route }) {
  // The browser's own spelling of every selector in each page block (a constructed sheet parses them as the
  // document's sheet does), so a selector is found by its text.
  const own = new Map(); // selector text -> the page blocks that write it
  const walk = (rules, fn) => { for (const r of rules) { if (r.selectorText !== undefined) fn(r); if (r.cssRules) walk(r.cssRules, fn); } };
  for (const [name, css] of Object.entries(blocks)) {
    const sh = new CSSStyleSheet(); sh.replaceSync(css);
    walk(sh.cssRules, (r) => { for (const s of splitSel(r.selectorText)) { const k = own.get(s) ?? new Set(); k.add(name); own.set(s, k); } });
  }
  function splitSel(t) { // split on top-level commas only (not those inside :is(), :not(), :has())
    const out = []; let depth = 0, cur = '';
    for (const ch of t) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; }
    if (cur.trim()) out.push(cur.trim()); return out;
  }
  // Hover, focus and active counted as on; pseudo-elements matched on their element.
  const asIf = (s) => s.replace(/::?(before|after|placeholder|marker|selection|-webkit-[\w-]+|backdrop|first-line|first-letter)\b/g, '')
    .replace(/:(hover|focus-visible|focus-within|focus|active)\b/g, '').replace(/:not\(\s*\)/g, '');
  const main = document.getElementById('main');
  const els = [...main.querySelectorAll('*')].filter((e) => e.getClientRects().length);
  const found = new Map(); // "block :: selector" -> { n, eg }
  walk(document.styleSheets[0].cssRules, (r) => {
    for (const s of splitSel(r.selectorText)) {
      const by = own.get(s); if (!by || by.has(route)) continue; // not a page block's, or this page's own
      let q; try { q = asIf(s); if (!q.trim()) continue; document.querySelector(q); } catch { continue; }
      const hit = els.filter((e) => { try { return e.matches(q); } catch { return false; } });
      if (!hit.length) continue;
      const key = `${[...by].join('+')} :: ${s}`;
      const eg = hit[0]; const was = found.get(key);
      found.set(key, { n: (was?.n ?? 0) + hit.length, eg: was?.eg ?? `<${eg.tagName.toLowerCase()} class="${eg.getAttribute('class') ?? ''}">${(eg.textContent ?? '').trim().slice(0, 40)}` });
    }
  });
  return { els: els.length, leaks: [...found].map(([k, v]) => ({ rule: k, ...v })) };
}

for (const owner of ['nova', 'wren']) {
  for (const [dev, w, h] of [['desktop', 1440, 900], ['phone', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
    for (const route of ROUTES) {
      await page.goto(`${PAGE}?owner=${owner}&theme=light#/${route}`);
      await page.waitForTimeout(250);
      const r = await page.evaluate(leaks, { blocks: PAGE_CSS, route });
      const tag = `${owner} ${dev} ${route}`;
      ok(r.els > 20 && r.leaks.length === 0, `${tag}: no other page's CSS lands on its ${r.els} elements` +
        (r.leaks.length ? `; leaks:\n${r.leaks.map((l) => `        ${l.rule}  (${l.n} elements, e.g. ${l.eg})`).join('\n')}` : ''));
    }
    ok(!errs.length, `${owner} ${dev}: no script error${errs.length ? `: ${errs.join('; ')}` : ''}`);
    await page.close();
  }
}
await browser.close();
say(`\n${pass} PASS, ${fail} FAIL`);
if (OUT) { mkdirSync(OUT, { recursive: true }); writeFileSync(join(OUT, 'css-leak.txt'), lines.join('\n') + '\n'); }
process.exit(fail ? 1 : 0);
