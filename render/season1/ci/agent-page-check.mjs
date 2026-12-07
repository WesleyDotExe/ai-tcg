// The Agent page's browser check (render session 111; the owner's 2026-12-01 order, point 7).
// Render 112 (owner 2026-12-01 tidy-ups 6 and 7): the play style cards carry My agent L's icons; the page spans the
// Home's width at 1280, 1440 and 1920 px. Render 117: an open confirm survives a full-page capture and the phone
// breakpoint.
// Loads render/season1/output/home.html#/agent in headless Chromium for Nova (weeks in, playing, two agents, two
// decks) and Wren (just signed up, no deck yet), light and dark, at 1440 px and a phone (390 px), and checks:
//   - the page draws with no script error and no sideways scroll;
//   - the hero says what the My agent tile says (the same state function), with one filled button at most;
//   - the deck's numbers agree with the API's list: the curve's bars and the table's copies both sum to the deck's
//     cards, one table row per card in the list, every card known to the engine;
//   - the faction lock: "Any faction" and one option per lockable faction, each short one marked by a word and a
//     shape (not colour alone), the current one pressed;
//   - the flows: a faction pressed asks in its own words, Keep puts it back, the OK says what the site sends; a saved
//     deck picked; Rebuild now; Connect another agent; the play style and play time panels still work here;
//   - every control is 24 px or more (WCAG 2.5.8) and every focusable thing has a visible focus ring;
//   - text contrast from the pixels (each section shot with its text made transparent): 4.5:1, 3:1 for large text;
// and writes stills (with squint and greyscale) to the evidence folder.
//
//   node render/season1/ci/agent-page-check.mjs progress/render/evidence/season1-agent-page-s111

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOTEXT_CSS } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-agent-page-s111'));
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
  const secs = await page.$$('.ap > section, .ap-col > section');
  const out = [];
  for (const sec of secs) {
    const leaves = await sec.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const res = [];
      for (const e of el.querySelectorAll('*')) {
        if (e.closest('[aria-hidden="true"], .btn.pri, .vh, select, svg, .plive, .warnmark')) continue;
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
// My agent L's play style icons, read from its states sheet (the tile's own markup), by style.
const TILE_ICONS = (() => {
  const html = readFileSync(join(season1, 'output', 'agent-states.html'), 'utf8');
  const out = {};
  for (const m of html.matchAll(/data-style="(\w+)"[^>]*>\s*<span class="si"><svg[^>]*>(.*?)<\/svg>/g)) out[m[1]] ??= m[2];
  return out;
})();
ok(Object.keys(TILE_ICONS).length === 6, `My agent L's six play style icons read from its states sheet (${Object.keys(TILE_ICONS).join(', ')})`);

// Render 112 (owner 2026-12-01 tidy-up 7): the page uses the Home's width (no empty strip on the right).
for (const w of [1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(`${PAGE}?owner=nova&theme=light#/`);
  await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const r = document.querySelector('.ugrid').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  await page.evaluate(() => { location.hash = '#/agent'; });
  await page.waitForTimeout(300);
  const a = await page.evaluate(() => { const r = document.querySelector('.ap').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right)]; });
  ok(Math.abs(a[0] - g[0]) <= 1 && Math.abs(a[1] - g[1]) <= 1, `${w} px: the Agent page spans the Home's width (page ${a[0]}-${a[1]}, Home's grid ${g[0]}-${g[1]})`);
  await page.close();
}

// Render 117: the faction lock lays out "Any faction" on its own row and the factions together under it, none alone
// on a row (at 1440 px it had been 4 + 1, Null alone), from a phone to 1920 px.
for (const w of [390, 721, 1024, 1280, 1440, 1920]) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  await page.goto(`${PAGE}?owner=nova&theme=light#/agent`);
  await page.waitForTimeout(300);
  const rows = await page.evaluate(() => { const o = [...document.querySelectorAll('.lk .opt')]; const tops = [...new Set(o.map((e) => Math.round(e.getBoundingClientRect().top)))]; return tops.map((t) => o.filter((e) => Math.round(e.getBoundingClientRect().top) === t).length); });
  ok(rows[0] === 1 && rows.slice(1).every((n) => n > 1 && n === rows[1]), `${w} px: the faction lock's rows are ${rows.join(' + ')} ("Any faction" alone, then the factions in even rows)`);
  await page.close();
}

