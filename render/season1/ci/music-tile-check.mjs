// The optional Music tile on the Season 1 Home (render session 120; MUSIC.md "The sizes"; the owner's approval of the
// spec, call 1: optional, added with Edit board) and the loop maker's frosted case (owner 2026-12-02, render 119 call
// 5), checked in headless Chromium. It measures, never assumes:
//   - load, light and dark: no page errors, no outside requests, no AudioContext until a press; the tile is not on
//     the default board; Edit board shows "Add a tile" with "+ Music"; Add puts it on the board at M (focus on its M
//     size button) in the lane with the least on it; S / M / L resize it; Remove takes it off (focus back on "+ Music");
//   - fit at 1440, 1280 and 1024 px, S / M / L, Nova and Wren, both themes: everything inside the tile's box, nothing
//     sideways, no text under 11 px, every button 24 px or more (the keys 20 px, 24 px apart: WCAG 2.5.8's spacing);
//     the whole bar (96 keys) where it fits, else half a bar (48) with the Steps 1–8 / 9–16 switch;
//   - what it does (Nova at L): Play plays what the site plays (one AudioContext), Pause stops it and is remembered;
//     a key tapped is tried, not saved: the playing loop changes at once without a restart, the stored slot doesn't;
//     the tempo nudge and the groove the same; Undo tries puts the loop back; the grid is one tab stop with the arrow
//     keys, Space toggles; the choices are one radio group and a pick changes what plays (and drops the tries); "Keep
//     it in the loop maker" opens the maker on the tries, unsaved; a new owner (Wren) sees Lobby and how to make a loop;
//   - a phone (390 px) shows the tile's S face;
//   - contrast from the pixels, both themes: every text line 4.5:1 or more (ci/contrast.mjs); an off key's outline 3:1
//     or more on the tile's glass; an on key 3:1 or more against an off one;
//   - the loop maker's case over the Home at 1440 px: its glass more opaque and blurred, and how busy the case reads
//     (the luminance spread of a band of bare case), against main's page when one is given (MAIN_PAGE=path).
// Stills: progress/render/evidence/season1-music-tile-s120/.
//   node render/season1/ci/music-tile-check.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOTEXT_CSS, contrast } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = join(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-music-tile-s120'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;
const MAIN_PAGE = process.env.MAIN_PAGE ? pathToFileURL(resolve(process.env.MAIN_PAGE)).href : null;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.mjs'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}

const lines = [];
let pass = 0, fail = 0;
const ok = (cond, what) => { (cond ? pass++ : fail++); lines.push(`${cond ? 'PASS' : 'FAIL'}  ${what}`); };
const note = (s) => lines.push(`      ${s}`);

const chromium = await loadPlaywright();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function open({ width = 1440, height = 1100, theme = 'light', owner = 'nova', url = PAGE, isMobile = false, hasTouch = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__audio = 0;
    for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) { const C = window[k]; window[k] = function (...a) { window.__audio++; return new C(...a); }; window[k].prototype = C.prototype; }
  });
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.goto(`${url}?theme=${theme}&owner=${owner}`);
  await page.waitForFunction(() => window.S1_MUSIC && document.getElementById('grid'));
  await page.addStyleTag({ content: NOTEXT_CSS });
  await page.waitForTimeout(150);
  return { ctx, page, errors, outside };
}
const st = (page) => page.evaluate(() => window.S1_MUSIC.state());
const shot = (el, name) => el.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 84 });
const TILE = '.tile[data-tile="music"]';
// Edit board, Add Music, the size, Done (the owner's own way onto the board).
async function addMusic(page, size = 'M') {
  await page.click('#edit');
  await page.click('[data-add="music"]');
  if (size !== 'M') await page.click(`${TILE} [data-sz="${size}"]`);
  await page.click('#edit');
  await page.waitForTimeout(120);
}

