// The new player's journey, walked in headless Chromium (render session 116: the checkpoint before the owner flies;
// progress/render/design-review.md Part B, the owner's 2026-11-28 standing rule). As Wren (just signed up), light,
// at 1440 px and on a phone (390 px), plus Home in dark:
//   1. land on Home: a still, every tile's headline and its "?" question, the one filled button;
//   2. press the filled button (Start) and Earned today's Claim free pack: a status line must name what happened
//      (the review's P1 fix: before, neither press changed anything on screen); the Agent page's Start likewise;
//   3. every page behind the menu (Agent, Results, Cards & Store, Watch) and the top bar's credits and Alerts;
//   4. open a first pack: the pick row, the picked pack, the deck after the tear, the first card turned, the summary,
//      Done; the summary's NEW must mark one copy per card (the review's second fix: two copies of Egg Courier read
//      "NEW" twice and "5 new" for four new cards);
//   5. find the Store: from Home's Store tile, the wallet and Cards & Store's own tabs.
// Writes walk.txt (each step's words as a new player reads them, and PASS / FAIL for the checks) and stills.
//
//   node render/season1/ci/new-player-walk.mjs progress/render/evidence/season1-checkpoint-s116

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-checkpoint-s116'));
mkdirSync(OUT, { recursive: true });
const HOME = pathToFileURL(join(season1, 'output', 'home.html')).href;
const PICK = pathToFileURL(join(season1, 'output', 'pack-pick.html')).href;
const { loadChromium } = await import(pathToFileURL(resolve(season1, '../ci/pw.mjs')).href);
const chromium = await loadChromium();
const browser = await chromium.launch();

const lines = [];
let pass = 0, fail = 0;
const say = (s = '') => { lines.push(s); console.log(s); };
const ok = (cond, what) => { if (cond) pass++; else fail++; say(`${cond ? 'PASS' : 'FAIL'} ${what}`); return cond; };
const flat = (s) => String(s).replace(/\s+/g, ' ').trim();
const DESK = { width: 1440, height: 900 }, PHONE = { width: 390, height: 844 };

async function open(url, phone = false) {
  const ctx = await browser.newContext({ viewport: phone ? PHONE : DESK, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForTimeout(600);
  return { ctx, page, errors };
}
const shot = (page, name, full = false) => page.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 82, fullPage: full });

// ---------- 1. landing on Home ----------
for (const [label, phone, theme] of [['1440 px, light', false, 'light'], ['phone, light', true, 'light'], ['1440 px, dark', false, 'dark']]) {
  const { ctx, page, errors } = await open(`${HOME}?owner=wren&theme=${theme}`, phone);
  say(`== 1. Home, first visit (${label})`);
  say(`top bar: ${flat(await page.innerText('header'))}`);
  for (const t of await page.$$eval('main [data-tile]', (es) => es.map((e) => e.dataset.tile))) {
    // Everything the tile shows but its header and its "?" panel (render 127: `.body` alone missed lines a tile keeps in
    // its foot or headline, e.g. the phone's Store S read empty).
    const head = flat(await page.$eval(`main [data-tile="${t}"]`, (e) => [...e.children].filter((c) => c.tagName !== 'HEADER' && !c.matches('.q')).map((c) => c.innerText).join(' ')).catch(() => '')).slice(0, 160);
    const q = flat(await page.$eval(`main [data-tile="${t}"] .q`, (e) => e.textContent).catch(() => '-'));
    say(`  ${t}: "?" = ${q} | reads: ${head}`);
  }
  const pri = await page.$$eval('main .btn.pri', (es) => es.filter((e) => e.offsetParent).map((e) => e.innerText.trim()));
  ok(pri.length === 1, `one filled button on a first visit (${pri.join(', ')})`);
  ok(errors.length === 0, `no script error (${errors.join('; ') || 'none'})`);
  await shot(page, `home-${phone ? 'phone' : '1440'}-${theme}.jpg`, true);
  await ctx.close();
}

