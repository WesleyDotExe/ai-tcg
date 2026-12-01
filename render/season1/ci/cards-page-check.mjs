// The Cards & Store page's browser check (render session 114; the owner's 2026-12-01 order, point 7: "114 the Cards &
// Store page"). Loads render/season1/output/home.html#/cards in headless Chromium for Nova (weeks in: 11 packs waiting,
// 49 of 124 cards, 449 credits) and Wren (just signed up: 3 starter packs, 20 cards, 0 credits), light and dark, at
// 1440 px and a phone (390 px), and checks:
//   - the page draws with no script error and no sideways scroll, and spans the Home's width (1280, 1440, 1920 px);
//   - every number agrees with the owner API's answer it is drawn from: the packs waiting, the set's count above the
//     binder (owner 2026-12-01 point 6), one place per card of the set with the held ones as faces (every face drawn by
//     the site's face bundle), the last openings card by card, the balance, 1 and 10 of each offer, each cosmetic with
//     Buy only when the credits cover it;
//   - the flows: each tile's arrow lands on its section (Packs, Store, Card showcase -> the binder); a Buy on the Store
//     tile opens its confirm; the binder's tabs and filters (Owned, Missing, a faction, Secrets, Promos); pinning up to
//     six, the seventh refused in words, the order numbered, the Home's showcase led by the pins, Unpin all; a
//     cosmetic's Buy confirms and says what the site would send; Open 10 says what it would send;
//   - the pick page's Probability line (owner 2026-12-01 point 5) opens its table on hover, focus and tap, closes on
//     Escape and a tap elsewhere, fits a phone's screen, and names no guarantee;
//   - at most one filled button; every control 24 px or more (WCAG 2.5.8); a visible focus ring on every stop;
//   - text contrast from the pixels (each section shot with its text made transparent): 4.5:1, 3:1 for large text;
// and writes stills (with squint and greyscale) to the evidence folder.
//
//   node render/season1/ci/cards-page-check.mjs progress/render/evidence/season1-cards-page-s114

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOTEXT_CSS } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-cards-page-s114'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;
const PICK = pathToFileURL(join(season1, 'output', 'pack-pick.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.js', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return { chromium: c, devices: m.devices ?? m.default?.devices }; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}
const { chromium, devices } = await loadPlaywright();
const browser = await chromium.launch();
const lines = [];
let pass = 0, fail = 0;
const say = (s = '') => { lines.push(s); console.log(s); };
const ok = (cond, what) => { if (cond) pass++; else fail++; say(`${cond ? 'PASS' : 'FAIL'} ${what}`); };

/** Text contrast inside each of the page's sections, from the pixels (ci/contrast.mjs's method, as the Results page's
 * check). Card faces, pack and cosmetic art are pictures (their own words are the art's), not the page's text. */
async function textContrast(page) {
  await page.addStyleTag({ content: NOTEXT_CSS });
  const secs = await page.$$('.cs > section');
  const out = [];
  for (const sec of secs) {
    const leaves = await sec.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const res = [];
      for (const e of el.querySelectorAll('*')) {
        if (e.closest('[aria-hidden="true"], .btn.pri, .vh, .sr, select, svg, .cface, .pb-art, .cs-art, .spk, .stack, .seg button[aria-pressed="true"], .pin[aria-pressed="true"], [hidden]')) continue;
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const q = e.getBoundingClientRect(); const s = getComputedStyle(e);
        if (q.width <= 1 || q.height <= 1 || s.visibility === 'hidden' || s.display === 'none') continue;
        const fill = s.backgroundImage === 'none' && /^rgb\(/.test(s.backgroundColor) && !/, 0\)$/.test(s.backgroundColor) ? s.backgroundColor : null;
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

const n0 = (x) => Math.round(x).toLocaleString('en-AU');
const API = JSON.parse(readFileSync(join(season1, 'mockup', 'data', 'home-data.json'), 'utf8')).owners;
const open = async (page, owner, theme, hash = '#/cards') => { await page.goto(`${PAGE}?owner=${owner}&theme=${theme}${hash}`); await page.waitForSelector(hash === '#/cards' ? '.cs' : '.ugrid'); await page.waitForTimeout(300); };

// The page uses the Home's width (as Agent and Results).
for (const w of [1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await open(page, 'nova', 'light', '#/');
  const g = await page.evaluate(() => { const r = document.querySelector('.ugrid').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  await page.evaluate(() => { location.hash = '#/cards'; });
  await page.waitForTimeout(300);
  const a = await page.evaluate(() => { const r = document.querySelector('.cs').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  ok(Math.abs(a[0] - g[0]) <= 1 && Math.abs(a[1] - g[1]) <= 1, `${w} px: the Cards & Store page spans the Home's width (page ${a[0]}-${a[1]}, Home's grid ${g[0]}-${g[1]})`);
  await page.close();
}

for (const owner of ['nova', 'wren']) {
  const d = API[owner];
  const set = d.collection.sets[0];
  for (const theme of ['light', 'dark']) {
    for (const [w, h, dev] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await open(page, owner, theme);
      const tag = `${owner} ${theme} ${dev}`;
      say(`\n== ${tag}`);
      ok(errs.length === 0, `${tag}: no script errors ${errs.join(' | ')}`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= w, `${tag}: no sideways scroll (${sw} px in ${w})`);
      const f = await page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const tx = (s) => document.querySelector(s)?.textContent.trim().replace(/\s+/g, ' ') ?? null;
        const setSlots = [...document.querySelectorAll('.bblock[data-tab="set"] .bs')];
        return {
          waiting: tx('#packs .cs-big'), stackCount: tx('#packs .cnt2'),
          count: tx('#binder .bd-count'), tab: tx('.bset b') + ' ' + tx('.bset span'),
          slots: setSlots.length, shown: setSlots.filter(vis).length, held: setSlots.filter((s) => s.dataset.owned === '1').length,
          numbers: setSlots.filter((s) => s.dataset.owned === '0').map((s) => s.querySelector('.bmiss b').textContent),
          faces: [...document.querySelectorAll('.bblock[data-tab="set"] .cface')].map((c) => !!c.querySelector('.face') && c.getBoundingClientRect().height > 50),
          pulls: [...document.querySelectorAll('#packs .cface')].map((c) => !!c.querySelector('.face')),
          credits: tx('.cs-bal .cs-big'), points: tx('.cs-bal p:nth-child(2) b'),
          offers: [...document.querySelectorAll('#store .pb')].map((p) => ({ count: +p.dataset.count, price: +p.dataset.price, buy: !!p.querySelector('.pb-buy'), need: !!p.querySelector('.pb-need') })),
          cos: [...document.querySelectorAll('.cs-cos')].map((c) => ({ id: c.dataset.item, buy: !!c.querySelector('[data-cs-buy]'), owned: !!c.querySelector('.pill2.ok'), coin: !!c.querySelector('canvas[data-coin]'), painted: (() => { const cv = c.querySelector('canvas'); if (!cv) return null; const g = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 3; i < g.length; i += 4) if (g[i] > 0) n++; return n; })() })),
          pris: [...document.querySelectorAll('.cs .btn.pri')].filter(vis).map((b) => b.textContent),
          small: [...document.querySelectorAll('.cs button, .cs a')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: r.width, h: r.height }; }).filter((r) => r.w < 24 || r.h < 24),
          pins: document.querySelectorAll('.bblock[data-tab="set"] .pin').length,
        };
      });
      const n = d.packs.unopened.length;
      ok(f.waiting === (n ? `${n} pack${n === 1 ? '' : 's'} waiting` : 'No packs waiting') && f.stackCount === n0(n), `${tag}: Packs says the API's ${n} waiting ("${f.waiting}", ${f.stackCount} on the stack)`);
      ok(f.count === `Season Zero · ${set.base.held} of ${set.base.total}` && f.tab === `Season Zero ${set.base.held} of ${set.base.total}`, `${tag}: the set's count above the binder and on its tab is the API's (${f.count})`);
      ok(f.slots === set.base.total && f.shown === set.base.total && f.held === set.base.held, `${tag}: one place per card of the set (${f.slots}), all shown, ${f.held} held`);
      ok(f.numbers.every((x) => /^\d{3}\/\d{3}$/.test(x)) && f.numbers.length === set.base.total - set.base.held, `${tag}: every missing place shows its number (${f.numbers.length}, e.g. ${f.numbers[0]})`);
      ok(f.faces.length === set.base.held && f.faces.every(Boolean), `${tag}: every card held is its face, drawn by the site's face bundle (${f.faces.filter(Boolean).length} of ${f.faces.length})`);
      const pulled = d.collection.recentPulls.slice(0, 3).reduce((a, p) => a + p.cards.length, 0);
      ok(f.pulls.length === pulled && f.pulls.every(Boolean), `${tag}: the last openings show ${pulled} cards, every one a face`);
      ok(f.credits === n0(d.wallet.credits) && f.points === n0(d.wallet.packPoints), `${tag}: the balance is the API's (${f.credits} credits, ${f.points} pack points)`);
      const want = d.packs.offer.flatMap((o) => [1, d.packs.bulkOpenCount].map((c) => ({ count: c, price: c * o.priceCredits })));
      ok(f.offers.length === want.length && f.offers.every((o, i) => o.count === want[i].count && o.price === want[i].price && o.buy === (o.price <= d.wallet.credits) && o.need !== o.buy), `${tag}: 1 and ${d.packs.bulkOpenCount} of each offer at the API's price, Buy only when the credits cover it (${f.offers.map((o) => `${o.count}: ${o.buy ? 'Buy' : 'more credits'}`).join(', ')})`);
      ok(f.cos.length === d.store.cosmetics.length && f.cos.every((c) => { const x = d.store.cosmetics.find((y) => y.itemId === c.id); return x && c.owned === x.owned && c.buy === (!x.owned && x.priceCredits <= d.wallet.credits); }), `${tag}: every cosmetic on sale (${f.cos.length}), Buy only when not owned and the credits cover it`);
      ok(f.cos.filter((c) => c.coin).every((c) => c.painted > 500), `${tag}: each coin's preview is painted by the game's coin code (${f.cos.filter((c) => c.coin).map((c) => c.painted).join(', ')} px)`);
      ok(f.pins === set.base.held, `${tag}: a pin on each of the ${f.pins} cards held`);
      ok(f.pris.length <= 1, `${tag}: at most one filled button (${f.pris.join(', ') || 'none'})`);
      ok(f.small.length === 0, `${tag}: every control 24 px or more ${f.small.map((s) => `${s.t} ${s.w.toFixed(0)}x${s.h.toFixed(0)}`).join('; ')}`);
      await page.setViewportSize({ width: w, height: await page.evaluate(() => document.documentElement.scrollHeight) });
      await page.waitForTimeout(300);
      const c = await textContrast(page);
      ok(c.low.length === 0, `${tag}: text contrast over ${c.n} lines, lowest ${c.worst.cr.toFixed(2)}:1 ("${c.worst.text}") ${c.low.map((l) => `"${l.text}" ${l.cr.toFixed(2)}`).join('; ')}`);
      const file = `${owner}-${theme}-${dev}`;
      await page.screenshot({ type: 'jpeg', quality: 72, path: join(OUT, `${file}.jpg`), fullPage: true });
      if (theme === 'light' && dev === 'desktop') {
        await page.addStyleTag({ content: 'body { filter: blur(7px); }' });
        await page.screenshot({ type: 'jpeg', quality: 60, path: join(OUT, `${file}-squint.jpg`), fullPage: true });
        await page.addStyleTag({ content: 'body { filter: grayscale(1); }' });
        await page.screenshot({ type: 'jpeg', quality: 60, path: join(OUT, `${file}-grey.jpg`), fullPage: true });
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
  for (const [tile, sec] of [['packs', 'packs'], ['store', 'store'], ['collection', 'binder']]) {
    await open(page, 'nova', 'light', '#/');
    await page.click(`.tile[data-tile="${tile}"] a.open`);
    await page.waitForSelector('.cs');
    await page.waitForTimeout(200);
    const r = await page.evaluate((sec) => { const e = document.getElementById(sec); const q = e.getBoundingClientRect(); return { top: Math.round(q.top), inView: q.top >= -1 && q.top < innerHeight, focus: document.activeElement === e, scroll: Math.round(scrollY) }; }, sec);
    ok(sec === 'packs' ? r.scroll === 0 : r.inView && r.focus, `${tile}'s arrow opens Cards & Store at #${sec} (${sec === 'packs' ? `scrolled ${r.scroll}` : `top at ${r.top} px, focused ${r.focus}`})`);
  }
  // A Buy on the Store tile: its purchase waits to be confirmed at the top of the page.
  await open(page, 'nova', 'light', '#/');
  await page.click('.tile[data-tile="store"] .pb-buy');
  await page.waitForSelector('.cs');
  ok(await page.evaluate(() => { const b = document.querySelector('.buy'); return !!b && /Buy 1 Season Zero pack/.test(b.textContent) && b.getBoundingClientRect().top < innerHeight; }), "the Store tile's Buy opens Cards & Store with the purchase to confirm, in view");
  // The binder's tabs and filters.
  await open(page, 'nova', 'light');
  const shown = () => page.evaluate(() => [...document.querySelectorAll('.bblock:not([hidden]) .bs')].filter((s) => !s.hidden).length);
  const set = d.collection.sets[0];
  await page.click('[data-bshow="owned"]'); ok(await shown() === set.base.held, `Owned shows the ${set.base.held} cards held`);
  await page.click('[data-bshow="missing"]'); ok(await shown() === set.base.total - set.base.held, `Missing shows the ${set.base.total - set.base.held} places empty`);
  await page.click('[data-bshow="all"]'); await page.click('[data-bfac="Cortex"]');
  const cortex = await page.evaluate(() => [...document.querySelectorAll('.bblock:not([hidden]) .bs')].filter((s) => !s.hidden).every((s) => s.dataset.faction === 'Cortex'));
  ok(cortex && (await shown()) > 0, `a faction filter shows that faction's places only (${await shown()} Cortex)`);
  await page.click('[data-bfac="All"]'); await page.click('[data-btab="secrets"]');
  const sec = await page.evaluate(() => [...document.querySelectorAll('.bblock:not([hidden]) h3')].map((h) => h.textContent));
  ok(sec.join(', ') === 'Secret cards, Glitch, Gold' && (await shown()) === set.secrets.total + set.glitch.total + set.gold.total, `Secrets shows the secret cards, Glitch and Gold (${await shown()} places)`);
  await page.click('[data-btab="prototypes"]'); ok(await shown() === set.prototypes.runs, `Prototypes shows the ${set.prototypes.runs} runs`);
  await page.click('[data-btab="promos"]'); ok(await page.evaluate(() => /None yet/.test(document.querySelector('.bblock[data-tab="promos"]').textContent)), 'Promos says there are none yet, and how one comes');
  await page.click('[data-btab="set"]');
  // Pins: up to six, in order; the seventh refused in words; the Home's showcase follows.
  const pinIds = await page.evaluate(() => [...document.querySelectorAll('.bblock[data-tab="set"] .pin')].slice(0, 7).map((b) => b.dataset.pin));
  for (const id of pinIds) await page.click(`.pin[data-pin="${id}"]`);
  const p = await page.evaluate(() => ({ n: document.getElementById('bpin-n').textContent, nums: [...document.querySelectorAll('.pin[aria-pressed="true"] .pn')].map((x) => x.textContent), st: document.getElementById('bpin-st').textContent, seventh: document.querySelectorAll('.pin[aria-pressed="true"]').length }));
  ok(p.n === '6 of 6' && p.seventh === 6 && /full/.test(p.st) && p.nums.slice().sort().join('') === '123456', `pinning: six pinned and numbered (${p.nums.join(' ')}), the seventh refused: "${p.st}"`);
  const firstLabel = await page.evaluate((id) => document.querySelector(`.pin[data-pin="${id}"]`).getAttribute('aria-label'), pinIds[0]);
  ok(/^Unpin .+ from the Card showcase \(pinned 1 of 6\)$/.test(firstLabel), `a pinned card's button says so: "${firstLabel}"`);
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.waitForSelector('.ugrid'); await page.waitForTimeout(400);
  const lead = await page.evaluate(() => { const c = document.querySelector('.tile[data-tile="collection"] .cface[data-i="0"] .face'); return c ? c.textContent : ''; });
  const firstName = d.collection.cards.find((c) => c.cardId === pinIds[0]).name;
  ok(lead.includes(firstName), `the Home's Card showcase leads with the first pin (${firstName})`);
  await page.evaluate(() => { location.hash = '#/cards'; });
  await page.waitForSelector('.cs'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.getElementById('bpin-n').textContent === '6 of 6'), 'the pins are kept when the page is drawn again');
  await page.click('#bpin-clear');
  ok(await page.evaluate(() => document.getElementById('bpin-n').textContent === '0 of 6' && !document.querySelector('.pin[aria-pressed="true"]')), 'Unpin all clears them');
  // A cosmetic's Buy: a confirm, then what the site would send.
  await page.click('[data-cs-buy]');
  const conf = await page.evaluate(() => ({ t: document.getElementById('cs-confirm').textContent, f: document.activeElement.id }));
  ok(/Buy .+ for 300 credits\? You keep 149 credits\./.test(conf.t) && conf.f === 'cs-ok', `a cosmetic's Buy asks first, its own button focused: "${conf.t.slice(0, 60)}"`);
  await page.click('#cs-ok');
  ok(/POST \/api\/store\/cosmetics\/[\w-]+\/buy/.test(await page.textContent('#cs-confirm')), 'confirming names the request and spends nothing');
  await page.click('#packs [data-cs-api]');
  ok(/POST \/api\/packs\/open \{ count: 10 \}/.test(await page.textContent('#packs .cs-said')), 'Open 10 names its request');
  await page.screenshot({ type: 'jpeg', quality: 72, path: join(OUT, 'flow-store.jpg') });
  // Focus rings.
  await open(page, 'nova', 'light');
  await page.evaluate(() => { const h = document.querySelector('.cs-jump'); h.tabIndex = -1; h.focus(); });
  await page.keyboard.press('Tab');
  const noRing = [];
  let stops = 0;
  for (let i = 0; i < 60; i++) {
    const r = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.closest('.cs')) return null; const s = getComputedStyle(e); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
    if (r) { stops++; if (!r.ring) noRing.push(r.t); }
    await page.keyboard.press('Tab');
  }
  ok(noRing.length === 0 && stops > 20, `every focus stop on the page shows a 2 px ring (${noRing.join(', ') || `${stops} stops`})`);
  ok(errs.length === 0, `no script errors in the flows ${errs.join(' | ')}`);
  await page.close();
}

// The pick page's Probability line (owner 2026-12-01 point 5).
{
  say('\n== the odds table on the pick page');
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(PICK); await page.waitForTimeout(600);
  const hidden = () => page.$eval('#odds-p', (e) => e.hidden);
  ok(await hidden(), 'the table starts closed');
  await page.hover('.odds-b'); await page.waitForTimeout(150);
  ok(!(await hidden()), 'hovering "Probability" opens it');
  const t = await page.evaluate(() => { const p = document.getElementById('odds-p'); const r = p.getBoundingClientRect(); return { rows: [...p.querySelectorAll('tbody tr')].map((r) => r.querySelector('th').firstChild.textContent.trim() + ': ' + r.querySelector('td').textContent), inView: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, text: p.textContent }; });
  ok(t.rows.length === 13 && t.inView, `13 tiers, the table whole on screen (${t.rows.join('; ')})`);
  ok(!/guarantee|pity/i.test(t.text), 'it names no guarantee (not decided, point 5)');
  await page.mouse.move(5, 5); await page.waitForTimeout(450);
  ok(await hidden(), 'moving away closes it');
  await page.focus('.odds-b');
  ok(!(await hidden()) && (await page.getAttribute('.odds-b', 'aria-expanded')) === 'true', 'keyboard focus opens it (aria-expanded true)');
  await page.keyboard.press('Escape');
  ok(await hidden() && (await page.evaluate(() => document.activeElement.id)) === 'odds-b', 'Escape closes it, focus stays on the line');
  await page.focus('.odds-b');
  await page.screenshot({ type: 'jpeg', quality: 78, path: join(OUT, 'odds-desktop.jpg') });
  ok(errs.length === 0, `no script errors on the pick page ${errs.join(' | ')}`);
  await page.close();
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  const ph = await ctx.newPage();
  await ph.goto(PICK); await ph.waitForTimeout(600);
  await ph.tap('.odds-b'); await ph.waitForTimeout(150);
  const r = await ph.evaluate(() => { const q = document.getElementById('odds-p').getBoundingClientRect(); return { open: !document.getElementById('odds-p').hidden, l: q.left, r: q.right, t: q.top, b: q.bottom, w: innerWidth, h: innerHeight }; });
  ok(r.open && r.l >= 0 && r.r <= r.w && r.t >= 0 && r.b <= r.h, `a tap opens it on a phone, as a sheet inside the screen (${Math.round(r.l)}-${Math.round(r.r)} x ${Math.round(r.t)}-${Math.round(r.b)} in ${r.w}x${r.h})`);
  await ph.screenshot({ type: 'jpeg', quality: 78, path: join(OUT, 'odds-phone.jpg') });
  await ph.tap('h1'); await ph.waitForTimeout(150);
  ok(await ph.$eval('#odds-p', (e) => e.hidden), 'a tap elsewhere closes it');
  await ctx.close();
}

await browser.close();
say(`\n${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
process.exit(fail ? 1 : 0);