/* ---------------------------------------------------------------- load, Add and Remove */
for (const theme of ['light', 'dark']) {
  const { ctx, page, errors, outside } = await open({ theme });
  ok(await page.$(TILE) === null, `${theme}: Music is not on the default board`);
  ok(await page.evaluate(() => window.__audio) === 0, `${theme}: no AudioContext at load (nothing plays by itself)`);
  await page.click('#edit');
  const tray = await page.$eval('.addt', (e) => ({ h: e.querySelector('h2').textContent, b: [...e.querySelectorAll('[data-add]')].map((b) => b.textContent) }));
  ok(tray.h === 'Add a tile' && tray.b.join() === '+ Music', `${theme}: Edit board shows "Add a tile" with "+ Music" (${JSON.stringify(tray.b)})`);
  if (theme === 'light') await shot(page.locator('main'), 'edit-add-tray-1440.jpg');
  await page.click('[data-add="music"]');
  const added = await page.evaluate((T) => { const t = document.querySelector(T); const a = document.activeElement; return { size: t && t.dataset.size, lane: t && t.dataset.lane, focus: a && a.dataset.sz, inTile: !!(a && a.closest(T)), tray: [...document.querySelectorAll('[data-add]')].length, line: document.querySelector('.addt .sub')?.textContent }; }, TILE);
  ok(added.size === 'M' && added.focus === 'M' && added.inTile, `${theme}: Add puts Music on the board at M, focus on its M size button (lane ${added.lane})`);
  ok(added.tray === 0 && /Every tile is on your board/.test(added.line ?? ''), `${theme}: the tray then says every tile is on the board`);
  const rm = await page.$eval(`${TILE} [data-rm]`, (b) => b.getAttribute('aria-label'));
  ok(rm === 'Remove Music from Home', `${theme}: Music's edit bar has Remove ("${rm}"); the default tiles have none (${await page.$$eval('[data-rm]', (x) => x.length)} on the board)`);
  for (const s of ['S', 'L', 'M']) {
    await page.click(`${TILE} [data-sz="${s}"]`);
    ok(await page.$eval(TILE, (t) => t.dataset.size) === s, `${theme}: Edit board resizes it to ${s}`);
  }
  if (theme === 'light') await shot(page.locator('main'), 'edit-music-added-1440.jpg');
  await page.click(`${TILE} [data-rm]`);
  const gone = await page.evaluate((T) => ({ tile: !!document.querySelector(T), focus: document.activeElement?.dataset.add }), TILE);
  ok(!gone.tile && gone.focus === 'music', `${theme}: Remove takes it off Home, focus back on "+ Music"`);
  await page.click('[data-add="music"]'); await page.click('#edit');
  ok(await page.$(TILE) !== null && await page.$('.addt') === null, `${theme}: Done keeps it on the board and closes the tray`);
  ok(errors.length === 0, `${theme}: no page errors${errors.length ? ' — ' + errors.join(' | ') : ''}`);
  ok(outside.length === 0, `${theme}: no outside requests${outside.length ? ' — ' + outside.join(', ') : ''}`);
  await ctx.close();
}

