// The Results page's browser check (render session 113; the owner's 2026-12-01 order, point 7: "113 the Results page").
// Loads render/season1/output/home.html#/results in headless Chromium for Nova (weeks in, ranked #1, 23 matches) and
// Wren (just signed up, in placement, no match), light and dark, at 1440 px and a phone (390 px), and checks:
//   - the page draws with no script error and no sideways scroll, and spans the Home's width (1280, 1440, 1920 px);
//   - every number agrees with the owner API's answer it is drawn from: the rating, place, week, placement count;
//     one standings row per agent, the owner's marked; the totals, the form strip, the four factions; one history row
//     per match served, with its pay and rating change; today's paid results summing to today's credits;
//   - a player in placement gets no made-up rating, chart or record;
//   - the flows: the result filter (Won / Lost / Other / All, the empty word), Log and Show more say what the
//     site would send, Replay opens Watch with the match replaying (render 115);
//     a link on Match history or Earned today lands on its section, the Ladder's at the top;
//   - at most one filled button; every control 24 px or more (WCAG 2.5.8); a visible focus ring on every stop;
//   - text contrast from the pixels (each section shot with its text made transparent): 4.5:1, 3:1 for large text;
// and writes stills (with squint and greyscale) to the evidence folder.
//
//   node render/season1/ci/results-page-check.mjs progress/render/evidence/season1-results-page-s113

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOTEXT_CSS } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-results-page-s113'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.js', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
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
const ok = (cond, what) => { if (cond) pass++; else fail++; say(`${cond ? 'PASS' : 'FAIL'} ${what}`); };

/** Text contrast inside each of the page's sections, from the pixels (the method of ci/contrast.mjs, over the
 * page's sections instead of tiles). Returns the worst line and every line under its threshold. */