// ---------- 2. the presses on Home and the Agent page ----------
{
  const { ctx, page, errors } = await open(`${HOME}?owner=wren&theme=light`);
  say('== 2. Pressing Home\'s buttons (1440 px)');
  await page.click('main [data-tile="agent"] button[data-step="start"]'); await page.waitForTimeout(150);
  const s = await page.$eval('.said', (e) => ({ t: e.textContent, tile: e.closest('[data-tile]')?.dataset.tile, role: e.getAttribute('role'), focus: document.activeElement === e })).catch(() => null);
  ok(!!s && s.tile === 'agent' && s.role === 'status' && s.focus && /PUT \/api\/play\/auto-play/.test(s.t), `Start says what happened, in My agent, as a focused status (${s ? s.t : 'nothing'})`);
  await shot(page, 'press-start.jpg');
  await page.click('main [data-tile="daily"] button[data-step="claim"]'); await page.waitForTimeout(250);
  const c = await page.$$eval('.said', (es) => es.map((e) => ({ t: e.textContent, tile: e.closest('[data-tile]')?.dataset.tile })));
  ok(c.length === 1 && c[0].tile === 'daily' && /POST \/api\/packs\/daily\/claim/.test(c[0].t), `Claim free pack says what happened in Earned today, and replaces Start's line (${c.map((x) => x.t).join(' / ')})`);
  const fit = await page.$eval('.said', (e) => { const r = e.getBoundingClientRect(), t = e.closest('.tile').getBoundingClientRect(); return r.left >= t.left && r.right <= t.right && r.bottom <= t.bottom; });
  ok(fit, 'the line sits inside the tile\'s fixed box');
  await shot(page, 'press-claim.jpg');
  ok(errors.length === 0, `no script error (${errors.join('; ') || 'none'})`);
  await ctx.close();
  const a = await open(`${HOME}?owner=wren&theme=light#/agent`);
  await a.page.click('main button[data-step="start"]'); await a.page.waitForTimeout(150);
  const as = await a.page.$eval('.said', (e) => e.textContent).catch(() => '');
  ok(/PUT \/api\/play\/auto-play/.test(as), `the Agent page's Start says what happened (${as})`);
  await a.ctx.close();
  const n = await open(`${HOME}?owner=nova&theme=dark#/agent`);
  await n.page.click('main button[data-api^="PUT /api/play/auto-play {on:false"]'); await n.page.waitForTimeout(150);
  const ns = await n.page.$eval('.said', (e) => e.textContent).catch(() => '');
  ok(/on:false/.test(ns), `Stop says what happened (Nova, dark) (${ns})`);
  await n.ctx.close();
}

// ---------- 3. the pages behind the menu ----------
for (const phone of [false, true]) {
  for (const r of ['agent', 'results', 'cards', 'watch']) {
    const { ctx, page, errors } = await open(`${HOME}?owner=wren&theme=light#/${r}`, phone);
    say(`== 3. ${r} (${phone ? 'phone' : '1440 px'}): ${flat(await page.innerText('main')).slice(0, 700)}`);
    ok(errors.length === 0, `${r}: no script error`);
    await shot(page, `page-${r}-${phone ? 'phone' : '1440'}.jpg`, true);
    await ctx.close();
  }
}