/* ---------------------------------------------------------------- fit */
const fitRows = [];
for (const width of [1440, 1280, 1024]) for (const owner of ['nova', 'wren']) for (const theme of ['light', 'dark']) {
  const { ctx, page } = await open({ width, owner, theme });
  await addMusic(page, 'M');
  for (const size of ['S', 'M', 'L']) {
    await page.click('#edit'); await page.click(`${TILE} [data-sz="${size}"]`); await page.click('#edit');
    await page.waitForTimeout(80);
    const f = await page.evaluate((T) => {
      const t = document.querySelector(T), r = t.getBoundingClientRect();
      const out = [], small = [], tiny = [];
      for (const e of t.querySelectorAll('*')) {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        if (!q.width || s.display === 'none' || s.visibility === 'hidden' || e.closest('[hidden], .q, .edit')) continue;
        if (q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1) out.push(e.className || e.tagName);
        if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(s.fontSize) < 11) small.push(e.textContent.trim().slice(0, 20));
        // The header's "?" and arrow are the Home's shared tile header, the same on every tile (the grid check's).
        if (e.matches('button') && !e.classList.contains('mt-k') && !e.matches('header .qb, header .open') && (q.height < 23.5 || q.width < 23.5)) tiny.push(`${e.textContent.trim() || e.getAttribute('aria-label')} ${q.width.toFixed(0)}x${q.height.toFixed(0)}`);
      }
      const keys = [...t.querySelectorAll('.mt-k')].map((k) => k.getBoundingClientRect());
      const row = keys.filter((k) => Math.abs(k.top - (keys[0]?.top ?? 0)) < 1);
      const pitchX = row.length > 1 ? Math.min(...row.slice(1).map((k, i) => k.left - row[i].left)) : null;
      const col = keys.filter((k) => Math.abs(k.left - (keys[0]?.left ?? 0)) < 1);
      const pitchY = col.length > 1 ? Math.min(...col.slice(1).map((k, i) => k.top - col[i].top)) : null;
      const body = t.querySelector('[data-mt-body]');
      return { w: Math.round(r.width), h: Math.round(r.height), out, small, tiny, keys: keys.length, keyW: keys[0] ? Math.round(keys[0].width) : null, pitchX, pitchY, half: !!t.querySelector('.mt-half'), sideways: body.scrollWidth > body.clientWidth + 1, lowest: Math.round(Math.max(...[...body.querySelectorAll('*')].map((e) => e.getBoundingClientRect().bottom)) - r.top) };
    }, TILE);
    const tag = `${width} ${owner} ${theme} ${size}`;
    const fits = f.out.length === 0 && !f.sideways;
    const keysOk = size !== 'L' || ((f.keys === 96 && !f.half) || (f.keys === 48 && f.half)) && f.keyW === 20 && f.pitchX >= 24 && f.pitchY >= 24;
    fitRows.push(`${tag.padEnd(24)} ${f.w}x${f.h}  content to ${f.lowest}px  ${size === 'L' ? `keys ${f.keys}${f.half ? ' (half bar)' : ''} ${f.keyW}px, ${f.pitchX}/${f.pitchY}px apart` : ''}${f.out.length ? '  OUT: ' + f.out.slice(0, 3).join(', ') : ''}`);
    ok(fits && f.small.length === 0 && f.tiny.length === 0 && keysOk, `fit ${tag}: inside its ${f.w}x${f.h} box, nothing sideways, no text under 11 px, buttons 24 px or more${size === 'L' ? `, ${f.keys} keys of 20 px ${f.pitchX} px apart` : ''}${f.out.length ? ' — out: ' + f.out.join(', ') : ''}${f.small.length ? ' — small: ' + f.small.join(', ') : ''}${f.tiny.length ? ' — tiny: ' + f.tiny.join(', ') : ''}`);
    if (width === 1440 && theme === 'light' || width === 1440 && owner === 'nova') await shot(page.locator(TILE), `tile-${size}-${owner}-${theme}-1440.jpg`);
    if (width === 1280 && size === 'L' && theme === 'light') await shot(page.locator(TILE), `tile-L-${owner}-light-1280-half.jpg`);
  }
  await ctx.close();
}
writeFileSync(join(OUT, 'fit.txt'), `The Music tile's fit (render session 120): width, owner, theme, size; the tile's box; how far down its content goes\n${fitRows.join('\n')}\n`);

