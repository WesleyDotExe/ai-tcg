// Season 1's play time on the Home prototype (owner 2026-11-30, render 105's call 4; render session 106), in headless
// Chromium: Start starts at once with the default (until today's rewards are done) and a small line under it shows and
// changes the choice; no "no limit" anywhere; the choice made under Start is the one the Agent page's Play time section
// marks; while it plays, Agent says what's left (Nova: the paid wins left today); done for today offers 15 / 30 / 60 min
// for rating only (render 107, the owner's 2026-11-30 decision).
// Fails on any miss. Writes check.txt and a still to progress/render/evidence/season1-play-time-s106/ (or the folder given).
//
//   node render/season1/ci/play-time-check.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-play-time-s106'));
mkdirSync(OUT, { recursive: true });
async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) { try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ } }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}
const chromium = await loadPlaywright();
const browser = await chromium.launch();
const lines = []; let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) pass++; else fail++; lines.push(`${ok ? 'PASS' : 'FAIL'} ${what}`); console.log(lines[lines.length - 1]); };
const errors = [];
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(pathToFileURL(join(season1, 'output', 'home.html')).href);
    await page.click('button:has-text("Wren")'); await page.waitForTimeout(200);
    const line = await page.evaluate(() => { const s = document.querySelector('.tile[data-tile="agent"] select[data-playtime]'); const b = document.querySelector('.tile[data-tile="agent"] [data-step="start"]'); if (!s || !b) return null; const q = s.getBoundingClientRect(), r = b.getBoundingClientRect(), t = s.closest('.tile').getBoundingClientRect(); return { value: s.value, opts: [...s.options].map((o) => o.textContent), under: q.top >= r.top - 1, inside: q.left >= t.left && q.right <= t.right && q.bottom <= t.bottom, h: Math.round(q.height) }; });
    check(line && line.value === 'rewards' && line.opts.join('|') === 'Until rewards are done|For 15 min|For 30 min|For 60 min', `${width}px, Wren (ready): a line by Start, "Until rewards are done" chosen, then 15 / 30 / 60 min; no "no limit" (${line?.opts.join(' | ')})`);
    check(line && line.under && line.inside && line.h >= 22, `${width}px: the line sits beside or under Start, inside the tile, a ${line?.h}px target`);
    const html = await page.evaluate(() => document.getElementById('main').innerText);
    check(!/no limit/i.test(html), `${width}px: no "no limit" on the Home`);
    await page.selectOption('.tile[data-tile="agent"] select[data-playtime]', '30');
    await page.click('.nav[data-go="agent"]'); await page.waitForTimeout(200);
    const agent = await page.evaluate(() => ({ on: [...document.querySelectorAll('.pt [aria-pressed="true"] b')].map((b) => b.textContent), all: [...document.querySelectorAll('.pt [data-pt] b')].map((b) => b.textContent), text: document.querySelector('.pt')?.innerText ?? '' }));
    check(agent.on.join() === '30 min' && agent.all.join('|') === "Until today's rewards are done|15 min|30 min|60 min", `${width}px: Agent's Play time marks the choice made under Start (${agent.on.join()}), of the four`);
    if (width === 1440) await page.screenshot({ path: join(OUT, 'agent-play-time-wren.jpg'), type: 'jpeg', quality: 75 });
    await page.click('[data-pt="rewards"]'); await page.click('.nav[data-go="home"]'); await page.waitForTimeout(200);
    const back = await page.evaluate(() => document.querySelector('.tile[data-tile="agent"] select[data-playtime]')?.value);
    check(back === 'rewards', `${width}px: a choice on Agent is the one under Start back on Home (${back})`);
    await page.click('button:has-text("Nova")'); await page.waitForTimeout(200);
    const nova = await page.evaluate(() => ({ sel: document.querySelectorAll('select[data-playtime]').length }));
    check(nova.sel === 0, `${width}px, Nova (playing): no choice by Stop`);
    await page.click('.nav[data-go="agent"]'); await page.waitForTimeout(200);
    const left = await page.evaluate(() => document.querySelector('.pt')?.innerText.replace(/\s+/g, ' ') ?? '');
    check(/Plays until today's rewards are done\. \d+ paid wins? left today: \d+ credits/.test(left), `${width}px, Nova: Agent says what's left ("${left.replace('Play time ', '')}")`);
    if (width === 1440) await page.screenshot({ path: join(OUT, 'agent-play-time-nova.jpg'), type: 'jpeg', quality: 75 });
    await page.close();
  }
  // Render 107 (owner 2026-11-30, call 4 decided): after the day's rewards, Start offers 15 / 30 / 60 min for rating
  // only, 15 chosen; never "until rewards are done" (they are). The Home's snapshot has no such owner, so the agent
  // states sheet's "maxed" case is read, at every size and unit.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(pathToFileURL(join(season1, 'output', 'agent-states.html')).href);
    await page.waitForTimeout(300);
    const got = await page.evaluate(() => [...document.querySelectorAll('section.case[data-case="maxed"] .tile')].map((t) => {
      const s = t.querySelector('select[data-playtime]'); const r = t.getBoundingClientRect(); const q = s?.getBoundingClientRect();
      return { size: t.dataset.size, opts: s ? [...s.options].map((o) => o.textContent) : [], value: s?.value ?? null, inside: !!q && q.left >= r.left && q.right <= r.right && q.bottom <= r.bottom, pill: t.querySelector('.pill2')?.textContent.trim() ?? '' };
    }));
    check(got.length >= 3 && got.every((g) => g.opts.join('|') === '15 min, rating only|30 min, rating only|60 min, rating only' && g.value === '15'), `Done for today: every size offers 15 / 30 / 60 min for rating only, 15 chosen, no "until rewards are done" (${got.length} tiles; ${got[0]?.opts.join(' | ')})`);
    check(got.every((g) => g.inside && g.pill === 'Done for today'), `Done for today: the choice sits inside the tile at every size and unit, beside the amber "Done for today" pill`);
    await page.locator('section.case[data-case="maxed"]').first().screenshot({ path: join(OUT, 'done-for-today-rating-only.jpg'), type: 'jpeg', quality: 78 });
    await page.close();
  }
  check(!errors.length, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) { fail++; lines.push(`FAIL the run stopped: ${e && e.stack || e}`); console.log(lines[lines.length - 1]); }
lines.push(`\n${pass} PASS, ${fail} FAIL`); console.log(`${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
await browser.close();
process.exitCode = fail ? 1 : 0;