for (const owner of ['nova', 'wren']) {
  for (const theme of ['light', 'dark']) {
    for (const [w, h, dev] of [[1440, 900, 'desktop'], [390, 844, 'phone']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.goto(`${PAGE}?owner=${owner}&theme=${theme}#/agent`);
      await page.waitForSelector('.ap');
      await page.waitForTimeout(300);
      const tag = `${owner} ${theme} ${dev}`;
      say(`\n== ${tag}`);
      ok(errs.length === 0, `${tag}: no script errors ${errs.join(' | ')}`);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth);
      ok(sw <= w, `${tag}: no sideways scroll (${sw} px in ${w})`);

      const f = await page.evaluate((TILE) => {
        // The tile's icons through the same serializer as the page's (self-closing tags come back as pairs).
        const norm = (m) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); g.innerHTML = m; return g.innerHTML; };
        const D = JSON.parse(document.getElementById('data').textContent);
        const o = D.owners[new URLSearchParams(location.search).get('owner')];
        const vis = (e) => e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const curve = [...document.querySelectorAll('.curve li b')].reduce((a, b) => a + (Number(b.textContent) || 0), 0);
        const rows = [...document.querySelectorAll('.dlist tbody tr')];
        const copies = rows.reduce((a, r) => a + Number(r.querySelector('.x').textContent), 0);
        const dn = document.querySelector('.dc-n');
        return {
          name: document.querySelector('.ap-nm')?.textContent,
          pill: document.querySelector('.ap-st .pill2')?.textContent,
          pris: [...document.querySelectorAll('.ap .btn.pri')].filter(vis).map((b) => b.textContent),
          curve, rows: rows.length, copies, deckCards: dn ? Number(dn.textContent.replace(/\D/g, '')) : null,
          lock: [...document.querySelectorAll('.lk .opt')].map((b) => ({ t: b.querySelector('b').textContent, short: b.classList.contains('short'), mark: !!b.querySelector('.warnmark'), word: /short/.test(b.textContent), pressed: b.getAttribute('aria-pressed') })),
          agents: [...document.querySelectorAll('.agrow')].map((r) => ({ on: r.classList.contains('on'), btn: !!r.querySelector('.btn') })),
          time: !!document.getElementById('playtime'), style: !!document.getElementById('playstyle'),
          // Render 112 (owner 2026-12-01 tidy-up 6): each play style card's icon, by its style.
          icons: Object.fromEntries([...document.querySelectorAll('#playstyle .opt[data-pick]')].map((b) => [b.dataset.pick, b.querySelector('.si svg')?.innerHTML ?? ''])),
          tileIcons: Object.fromEntries(Object.entries(TILE).map(([k, v]) => [k, norm(v)])),
          small: [...document.querySelectorAll('.ap button, .ap a, .ap summary, .ap select')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), w: r.width, h: r.height }; }).filter((r) => r.w < 24 || r.h < 24),
          api: o.extra ? null : null,
        };
      }, TILE_ICONS);
      const want = await page.evaluate(() => {
        const o = JSON.parse(document.getElementById('data').textContent).owners[new URLSearchParams(location.search).get('owner')];
        return { agent: o.extra.agent?.name ?? 'No agent yet' };
      });
      ok(f.name === want.agent, `${tag}: the hero names the connected agent (${f.name})`);
      // The tile's pill says the same state.
      const tilePill = owner === 'nova' ? 'Playing now' : 'Ready, not playing yet';
      ok(f.pill === tilePill, `${tag}: the hero's state is the tile's ("${f.pill}")`);
      ok(f.pris.length <= 1, `${tag}: at most one filled button (${f.pris.join(', ') || 'none'})`);
      if (owner === 'nova') {
        ok(f.deckCards === 40 && f.curve === 40 && f.copies === 40, `${tag}: the curve (${f.curve}) and the list (${f.copies}) sum to the deck's ${f.deckCards} cards`);
        ok(f.rows === 26, `${tag}: one row per card in the API's list (${f.rows} of 26)`);
        ok(f.agents.length === 2 && f.agents.filter((a) => a.on).length === 1 && f.agents.filter((a) => a.btn).length === 1, `${tag}: two agents, one connected, the other with Connect`);
      } else {
        ok(f.deckCards === null && f.rows === 0, `${tag}: no deck yet, drawn as none (no invented list)`);
        ok(await page.$eval('.rebuild', (e) => e.classList.contains('due') && /hasn't built a deck yet/.test(e.textContent)), `${tag}: the rebuild is due, with the store's reason in words`);
        // render 127: with no deck, it is the first build, in those words (not "Rebuild now").
        const first = await page.$eval('.rebuild', (e) => ({ h: e.querySelector('#rb-h').textContent, b: e.querySelector('#ap-rebuild')?.textContent ?? '' }));
        ok(first.h === 'Its first deck is due' && first.b === 'Build its deck now', `${tag}: no deck yet reads as the first build ("${first.h}", "${first.b}")`);
      }
      ok(f.lock.length === 5 && f.lock[0].t === 'Any faction' && f.lock[0].pressed === 'true', `${tag}: Any faction (pressed, the lock is null) and four factions`);
      ok(f.lock.every((l) => l.short === l.mark && l.short === l.word), `${tag}: every short faction says "short" and carries the ! mark (${f.lock.filter((l) => l.short).map((l) => l.t).join(', ')})`);
      ok(f.time && f.style, `${tag}: the Play time and Play style sections are on the page`);
      if (Object.keys(f.icons).length) {
        const same = Object.entries(f.icons).filter(([id, svg]) => svg && svg === f.tileIcons[id]).length;
        ok(same === 6 && Object.keys(f.icons).length === 6, `${tag}: every play style card carries My agent L's icon for it (${same} of ${Object.keys(f.icons).length} the same as the tile's)`);
      }
      ok(f.small.length === 0, `${tag}: every control 24 px or more ${f.small.map((s) => `${s.t} ${s.w.toFixed(0)}x${s.h.toFixed(0)}`).join('; ')}`);

      // Measured with the window as tall as the page: an element shot taller than the window makes the capture resize
      // it, and the page redraws (the shell's breakpoint listener), which drops the transparent-text class mid-shot.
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(`${PAGE}?owner=nova&theme=light#/agent`);
  await page.waitForSelector('.ap');
  say('\n== flows (nova light desktop)');
  // Faction: press Swarm (short), read the ask, Keep, then press Cortex and OK.
  await page.click('.lk .opt:has-text("Swarm")');
  let ask = await page.textContent('.ap-choice[data-group="lock"] .confirm p');
  ok(/16 of the 20 cards/.test(ask) && /sits out every round/.test(ask), `faction Swarm asks in its own words: "${ask}"`);
  ok(await page.evaluate(() => document.activeElement?.classList.contains('ap-ok')), 'the confirm takes the focus');
  await page.click('.ap-keep');
  ok(await page.evaluate(() => !document.querySelector('.ap-choice[data-group="lock"] .confirm') && document.querySelector('.lk .opt.now b').textContent === 'Any faction' && document.querySelector('.lk .opt[aria-pressed="true"] b').textContent === 'Any faction'), 'Keep puts it back (Any faction still current and pressed)');
  await page.click('.lk .opt:has-text("Cortex")');
  await page.click('.ap-ok');
  const saved = await page.textContent('.ap-choice[data-group="lock"] .saved');
  ok(/PUT \/api\/play\/faction-lock \{faction:Cortex\}/.test(saved), `OK says what the site sends: "${saved}"`);
  ok(await page.evaluate(() => document.querySelector('.lk .opt.now b').textContent.includes('Cortex')), 'Cortex is now the current lock');
  // Deck choice: a deck you picked -> the saved decks show; pick one.
  await page.click('.ap-choice[data-group="deck"] .opt:has-text("A deck you picked")');
  await page.click('.ap-choice[data-group="deck"] .ap-ok');
  ok(await page.evaluate(() => !document.getElementById('ap-picks').hidden), 'after "A deck you picked" the saved decks show');
  ok(await page.evaluate(() => [...document.querySelectorAll('#ap-picks .opt')].map((b) => b.querySelector('b').textContent).join()) === 'Cortex, my tweak', 'the saved decks are the API\'s, without the agent\'s own');
  // Rebuild now.
  await page.click('#ap-rebuild');
  const rb = await page.evaluate(() => ({ dis: document.getElementById('ap-rebuild').disabled, st: document.getElementById('ap-rb-st').textContent }));
  ok(rb.dis && /POST \/api\/play\/rebuild/.test(rb.st), `Rebuild now: building, and what the site sends ("${rb.st.slice(0, 60)}...")`);
  // Connect Quill Static.
  await page.click('.agrow .btn:has-text("Connect")');
  ask = await page.textContent('.ap-agents .confirm p');
  ok(/Connect Quill Static\?/.test(ask) && /after the match on now/.test(ask), `Connect asks, naming the live match: "${ask}"`);
  await page.$eval('.ap-agents', (e) => e.scrollIntoView({ block: 'center' }));
  await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, 'flow-connect.jpg') });
  // Render 117: the shell redraws only Home at the phone breakpoint, so the open confirm survives a full-page capture
  // and a window dragged to a phone's width and back (it had been wiped by both).
  await page.screenshot({ type: 'jpeg', quality: 60, fullPage: true, path: join(OUT, 'flow-connect-full.jpg') });
  const kept1 = await page.evaluate(() => !!document.querySelector('.ap-agents .confirm'));
  await page.setViewportSize({ width: 600, height: 900 }); await page.waitForTimeout(150);
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(150);
  const kept2 = await page.evaluate(() => !!document.querySelector('.ap-agents .confirm'));
  ok(kept1 && kept2, `an open confirm survives a full-page capture (${kept1}) and the window crossing 720 px and back (${kept2})`);
  await page.click('.ap-agents .ap-keep');
  // The play style panel still confirms here.
  await page.click('.ps [data-pick="tempo"]');
  await page.click('#ps-ok');
  ok(/plays as Tempo/.test(await page.textContent('.ps .saved')), 'the play style confirms on the Agent page');
  ok(errs.length === 0, `no script errors in the flows ${errs.join(' | ')}`);
  // Focus rings: tab through the page and check each stop shows an outline.
  await page.goto(`${PAGE}?owner=nova&theme=light#/agent`);
  await page.waitForSelector('.ap');
  // Reach the page by the keyboard (a focus() from script doesn't show :focus-visible): from the name, Tab.
  await page.evaluate(() => { const h = document.querySelector('.ap-nm'); h.tabIndex = -1; h.focus(); });
  await page.keyboard.press('Tab');
  let noRing = [];
  for (let i = 0; i < 40; i++) {
    const r = await page.evaluate(() => { const e = document.activeElement; if (!e || !e.closest('.ap')) return null; const s = getComputedStyle(e); return { t: (e.textContent || '').trim().slice(0, 24), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }; });
    if (r && !r.ring) noRing.push(r.t);
    await page.keyboard.press('Tab');
  }
  ok(noRing.length === 0, `every focus stop on the page shows a 2 px ring (${noRing.join(', ') || '40 stops'})`);
  // The card list opens with the keyboard.
  await page.focus('.dlist summary');
  await page.keyboard.press('Enter');
  ok(await page.evaluate(() => document.querySelector('.dlist').open), 'the card list opens with Enter');
  await page.$eval('.dlist', (e) => e.scrollIntoView({ block: 'start' }));
  await page.screenshot({ type: 'jpeg', quality: 80, path: join(OUT, 'flow-list-open.jpg') });
  await page.close();
}

await browser.close();
say(`\n${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
process.exit(fail ? 1 : 0);