/* ---------------------------------------------------------------- what it does (Nova at L) */
{
  const { ctx, page, errors } = await open({});
  await addMusic(page, 'L');
  const head = await page.$eval(`${TILE} .mt-nm`, (e) => e.textContent);
  ok(head === 'Night shift', `the headline says what plays ("${head}")`);
  // Music that is on starts on the first press anywhere (Edit board here), as Season 0's does; the tile follows.
  let s = await st(page);
  ok(s.site.playing && await page.$eval(`${TILE} [data-mt="play"]`, (b) => b.textContent) === 'Pause', 'the first press (Edit board) started the music that is on; the tile says Pause');
  await page.click(`${TILE} [data-mt="play"]`);
  s = await st(page);
  ok(!s.site.playing && await page.$eval(`${TILE} [data-mt="play"]`, (b) => b.textContent) === 'Play' && /off/.test(await page.$eval(`${TILE} .mt-nt .sub`, (e) => e.textContent)), 'Pause stops it; the tile says Play and "off"');
  await page.click(`${TILE} [data-mt="play"]`);
  s = await st(page);
  ok(s.site.playing && await page.evaluate(() => window.__audio) === 1 && await page.$eval(`${TILE} [data-mt="play"]`, (b) => b.textContent) === 'Pause', 'Play plays what the site plays again (one AudioContext in all)');
  const plays0 = await page.evaluate(() => LOOPS.stats().plays);
  const stored0 = await page.evaluate(() => JSON.parse(localStorage.getItem('ai-tcg.s1.music.nova') || 'null'));
  const k = `${TILE} [data-mt-row="kick"][data-mt-step="2"]`;
  const before = await page.$eval(k, (b) => b.getAttribute('aria-pressed'));
  await page.click(k);
  s = await st(page);
  const after = await page.$eval(k, (b) => b.getAttribute('aria-pressed'));
  ok(before !== after && s.site.tried && s.site.loop.drums.kick !== s.site.base.drums.kick, `a key tapped is tried: Kick step 3 ${before} -> ${after}; the playing loop's kick ${s.site.base.drums.kick} -> ${s.site.loop.drums.kick}`);
  ok(await page.evaluate(() => LOOPS.stats().plays) === plays0 && s.site.playing, 'the change plays at once, without restarting the loop');
  const stored1 = await page.evaluate(() => JSON.parse(localStorage.getItem('ai-tcg.s1.music.nova') || 'null'));
  const slotSame = JSON.stringify(stored1?.slots?.[0] ?? null) === JSON.stringify(stored0?.slots?.[0] ?? null) && s.slots[0].name === 'Night shift';
  ok(slotSame, `the slot is not saved over (the store's slot 1 unchanged${stored1 ? '' : '; nothing stored'})`);
  ok(await page.$eval(`${TILE} .mt-tag`, (e) => e.textContent) === 'tried' && /Tried, not saved/.test(await page.$eval(`${TILE} .mt-tl`, (e) => e.textContent)), 'the headline is marked "tried" and the line says "Tried, not saved."');
  await page.click(`${TILE} [data-mt-tempo="1"]`);
  await page.click(`${TILE} [data-mt-swing="heavy"]`);
  s = await st(page);
  ok(s.site.loop.bpm === s.site.base.bpm + 4 && s.site.loop.swing === 'heavy' && new RegExp(`^${s.site.base.bpm + 4} BPM$`).test(await page.$eval(`${TILE} .mt-tempo b`, (e) => e.textContent)), `the tempo nudge (+4 to ${s.site.loop.bpm}) and the groove (Heavy) are tried too`);
  await shot(page.locator(TILE), 'tile-L-nova-tried-playing.jpg');
  await page.click(`${TILE} [data-mt="reset"]`);
  s = await st(page);
  ok(!s.site.tried && JSON.stringify(s.site.loop) === JSON.stringify(s.site.base) && await page.$(`${TILE} .mt-tag`) === null, 'Undo tries puts the loop back as it is saved');
  // The grid's keys: one tab stop, the arrows, Space.
  const stops = await page.$$eval(`${TILE} .mt-k`, (ks) => ks.filter((x) => x.tabIndex === 0).length);
  ok(stops === 1, `the grid is one tab stop (${stops})`);
  await page.focus(`${TILE} .mt-k[tabindex="0"]`);
  const from = await page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
  const at = await page.evaluate(() => ({ r: document.activeElement.dataset.mtRow, s: document.activeElement.dataset.mtStep, name: document.activeElement.getAttribute('aria-label') }));
  ok(from === 'Kick, step 3' && at.name === 'Snare, step 4', `the tab stop stays on the last key used ("${from}"); the arrow keys move across and down ("${at.name}")`);
  const p0 = await page.evaluate(() => document.activeElement.getAttribute('aria-pressed'));
  await page.keyboard.press('Space');
  const p1 = await page.evaluate(() => ({ p: document.activeElement.getAttribute('aria-pressed'), name: document.activeElement.getAttribute('aria-label') }));
  ok(p1.p !== p0 && p1.name === 'Snare, step 4' && (await st(page)).site.tried, `Space toggles it and focus stays on it (${p0} -> ${p1.p})`);
  // The choices: one radio group; a pick changes what plays and drops the tries.
  const chips = await page.$$eval(`${TILE} .mt-cs [role="radio"]`, (els) => els.map((e) => `${e.textContent}${e.getAttribute('aria-checked') === 'true' ? '*' : ''}`));
  ok(chips.join('|') === 'Lobby|1Night shift*|2Victory lap|4Rain on glass', `M and L's choices: Lobby and the saved slots, empty slots not drawn (${chips.join(', ')})`);
  await page.focus(`${TILE} .mt-cs [aria-checked="true"]`);
  await page.keyboard.press('ArrowRight');
  s = await st(page);
  const f2 = await page.evaluate(() => document.activeElement.textContent);
  ok(s.source === 'slot:2' && s.site.playing && s.site.name === 'Victory lap' && !s.site.tried && f2 === '2Victory lap', `an arrow key picks the next choice: Victory lap plays, the tries dropped, focus kept (${s.source})`);
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('ai-tcg.s1.music.nova')).source) === 'slot:2', 'the pick is kept in the store (as the panel\'s is)');
  // "Keep it in the loop maker".
  await page.click(`${TILE} [data-mt-row="hat"][data-mt-step="3"]`);
  const tried = (await st(page)).site.loop;
  ok(await page.$eval(`${TILE} .mt-open`, (b) => b.textContent) === 'Keep it in the loop maker', 'with tries, the button reads "Keep it in the loop maker"');
  await page.click(`${TILE} .mt-open`);
  s = await st(page);
  ok(s.maker.open && s.maker.dirty && s.maker.slot === 2 && JSON.stringify(s.maker.loop.drums) === JSON.stringify(tried.drums), `the loop maker opens on the tries, unsaved, on slot 2 (${await page.$eval('[data-scr="name"]', (e) => e.textContent)})`);
  await page.keyboard.press('Escape');
  ok(!(await st(page)).maker.open, 'Escape closes the loop maker');
  await page.click(`${TILE} [data-mt="play"]`);
  s = await st(page);
  ok(!s.site.playing && s.pref.muted, 'Pause stops it and is remembered as music off');
  ok(errors.length === 0, `no page errors in the run${errors.length ? ' — ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

/* ---------------------------------------------------------------- a new owner, a phone */
{
  const { ctx, page } = await open({ owner: 'wren' });
  await addMusic(page, 'L');
  const w = await page.evaluate((T) => { const t = document.querySelector(T); return { head: t.querySelector('.mt-nm').textContent, sub: t.querySelector('.mt-nt .sub').textContent, chips: [...t.querySelectorAll('.mt-cs [role="radio"]')].map((e) => e.textContent + (e.getAttribute('aria-checked') === 'true' ? '*' : '')), hint: t.querySelector('.mt-hint')?.textContent }; }, TILE);
  ok(w.head === 'Lobby' && /^The site's own music/.test(w.sub) && w.chips.join() === 'Lobby*' && /^No loops yet: make one in the loop maker\.$/.test(w.hint ?? ''), `a new owner: Lobby (the site's own music), the one choice, and how to make a loop ("${w.hint}")`);
  await ctx.close();
}
{
  const { ctx, page } = await open({ width: 390, height: 844, isMobile: true, hasTouch: true });
  await addMusic(page, 'M'); // a phone's edit bar has no sizes to pick (every tile shows its S face there)
  const p = await page.evaluate((T) => { const t = document.querySelector(T); const r = t.getBoundingClientRect(); return { size: t.dataset.size, w: Math.round(r.width), keys: t.querySelectorAll('.mt-k').length, sideways: document.documentElement.scrollWidth > innerWidth }; }, TILE);
  ok(p.size === 'S' && p.keys === 0 && !p.sideways, `a phone shows the tile's S face (as every tile; ${p.w} px wide, nothing sideways)`);
  await page.locator(TILE).scrollIntoViewIfNeeded();
  await shot(page.locator(TILE), 'tile-phone-S.jpg');
  await ctx.close();
}

/* ---------------------------------------------------------------- contrast from the pixels */
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const theme of ['light', 'dark']) {
  const { ctx, page } = await open({ theme });
  await addMusic(page, 'L');
  await page.evaluate(() => document.activeElement.blur());
  for (const size of ['S', 'M', 'L']) {
    if (size !== 'L') { await page.click('#edit'); await page.click(`${TILE} [data-sz="${size}"]`); await page.click('#edit'); await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(80); }
    const c = await contrast(page, TILE);
    ok(c.worst >= 4.5, `${theme} ${size}: every text line 4.5:1 or more on the tile (lowest ${c.worst.toFixed(2)}:1, ${c.who}; ${c.perTile[0]?.lines} lines)`);
  }
  await page.click('#edit'); await page.click(`${TILE} [data-sz="L"]`); await page.click('#edit'); await page.evaluate(() => document.activeElement.blur());
  await page.locator(TILE).scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
  const png = (await page.screenshot()).toString('base64');
  const r = await page.evaluate(async ({ png, T }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = (x, y) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
    const mean = (x, y, w, h) => { const d = g.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data; const a = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } return a.map((v) => v / n); };
    const keys = [...document.querySelectorAll(T + ' .mt-k')];
    const on = keys.find((k) => k.getAttribute('aria-pressed') === 'true' && !k.classList.contains('beat'));
    const off = keys.find((k) => k.getAttribute('aria-pressed') === 'false' && !k.classList.contains('beat'));
    const face = (k) => { const q = k.getBoundingClientRect(); return mean(q.left + q.width * 0.3, q.top + q.height * 0.2, q.width * 0.4, q.height * 0.3); };
    const edge = (k) => { const q = k.getBoundingClientRect(); const out = []; for (let x = 0; x < 2; x++) for (let y = 0.35; y <= 0.65; y += 0.05) out.push(px(q.left + x, q.top + q.height * y)); return out; };
    const outside = (k) => { const q = k.getBoundingClientRect(); return mean(q.left - 3, q.top + q.height * 0.35, 2, q.height * 0.3); };
    return { on: face(on), off: face(off), offEdge: edge(off), offOut: outside(off) };
  }, { png, T: TILE });
  const cKey = ratio(r.on, r.off);
  const cEdge = Math.max(...r.offEdge.map((p) => ratio(p, r.offOut)));
  ok(cKey >= 3, `${theme}: an on key against an off key ${cKey.toFixed(2)}:1 (3:1 or more; the on key also carries a dark bar)`);
  ok(cEdge >= 3, `${theme}: an off key's outline on the tile's glass ${cEdge.toFixed(2)}:1 (3:1 or more)`);
  note(`${theme}: on ${r.on.map(Math.round)}, off ${r.off.map(Math.round)}, the glass beside ${r.offOut.map(Math.round)}`);
  // The design review's squint and greyscale stills (progress/render/design-review.md, Part A).
  const board = page.locator('#grid');
  await shot(board, `board-music-L-${theme}-1440.jpg`);
  await page.evaluate(() => { document.documentElement.style.filter = 'blur(7px)'; });
  await shot(board, `board-music-L-${theme}-squint.jpg`);
  await page.evaluate(() => { document.documentElement.style.filter = 'grayscale(1)'; });
  await shot(board, `board-music-L-${theme}-grey.jpg`);
  await ctx.close();
}