// ---------- 4. a first pack ----------
for (const phone of [false, true]) {
  const { ctx, page, errors } = await open(PICK, phone);
  say(`== 4. The first pack (${phone ? 'phone' : '1440 px'})`);
  say(`the page's words: ${flat(await page.$eval('body', (e) => [...e.querySelectorAll('h1, h2, p')].slice(0, 4).map((x) => x.textContent).join(' / ')))}`);
  const exits = await page.$$eval('a', (as) => as.map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} -> ${a.getAttribute('href')}`).filter((x) => !/cover=|pack-wrappers/.test(x)));
  say(`links out of the page other than the prototype's design switches: ${exits.join(', ') || 'none'}`);
  await shot(page, `open-1-row-${phone ? 'phone' : '1440'}.jpg`);
  await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(650);
  // The pick page's step line is an aria-live note (#note), not role=status: read both (render 127; the walk read nothing here before).
  const afterPick = flat(await page.evaluate(() => [...document.querySelectorAll('[role=status], [aria-live]')].map((e) => e.textContent).filter((x) => x.trim()).join(' | ')));
  say(`after the pick: ${afterPick}`);
  ok(/tear/i.test(afterPick), `after the pick, the step line says what to do next (${afterPick || 'nothing'})`);
  await shot(page, `open-2-picked-${phone ? 'phone' : '1440'}.jpg`);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
  await page.waitForTimeout(300);
  await shot(page, `open-3-deck-${phone ? 'phone' : '1440'}.jpg`);
  let taps = 0;
  while (taps < 30) {
    if ((await page.evaluate(() => window.__reveal.phase)) !== 'cards') break;
    await page.waitForFunction(() => { const r = window.__reveal; return r.phase !== 'cards' || (r.face !== 'busy' && (r.face === 'down' || performance.now() >= r.holdUntil)); }, null, { timeout: 20000 });
    if ((await page.evaluate(() => window.__reveal.phase)) !== 'cards') break;
    await page.keyboard.press('Enter'); taps++;
    if (taps === 1) { await page.waitForTimeout(700); await shot(page, `open-4-first-card-${phone ? 'phone' : '1440'}.jpg`); }
    await page.waitForTimeout(80);
  }
  await page.waitForFunction(() => window.__reveal.phase === 'done', null, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const sum = await page.evaluate(() => ({ line: document.querySelector('.pts small')?.textContent, cards: [...document.querySelectorAll('.fan .fc')].map((e) => e.getAttribute('aria-label')), badges: document.querySelectorAll('.fan .fc .new').length }));
  say(`summary: ${sum.line} | ${sum.cards.join('; ')}`);
  const names = sum.cards.map((l) => l.replace(/, new$/, '').replace(/, .*$/, ''));
  const firstNew = new Set(sum.cards.filter((l) => / new$/.test(l)).map((l) => l.replace(/, .*$/, '')));
  ok(sum.badges === firstNew.size && sum.cards.filter((l) => / new$/.test(l)).length === firstNew.size, `NEW once per card: ${sum.badges} badges for ${firstNew.size} different new cards (${names.length} cards, ${new Set(names).size} different)`);
  ok(new RegExp(`^${firstNew.size} new`).test(sum.line ?? '') || (firstNew.size === 0 && /No new/.test(sum.line ?? '')), `the summary's count matches the badges (${sum.line})`);
  await shot(page, `open-5-summary-${phone ? 'phone' : '1440'}.jpg`);
  // Done goes back to Cards & Store since render 122 (render 116's finding 6); the walk follows it (render 123).
  await Promise.all([page.waitForNavigation({ timeout: 8000 }).catch(() => {}), page.click('[data-act="done"]')]); await page.waitForTimeout(600);
  const after = page.url().split('/output/').pop();
  ok(/^home\.html/.test(after) && /#\/cards/.test(after), `Done lands on Cards & Store (${after})`);
  ok(errors.length === 0, `opening: no script error (${errors.join('; ') || 'none'})`);
  await ctx.close();
}

// ---------- 5. finding the Store ----------
{
  const { ctx, page } = await open(`${HOME}?owner=wren&theme=light`);
  say('== 5. Finding the Store (1440 px)');
  const ways = await page.$$eval('a, button', (es) => es.filter((e) => e.offsetParent && (e.closest('[data-tile="store"]') || e.classList.contains('wallet') || /Cards & Store/.test(e.textContent))).map((e) => (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim()));
  say(`ways in from Home: ${ways.join(' | ')}`);
  await page.click('main [data-tile="store"] .btn'); await page.waitForTimeout(500);
  const top = await page.evaluate(() => { const s = document.querySelector('#store, [aria-labelledby*="store"], section.store'); return s ? Math.round(s.getBoundingClientRect().top) : null; });
  ok(/#\/cards/.test(page.url()), `"See the whole Store" opens Cards & Store (${page.url().split('#')[1]}; the Store section's top at ${top} px)`);
  await shot(page, 'store-from-tile.jpg');
  await ctx.close();
}

say('');
say(`${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'walk.txt'), lines.join('\n') + '\n');
await browser.close();
process.exit(fail ? 1 : 0);