async function textContrast(page) {
  await page.addStyleTag({ content: NOTEXT_CSS });
  const secs = await page.$$('.rs > section, .rs-cols > section');
  const out = [];
  for (const sec of secs) {
    const leaves = await sec.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const res = [];
      for (const e of el.querySelectorAll('*')) {
        if (e.closest('[aria-hidden="true"], .btn.pri, .vh, select, svg, .chip, .chips i, .chipbtn[aria-pressed="true"]')) continue;
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const q = e.getBoundingClientRect(); const s = getComputedStyle(e);
        if (q.width <= 1 || q.height <= 1 || s.visibility === 'hidden' || s.display === 'none') continue;
        if (e.closest('details:not([open])') && !e.closest('summary')) continue;
        const fill = s.backgroundImage === 'none' && /^rgb\(/.test(s.backgroundColor) ? s.backgroundColor : null;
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

const shots = [];
const n0 = (x) => Math.round(x).toLocaleString('en-AU');

// The page uses the Home's width (as the Agent page, render 112).
for (const w of [1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(`${PAGE}?owner=nova&theme=light#/`);
  await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const r = document.querySelector('.ugrid').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  await page.evaluate(() => { location.hash = '#/results'; });
  await page.waitForTimeout(300);
  const a = await page.evaluate(() => { const r = document.querySelector('.rs').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  ok(Math.abs(a[0] - g[0]) <= 1 && Math.abs(a[1] - g[1]) <= 1, `${w} px: the Results page spans the Home's width (page ${a[0]}-${a[1]}, Home's grid ${g[0]}-${g[1]})`);
  await page.close();
}

// The ladder and Form and stats (render 117, the owner's 2026-12-02 point 7): side by side they end level, and the
// spare height goes to the faction rows, not a band of glass under the last line; below 1360 px they stack. In
// either layout no agent's name is broken inside a word and the standings stay inside their panel.
for (const owner of ['nova', 'wren']) {
  for (const w of [1280, 1360, 1380, 1440, 1920]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await page.goto(`${PAGE}?owner=${owner}&theme=light#/results`);
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect();
      const lad = box('#ladder'), st = box('#stats');
      const kids = [...document.querySelector('#stats').children].filter((e) => e.getClientRects().length);
      const lastBottom = Math.max(...kids.map((e) => e.getBoundingClientRect().bottom));
      const pad = parseFloat(getComputedStyle(document.querySelector('#stats')).paddingBottom);
      // A word broken across lines: any word of the name whose own range spans more than one line box.
      const split = [];
      for (const b of document.querySelectorAll('#ladder .an b')) {
        const t = b.firstChild; if (!t) continue; let i = 0;
        for (const word of t.textContent.split(' ')) {
          const r = document.createRange(); r.setStart(t, i); r.setEnd(t, i + word.length); i += word.length + 1;
          const tops = new Set([...r.getClientRects()].map((q) => Math.round(q.top))); if (tops.size > 1) split.push(word);
        }
      }
      const tab = document.querySelector('#ladder .rs-tab').getBoundingClientRect();
      return { side: Math.abs(lad.top - st.top) < 1, lad: [lad.top, lad.bottom].map(Math.round), st: [st.top, st.bottom].map(Math.round), slack: Math.round(st.bottom - pad - lastBottom), split, spill: Math.round(tab.right - (lad.right - 1)) };
    });
    const tag = `${owner} ${w} px`;
    if (w > 1360) {
      ok(m.side && Math.abs(m.lad[1] - m.st[1]) <= 1, `${tag}: the ladder and Form and stats side by side end level (ladder ${m.lad.join('-')}, stats ${m.st.join('-')})`);
      ok(m.slack <= 4 || owner === 'wren', `${tag}: no band of empty glass under Form and stats' last line (${m.slack} px)`);
    } else ok(!m.side && m.st[0] > m.lad[1], `${tag}: the pair stacks below 1360 px (ladder ${m.lad.join('-')}, stats ${m.st.join('-')})`);
    ok(m.split.length === 0, `${tag}: no agent's name broken inside a word${m.split.length ? ` (${m.split.join(', ')})` : ''}`);
    ok(m.spill <= 0, `${tag}: the standings stay inside their panel (${m.spill} px past it)`);
    await page.close();
  }
}

const API = JSON.parse(readFileSync(join(season1, 'mockup', 'data', 'home-data.json'), 'utf8')).owners;

for (const owner of ['nova', 'wren']) {
  const d = API[owner];
  for (const theme of ['light', 'dark']) {
    for (const [w, h, dev] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(`${PAGE}?owner=${owner}&theme=${theme}#/results`);
      await page.waitForSelector('.rs');
      await page.waitForTimeout(300);
      const tag = `${owner} ${theme} ${dev}`;
      say(`\n== ${tag}`);
      ok(errs.length === 0, `${tag}: no script errors ${errs.join(' | ')}`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= w, `${tag}: no sideways scroll (${sw} px in ${w})`);
      const f = await page.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const tx = (s) => document.querySelector(s)?.textContent.trim() ?? null;
        return {
          rating: tx('.rs-rt'), rank: tx('[data-fact="rank"] b'), week: tx('[data-fact="weekChange"] b'), chart: !!document.querySelector('.rs-chart .chartbox'),
          pips: [...document.querySelectorAll('.pips li')].map((l) => l.className),
          standings: [...document.querySelectorAll('[data-fact="standings"] tbody tr')].map((r) => ({ me: r.getAttribute('aria-current') === 'true', agent: r.querySelector('.an b').textContent, wl: r.querySelector('.wl').textContent })),
          totals: [...document.querySelectorAll('.rs-tot li')].map((l) => [l.querySelector('span').textContent, l.querySelector('b').textContent]),
          form: document.querySelectorAll('[data-fact="form"] .chips i').length,
          facs: document.querySelectorAll('.rs-fac li').length,
          hist: [...document.querySelectorAll('#history tbody tr')].map((r) => ({ paid: r.querySelector('[data-l="Paid"]').textContent, rt: r.querySelector('[data-l="Rating"]').textContent })),
          paid: [...document.querySelectorAll('.rs-paid li:not(.tot) b')].reduce((a, b) => a + Number(b.textContent.replace('+', '')), 0),
          paidTot: tx('.rs-paid li.tot b'),
          pris: [...document.querySelectorAll('.rs .btn.pri')].filter(vis).map((b) => b.textContent),
          small: [...document.querySelectorAll('.rs button, .rs a, .rs summary')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: r.width, h: r.height }; }).filter((r) => r.w < 24 || r.h < 24),
        };
      });
      const placed = d.rating.rating.ratedMatches >= d.ladder.placementMatches && d.rating.rating.tier !== 'Placement';
      if (placed) {
        ok(f.rating === n0(d.rating.rating.rating), `${tag}: the hero's rating is the API's (${f.rating})`);
        ok(f.rank === `#${d.ladder.you.rank}`, `${tag}: the place is the API's (${f.rank})`);
        const wk = Math.round(d.stats.rating.weekChange);
        ok(f.week === `${wk > 0 ? '+' : '−'}${Math.abs(wk)} points`, `${tag}: this week is the API's ${wk} ("${f.week}")`);
        ok(f.chart, `${tag}: the 30-day rating chart is drawn`);
      } else {
        ok(f.rating === `${d.rating.rating.ratedMatches} of ${d.ladder.placementMatches}` && !f.chart && f.rank === null, `${tag}: in placement: "${f.rating}" matches, no rating, chart or place made up`);
        ok(f.pips.length === d.ladder.placementMatches && f.pips.filter((c) => c === 'done').length === d.rating.rating.ratedMatches, `${tag}: one placement step per match (${f.pips.length}), ${d.rating.rating.ratedMatches} done`);
      }
      const want = d.ladder.standings.some((s) => s.ownerName === d.ladder.you.ownerName) ? d.ladder.standings : [...d.ladder.standings, d.ladder.you];
      ok(f.standings.length === want.length && f.standings.filter((s) => s.me).length === 1 && f.standings.every((s, i) => s.agent === want[i].agent.name && s.wl === `${want[i].wins}–${want[i].losses}`), `${tag}: one standings row per agent in the API's order with its W–L (${want.length}, the owner's own added when the API's list leaves it out), the owner's marked once`);
      const t = d.stats.totals;
      if (t.matches) {
        const got = Object.fromEntries(f.totals);
        ok(got.matches === n0(t.matches) && got.won === n0(t.wins) && got.lost === n0(t.losses) && got['win rate'] === `${Math.round((100 * t.wins) / t.matches)}%`, `${tag}: the totals are the API's (${f.totals.map((x) => x.join(' ')).join(', ')})`);
        ok(f.form === Math.min(10, d.stats.recent.length), `${tag}: the form strip shows the last ${f.form} results`);
        ok(f.facs === d.stats.byFaction.length, `${tag}: a row for each of the ${f.facs} factions, played or not`);
      } else ok(f.totals.length === 0 && f.form === 0, `${tag}: no match yet: no totals or form drawn`);
      ok(f.hist.length === d.matches.matches.length && f.hist.every((r, i) => { const m = d.matches.matches[i]; const c = Math.round(m.rating?.change ?? 0); return r.paid.endsWith(m.credits ? `+${m.credits}` : '0') && (m.rating ? r.rt.endsWith(c > 0 ? `+${c}` : c < 0 ? `−${-c}` : '0') : /not rated/.test(r.rt)); }), `${tag}: one history row per match served (${f.hist.length}), each with its pay and rating change`);
      if (f.paidTot) ok(`+${f.paid}` === f.paidTot && f.paid === d.daily.creditsFromWins + (d.daily.creditsFromLosses ?? 0), `${tag}: today's paid results sum to today's credits (${f.paidTot})`);
      ok(f.pris.length <= 1, `${tag}: at most one filled button (${f.pris.join(', ') || 'none'})`);
      ok(f.small.length === 0, `${tag}: every control 24 px or more ${f.small.map((s) => `${s.t} ${s.w.toFixed(0)}x${s.h.toFixed(0)}`).join('; ')}`);
      await page.setViewportSize({ width: w, height: await page.evaluate(() => document.documentElement.scrollHeight) });
      await page.waitForTimeout(200);
      const c = await textContrast(page);
      ok(c.low.length === 0, `${tag}: text contrast over ${c.n} lines, lowest ${c.worst.cr.toFixed(2)}:1 ("${c.worst.text}") ${c.low.map((l) => `"${l.text}" ${l.cr.toFixed(2)}`).join('; ')}`);
      const file = `${owner}-${theme}-${dev}`;
      await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, `${file}.jpg`), fullPage: true });
      shots.push(file);
      if (theme === 'light') {
        await page.addStyleTag({ content: 'body { filter: blur(7px); }' });
        await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, `${file}-squint.jpg`), fullPage: true });
        await page.addStyleTag({ content: 'body { filter: grayscale(1); }' });
        await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, `${file}-grey.jpg`), fullPage: true });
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
  // Arriving from the Home: each tile's arrow lands on its own section.
  for (const [tile, sec] of [['history', 'history'], ['daily', 'earnings'], ['ladder', 'standing']]) {
    await page.goto(`${PAGE}?owner=nova&theme=light#/`);
    await page.waitForSelector('.ugrid');
    await page.click(`.tile[data-tile="${tile}"] a.open`);
    await page.waitForSelector('.rs');
    await page.waitForTimeout(200);
    const r = await page.evaluate((sec) => { const e = document.getElementById(sec); const q = e.getBoundingClientRect(); return { top: Math.round(q.top), inView: q.top >= -1 && q.top < innerHeight, focus: document.activeElement === e, scroll: Math.round(scrollY) }; }, sec);
    ok(sec === 'standing' ? r.scroll === 0 : r.inView && r.focus, `${tile}'s arrow opens Results at #${sec} (${sec === 'standing' ? `scrolled ${r.scroll}` : `top at ${r.top} px, focused ${r.focus}`})`);
  }
  // Match history's own buttons ("All matches") land there too.
  await page.goto(`${PAGE}?owner=nova&theme=light#/`);
  await page.click('.tile[data-tile="history"] .foot .btn:has-text("All matches")');
  await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.activeElement?.id === 'history'), 'Match history\'s "All matches" lands on the history');
  // The filter.
  const count = (b) => d.matches.matches.filter((m) => (b === 'win' ? m.result === 'win' : b === 'loss' ? m.result === 'loss' || m.result === 'abandonedByYou' : !['win', 'loss', 'abandonedByYou'].includes(m.result))).length;
  for (const b of ['win', 'loss']) {
    await page.click(`[data-filter="${b}"]`);
    const n = await page.evaluate(() => [...document.querySelectorAll('#history tbody tr')].filter((r) => !r.hidden).length);
    const right = await page.evaluate((b) => [...document.querySelectorAll('#history tbody tr')].filter((r) => !r.hidden).every((r) => r.dataset.b === b), b);
    ok(n === count(b) && right, `the ${b} filter shows the ${n} ${b === 'win' ? 'wins' : 'losses'} only, pressed`);
  }
  ok(await page.evaluate(() => document.querySelector('[data-filter="other"]').disabled), `"Other" is off when no match of that kind was served (${count('other')})`);
  await page.click('[data-filter="all"]');
  ok(await page.evaluate(() => [...document.querySelectorAll('#history tbody tr')].every((r) => !r.hidden) && document.querySelector('.rs-none').hidden), 'All shows every row again, the empty word hidden');
  // Replay, Log and Show more say what the site sends.
  const last = d.matches.matches[d.matches.matches.length - 1].matchId;
  await page.click('#rs-more');
  let st = await page.textContent('#rs-st');
  ok(st.includes(`GET /api/matches?limit=20&before=${last}`), `Show more names the next page's request: "${st}"`);
  // Replay opens Watch with that match replaying (owner 2026-12-02, call 5; render 115). The Watch check follows it further.
  const rid = await page.getAttribute('#history tbody tr .lnk:has-text("Replay")', 'data-replay');
  await page.click('#history tbody tr .lnk:has-text("Replay")');
  await page.waitForSelector('.wpg');
  await page.waitForTimeout(200);
  const rp = await page.evaluate(() => ({ hash: location.hash, now: document.querySelector('.wt-hero').dataset.now, st: document.getElementById('wt-st').textContent }));
  ok(rp.hash === '#/watch' && rp.now === `replay:${rid}` && rp.st.includes(`GET /api/matches/${rid}/replay`), `Replay opens Watch with ${rid} replaying, naming its request: "${rp.st}"`);
  await page.goto(`${PAGE}?owner=nova&theme=light#/results`);
  await page.waitForSelector('.rs');
  ok(await page.evaluate(() => [...document.querySelectorAll('#history tbody tr')].every((r) => !!r.querySelector('.lnk') === !r.querySelector('.act .mut'))), 'a match without a kept replay or log shows a dash, not a dead link');
  // The "Settling" explainer opens with the keyboard.
  await page.focus('.rs-why summary');
  await page.keyboard.press('Enter');
  ok(await page.evaluate(() => document.querySelector('.rs-why').open && /give or take \d+ points/.test(document.querySelector('.rs-why p').textContent)), 'the rating\'s explainer opens with Enter and says the ± in words');
  await page.$eval('#history', (e) => e.scrollIntoView({ block: 'start' }));
  await page.click('[data-filter="loss"]');
  await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, 'flow-filter-lost.jpg') });
  await page.click('[data-filter="all"]');
  // Focus rings: tab through the page.
  await page.goto(`${PAGE}?owner=nova&theme=light#/results`);
  await page.waitForSelector('.rs');
  await page.evaluate(() => { const h = document.querySelector('.rs-hero'); h.tabIndex = -1; h.focus(); });
  await page.keyboard.press('Tab');
  const noRing = [];
  let stops = 0;
  for (let i = 0; i < 40; i++) {
    const r = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.closest('.rs')) return null; const s = getComputedStyle(e); return { t: (e.textContent || '').trim().slice(0, 24), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
    if (r) { stops++; if (!r.ring) noRing.push(r.t); }
    await page.keyboard.press('Tab');
  }
  ok(noRing.length === 0 && stops > 10, `every focus stop on the page shows a 2 px ring (${noRing.join(', ') || `${stops} stops`})`);
  ok(errs.length === 0, `no script errors in the flows ${errs.join(' | ')}`);
  await page.close();
}

await browser.close();
say(`\n${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
process.exit(fail ? 1 : 0);