/* ---------------------------------------------------------------- the loop maker's case (owner 2026-12-02, call 5) */
async function caseRead(url, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`${url}?theme=${theme}&maker=1`);
  await page.waitForFunction(() => window.S1_MUSIC && window.S1_MUSIC.state().maker.open);
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(250);
  const css = await page.$eval('.lm', (e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, blur: s.backdropFilter || s.webkitBackdropFilter }; });
  const png = (await page.screenshot()).toString('base64');
  // A band of bare case: under the case's top edge, left of the close button, above the badge and the screen.
  const spread = await page.evaluate(async (png) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lm = document.querySelector('.lm').getBoundingClientRect(), x = document.querySelector('.lm-x').getBoundingClientRect();
    const top = Math.min(...[...document.querySelectorAll('.lm-case > *')].map((e) => e.getBoundingClientRect().top));
    const bx = lm.left + 40, bw = x.left - 30 - bx, by = lm.top + 10, bh = Math.max(4, top - 8 - by);
    const d = g.getImageData(Math.round(bx), Math.round(by), Math.round(bw), Math.round(bh)).data;
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = []; for (let i = 0; i < d.length; i += 4) L.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
    L.sort((a, b) => a - b);
    const m = L.reduce((a, b) => a + b, 0) / L.length, sd = Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length);
    return { sd, p5: L[Math.floor(L.length * 0.05)], p95: L[Math.floor(L.length * 0.95)], band: `${Math.round(bw)}x${Math.round(bh)} px` };
  }, png);
  if (url === PAGE) await page.screenshot({ path: join(OUT, `maker-case-${theme}-1440.jpg`), type: 'jpeg', quality: 84 });
  else await page.screenshot({ path: join(OUT, `maker-case-${theme}-1440-main.jpg`), type: 'jpeg', quality: 84 });
  await ctx.close();
  return { ...css, ...spread };
}
for (const theme of ['light', 'dark']) {
  const now = await caseRead(PAGE, theme);
  const alpha = Number((now.bg.match(/[\d.]+/g) ?? [])[3] ?? 1);
  const blur = Number((/blur\(([\d.]+)px\)/.exec(now.blur) ?? [])[1] ?? 0);
  ok(alpha >= 0.75 && blur >= 60, `${theme}: the case's glass is ${alpha.toFixed(2)} opaque with a ${blur} px blur (was about 0.6 and 34 px)`);
  note(`${theme}: the bare case band (${now.band}): luminance spread (sd) ${now.sd.toFixed(4)}, 5th-95th ${now.p5.toFixed(3)}-${now.p95.toFixed(3)}`);
  if (MAIN_PAGE) {
    const was = await caseRead(MAIN_PAGE, theme);
    ok(now.sd < was.sd, `${theme}: the case reads calmer than main's: luminance spread ${was.sd.toFixed(4)} -> ${now.sd.toFixed(4)} (main ${was.bg}, ${was.blur})`);
  }
}

await browser.close();
lines.unshift(`Music tile check (render session 120): ${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(fail ? 1 : 0);
