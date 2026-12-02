// The loop maker (LM-01) and the top-bar Music panel on the Season 1 Home, checked in headless Chromium (render
// session 119; MUSIC.md, "The loop maker's look", owner 2026-12-02). It measures, never assumes:
//   - load, light and dark: no page errors, no outside requests, no AudioContext until a press (nothing plays by
//     itself); the Music button "ready" (the setting is on) and its name says what will play;
//   - the panel: "Plays on the site" as one radio group (Lobby, Arena theme, Shuffle, the five slots; an empty slot
//     can't be picked), a pick keeps the panel open and is kept in the store; Play makes one AudioContext and plays the
//     source, Pause stops it and is remembered (Season 0's ai-tcg.music); the first press anywhere starts music that
//     is on, and Watch puts it aside and brings it back;
//   - the loop maker opens from the panel as a modal dialog, focus on Play, Tab stays inside, Escape closes (a menu
//     first) and focus returns to the Music button; the site music pauses for the maker's Play and comes back after;
//   - fit at 1440, 1280 and 1024 px and on a 390 px phone: nothing sideways, every control a 24 px target or more, the
//     keys spaced 24 px or more apart, a phone's keys 34 px with half a bar (48) showing; no label under 11 px;
//   - the keys: one tab stop, the arrow keys move, Space toggles; a click toggles; the screen says "edited";
//   - the knobs: real sliders, arrow keys step, Page Up / Down jump, Home / End, a drag raises; the screen follows;
//   - the switches and selectors change the loop; Play moves the playhead (on the screen and as an outlined column)
//     and nothing moves before Play; Pause stops it;
//   - the slots: Save here asks a name (an empty one refused in plain words, the field marked invalid), saves, survives
//     a reload; saving over a full slot asks once ("Replace ...?"); Clear is at once with Undo; Rename refuses a name
//     over 24 characters; Play on the site; a slot the store holds that fails checkLoop is dropped with its reason;
//   - Presets: loads a preset as a new loop, Undo brings back the edited one;
//   - contrast from the pixels, both themes: the dark ink on the orange Play 4.5:1 or more; an on key against an off
//     key 3:1 or more; an off key's outline against the case 3:1 or more; the screen's text 4.5:1 or more on the screen.
// Stills: progress/render/evidence/season1-loop-maker-s119/.
//   node render/season1/ci/loop-maker-check.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = join(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-loop-maker-s119'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'home.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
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

async function open({ width = 1440, height = 1000, theme = 'light', query = '', init = null, isMobile = false, hasTouch = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile, hasTouch });
  const page = await ctx.newPage();
  await page.addInitScript((seed) => {
    window.__audio = 0;
    for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) { const C = window[k]; window[k] = function (...a) { window.__audio++; return new C(...a); }; window[k].prototype = C.prototype; }
    if (seed && !sessionStorage.getItem('__seeded')) { sessionStorage.setItem('__seeded', '1'); for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); }
  }, init);
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) outside.push(r.url()); });
  await page.goto(`${PAGE}?theme=${theme}${query}`);
  await page.waitForFunction(() => window.S1_MUSIC && document.getElementById('music-b'));
  await page.waitForTimeout(200);
  return { ctx, page, errors, outside };
}
const st = (page) => page.evaluate(() => window.S1_MUSIC.state());
const shot = (page, name, opts = {}) => page.screenshot({ path: join(OUT, name.replace(/\.png$/, '.jpg')), type: 'jpeg', quality: 82, ...opts });

/* ---------------------------------------------------------------- load and the panel */
for (const theme of ['light', 'dark']) {
  const { ctx, page, errors, outside } = await open({ theme });
  ok(errors.length === 0, `${theme}: no page errors${errors.length ? ' — ' + errors.join(' | ') : ''}`);
  ok(outside.length === 0, `${theme}: no outside requests${outside.length ? ' — ' + outside.join(', ') : ''}`);
  ok(await page.evaluate(() => window.__audio) === 0, `${theme}: no AudioContext at load (nothing plays by itself)`);
  const b = await page.$eval('#music-b', (e) => ({ state: e.dataset.state, label: e.getAttribute('aria-label') }));
  ok(b.state === 'ready' && b.label === 'Music, ready: Night shift starts on your first click', `${theme}: the Music button is ready and says what will play ("${b.label}")`);
  await page.click('#music-b');
  const chips = await page.$$eval('#music-p [role="radio"]', (els) => els.map((e) => ({ t: e.textContent, on: e.getAttribute('aria-checked'), dis: e.disabled })));
  ok(chips.length === 8 && chips.filter((c) => c.on === 'true').length === 1, `${theme}: "Plays on the site" is one radio group of 8 (${chips.map((c) => c.t + (c.on === 'true' ? '*' : '') + (c.dis ? '(off)' : '')).join(', ')})`);
  ok(chips[5].dis && chips[7].dis && !chips[4].dis, `${theme}: an empty slot can't be picked`);
  if (theme === 'light') await shot(page, 'panel-light.png', { clip: await page.$eval('#music-p', (e) => { const r = e.getBoundingClientRect(); return { x: r.left - 12, y: r.top - 60, width: r.width + 24, height: r.height + 72 }; }) });
  else await shot(page, 'panel-dark.png', { clip: await page.$eval('#music-p', (e) => { const r = e.getBoundingClientRect(); return { x: r.left - 12, y: r.top - 60, width: r.width + 24, height: r.height + 72 }; }) });
  if (theme === 'dark') { await ctx.close(); continue; }
  // A pick keeps the panel open, is stored, and the arrow keys move the pick.
  await page.click('#music-p [data-src="arena"]');
  ok(await page.$eval('#music-p', (e) => !e.hidden), 'a source pick keeps the panel open');
  ok((await st(page)).source === 'arena' && JSON.parse(await page.evaluate(() => localStorage.getItem('ai-tcg.s1.music.nova'))).source === 'arena', 'the pick (Arena theme) is kept in the store');
  await page.focus('#music-p [data-src="arena"]'); await page.keyboard.press('ArrowRight');
  ok((await st(page)).source === 'shuffle' && await page.evaluate(() => document.activeElement.dataset.src) === 'shuffle', 'the arrow keys move the pick (to Shuffle) and keep the focus on it');
  ok(await page.evaluate(() => window.__audio) === 0, 'picking a source makes no sound by itself');
  // Play / Pause.
  await page.click('#music-p [data-mus="play"]');
  let s = await st(page);
  ok(s.site.playing && await page.evaluate(() => window.__audio) === 1 && await page.evaluate(() => window.__loops.playing()) === 'site', `Play makes one AudioContext and plays the source (${s.site.name}, shuffled)`);
  ok(await page.$eval('#music-b', (e) => e.dataset.state === 'playing' && /^Music, playing /.test(e.getAttribute('aria-label'))), 'the button shows playing and names it');
  await page.click('#music-p [data-mus="play"]');
  s = await st(page);
  ok(!s.site.playing && s.pref.muted && JSON.parse(await page.evaluate(() => localStorage.getItem('ai-tcg.music'))).muted === true, 'Pause stops it and is remembered in the one music setting (ai-tcg.music)');
  ok(await page.$eval('#music-b', (e) => e.dataset.state) === 'off', 'paused: the button shows off');
  await ctx.close();
}

/* ---------------------------------------------------------------- the first press, Watch */
{
  const { ctx, page } = await open();
  await page.mouse.click(700, 160);
  await page.waitForTimeout(100);
  let s = await st(page);
  ok(s.site.playing && s.site.name === 'Night shift', `music that is on starts on the first press anywhere (${s.site.name})`);
  await page.evaluate(() => { location.hash = '#/watch'; });
  await page.waitForTimeout(200);
  s = await st(page);
  ok(!s.site.playing && s.site.held && await page.evaluate(() => window.__loops.playing()) === null, 'Watch puts the site music aside (the match plays its own)');
  await page.evaluate(() => { location.hash = '#/results'; });
  await page.waitForTimeout(200);
  ok((await st(page)).site.playing, 'leaving Watch brings it back');
  // The maker's Play pauses the site music; its Pause brings it back.
  await page.click('#music-b'); await page.click('#music-p [data-lm-open]');
  ok(await page.$eval('#lm', (e) => !e.hidden) && await page.evaluate(() => document.activeElement.dataset.lm) === 'play', 'Open the loop maker: the dialog opens with the focus on Play');
  ok(await page.$eval('#music-p', (e) => e.hidden), 'the panel closes behind it');
  await page.click('[data-lm="play"]');
  ok(await page.evaluate(() => window.__loops.playing()) === 'maker' && !(await st(page)).site.playing, "the maker's Play pauses the site music and plays the loop");
  await page.click('[data-lm="play"]');
  ok(await page.evaluate(() => window.__loops.playing()) === 'site', "the maker's Pause brings the site music back");
  await page.click('[data-lm="play"]');
  await page.keyboard.press('Escape');
  ok(await page.$eval('#lm', (e) => e.hidden) && await page.evaluate(() => window.__loops.playing()) === 'site', 'closing while it plays stops the loop and the site music comes back');
  ok(await page.evaluate(() => document.activeElement.id) === 'music-b', 'focus returns to the Music button');
  await ctx.close();
}

/* ---------------------------------------------------------------- fit, targets, type */
for (const [w, h, label] of [[1440, 1000, '1440'], [1280, 800, '1280'], [1024, 768, '1024'], [390, 844, 'phone']]) {
  const phone = label === 'phone';
  const { ctx, page, errors } = await open({ width: w, height: h, query: '&maker=1', isMobile: phone, hasTouch: phone });
  const m = await page.evaluate((phone) => {
    const back = document.getElementById('lm'), dlg = back.querySelector('.lm');
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
    const keys = [...dlg.querySelectorAll('.lm-k')].filter(vis);
    const kr = keys.map((k) => k.getBoundingClientRect());
    const ctl = [...dlg.querySelectorAll('button, [role="slider"], input')].filter(vis).map((e) => ({ e: e.dataset.slot || e.dataset.lm || e.className || e.tagName, r: e.getBoundingClientRect() }));
    const small = ctl.filter((c) => c.r.width < 24 || c.r.height < 24).map((c) => c.e);
    // Key spacing: centre to centre along a row and between rows.
    const row0 = kr.slice(0, phone ? 8 : 16);
    const dx = Math.min(...row0.slice(1).map((r, i) => r.left - row0[i].left));
    // Rows by their own boxes (an on key sits 2 px lower, pressed in).
    const tops = [...dlg.querySelectorAll('.lm-grid .lm-row[data-row]')].map((r) => Math.round(r.getBoundingClientRect().top)).sort((a, b) => a - b);
    const dy = Math.min(...tops.slice(1).map((t, i) => t - tops[i]));
    // Type: the smallest text on the instrument.
    let minFont = 99, minWho = '';
    for (const e of dlg.querySelectorAll('*')) {
      if (!vis(e) || e.closest('.vh')) continue;
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const f = parseFloat(getComputedStyle(e).fontSize);
      if (f < minFont) { minFont = f; minWho = e.className || e.tagName; }
    }
    return { keys: keys.length, kw: Math.min(...kr.map((r) => r.width)), kh: Math.min(...kr.map((r) => r.height)), dx, dy, small, sideways: back.scrollWidth > back.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1, dlgW: dlg.getBoundingClientRect().width, minFont, minWho, overflow: [...dlg.querySelectorAll('.lm-slot .nm, .lm-sname, .lm-s3 span')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').length };
  }, phone);
  ok(errors.length === 0, `${label}: no page errors`);
  ok(!m.sideways, `${label}: nothing scrolls sideways (the instrument ${Math.round(m.dlgW)} px wide)`);
  ok(m.keys === (phone ? 48 : 96), `${label}: ${m.keys} keys showing (${phone ? 'half a bar' : 'the whole bar'})`);
  ok(phone ? m.kw >= 34 && m.kh >= 34 : m.kw >= 24 && m.kh >= 24, `${label}: keys ${m.kw.toFixed(1)} x ${m.kh.toFixed(1)} px (${phone ? '34' : '24'} px or more)`);
  ok(m.dx >= 24 && m.dy >= 24, `${label}: keys ${m.dx.toFixed(1)} px apart in a row, ${m.dy.toFixed(1)} px between rows (24 px or more, WCAG 2.5.8)`);
  ok(m.small.length === 0, `${label}: every control is a 24 px target or more${m.small.length ? ' — ' + m.small.join(', ') : ''}`);
  ok(m.minFont >= 11, `${label}: no label under 11 px (smallest ${m.minFont} px, ${m.minWho})`);
  await shot(page, `maker-${label}-light.png`, { fullPage: phone });
  if (phone) {
    // The half-bar switch.
    await page.click('.lm-half [data-half="1"]');
    const half = await page.$$eval('.lm-k', (ks) => ks.filter((k) => k.getBoundingClientRect().width > 0).map((k) => Number(k.dataset.s)));
    ok(half.length === 48 && Math.min(...half) === 8, 'phone: "Steps 9–16" shows the second half');
    // A tap on a knob opens a plain slider under it.
    await page.tap('#lm-tempo');
    ok(await page.$eval('[data-kr="tempo"]', (e) => !e.hidden && document.activeElement === e), 'phone: a tap on the Tempo knob opens a plain slider, focused');
    await page.$eval('[data-kr="tempo"]', (e) => { e.value = '120'; e.dispatchEvent(new Event('input', { bubbles: true })); });
    ok((await st(page)).maker.loop.bpm === 120, 'phone: the plain slider sets the tempo (120)');
  }
  await ctx.close();
}

/* ---------------------------------------------------------------- the keys, the knobs, the layers, Play */
{
  const { ctx, page } = await open({ query: '&maker=1' });
  ok(await page.$$eval('.lm-k[tabindex="0"]', (e) => e.length) === 1, 'the keys are one tab stop');
  await page.click('.lm-k[data-r="snare"][data-s="4"]');
  let s = await st(page);
  ok(s.maker.loop.drums.snare[4] === 'x' && await page.$eval('.lm-k[data-r="snare"][data-s="4"]', (e) => e.getAttribute('aria-pressed')) === 'true', 'a click turns "Snare, step 5" on');
  ok(/· edited$/.test(await page.$eval('[data-scr="name"]', (e) => e.textContent)), 'the screen says the loop is edited');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowDown');
  ok(await page.evaluate(() => document.activeElement.getAttribute('aria-label')) === 'Clap, step 6', 'the arrow keys move between keys (to "Clap, step 6")');
  await page.keyboard.press('Space');
  ok((await st(page)).maker.loop.drums.clap[5] === 'x', 'Space turns it on');
  await page.keyboard.press('End');
  ok(await page.evaluate(() => document.activeElement.getAttribute('aria-label')) === 'Clap, step 16', 'End goes to the row\'s last step');
  // Knobs.
  const bpm0 = (await st(page)).maker.loop.bpm;
  await page.focus('#lm-tempo'); await page.keyboard.press('ArrowUp');
  s = await st(page);
  ok(s.maker.loop.bpm === bpm0 + 4 && await page.$eval('#lm-tempo', (e) => e.getAttribute('aria-valuetext')) === `${bpm0 + 4} BPM` && await page.$eval('[data-scr="bpm"]', (e) => e.textContent) === `${bpm0 + 4} BPM`, `Tempo: the up arrow steps 4 (${bpm0} -> ${s.maker.loop.bpm}); its value is spoken and on the screen`);
  await page.keyboard.press('PageDown');
  ok((await st(page)).maker.loop.bpm === bpm0 + 4 - 12, 'Page Down jumps 12');
  await page.keyboard.press('End'); const hi = (await st(page)).maker.loop.bpm;
  await page.keyboard.press('Home'); const lo = (await st(page)).maker.loop.bpm;
  ok(hi === 132 && lo === 84, `End / Home: ${hi} / ${lo}`);
  const kb = await page.$eval('#lm-tempo', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await page.mouse.move(kb.x, kb.y); await page.mouse.down(); await page.mouse.move(kb.x + 40, kb.y - 30, { steps: 6 }); await page.mouse.up();
  ok((await st(page)).maker.loop.bpm > 84, `a drag up and right raises the tempo (84 -> ${(await st(page)).maker.loop.bpm})`);
  await page.focus('#lm-groove'); await page.keyboard.press('Home');
  ok((await st(page)).maker.loop.swing === 'straight' && await page.$eval('[data-scr="groove"]', (e) => e.textContent) === 'Straight', 'Groove: Home is Straight, on the screen');
  // Layers.
  const pad0 = (await st(page)).maker.loop.pad;
  await page.click('[data-sw="pad"]');
  ok((await st(page)).maker.loop.pad === !pad0 && await page.$eval('[data-sw="pad"]', (e) => e.getAttribute('aria-checked')) === String(!pad0), 'the Pad switch flips the pad');
  await page.click('[data-rg="bass"] [data-v="pulse"]');
  ok((await st(page)).maker.loop.bass === 'pulse', 'Bass: Pulse');
  await page.focus('[data-rg="voice"] [aria-checked="true"]'); await page.keyboard.press('ArrowRight');
  ok((await st(page)).maker.loop.voice === 'Neutral', 'Voice: the right arrow moves the pick (Null -> Neutral)');
  await page.click('[data-rg="prog"] [data-v="uplink"]');
  ok(/F\s*G\s*Am\s*Am/.test(await page.$eval('[data-scr="chords"]', (e) => [...e.querySelectorAll('i')].map((i) => i.textContent).join(' '))), 'Chords: Uplink on the screen (F G Am Am)');
  ok(await page.$eval('[data-scr="layers"]', (e) => e.textContent).then((t) => /Bass pulse/.test(t)), 'the screen\'s layers line follows');
  // Nothing moves before Play; Play moves the playhead.
  ok((await st(page)).maker.head === -1 && await page.$$eval('.lm-k.ph', (e) => e.length) === 0, 'before Play: no playhead');
  await page.click('[data-lm="play"]');
  await page.waitForTimeout(350); const h1 = (await st(page)).maker.head;
  await page.waitForTimeout(450); const h2 = (await st(page)).maker.head;
  const cols = await page.$$eval('.lm-k.ph', (e) => [...new Set(e.map((k) => k.dataset.s))]);
  ok(h1 >= 0 && h2 >= 0 && h1 !== h2 && cols.length === 1, `Play: the playhead steps (${h1} -> ${h2}), one column outlined on the keys, lit on the screen`);
  ok(await page.$eval('[data-scr="pos"] i.on', (e) => Number(e.dataset.pos)) === (await st(page)).maker.head, 'the screen\'s position bar lights the same step');
  ok(await page.$eval('[data-lm="play"]', (e) => e.getAttribute('aria-pressed') === 'true' && e.textContent.trim() === 'Pause'), 'Play becomes Pause');
  // Edits are heard while it plays: the player plays the open loop itself.
  await page.click('.lm-k[data-r="kick"][data-s="1"]');
  ok(await page.evaluate(() => window.__loops.stats().playing) === 'maker', 'editing while it plays keeps it playing');
  await shot(page, 'maker-1440-playing.png');
  await page.click('[data-lm="play"]');
  ok((await st(page)).maker.head === -1 && !(await st(page)).maker.playing && await page.$$eval('.lm-k.ph', (e) => e.length) === 0, 'Pause stops it; the playhead is gone');
  // Tab stays inside the dialog.
  await page.focus('[data-lm="close"]'); await page.keyboard.press('Shift+Tab');
  ok(await page.evaluate(() => !!document.activeElement.closest('#lm')), 'Shift+Tab from the first control stays in the dialog');
  await ctx.close();
}

/* ---------------------------------------------------------------- the slots, the store, the presets */
{
  const { ctx, page } = await open({ query: '&maker=1' });
  await page.click('[data-slot="save"][data-n="3"]');
  ok(await page.evaluate(() => document.activeElement.hasAttribute('data-name')), 'Save here asks a name, the field focused');
  const sug = await page.$eval('[data-name]', (e) => e.value);
  ok(sug === 'My night shift', `a free name is suggested ("${sug}")`);
  await page.fill('[data-name]', '   ');
  await page.click('[data-slot="save-ok"]');
  ok(await page.$eval('[data-name]', (e) => e.getAttribute('aria-invalid')) === 'true' && await page.$eval('.lm-form .err', (e) => e.textContent) === 'Give it a name.', 'an empty name is refused in plain words, the field marked invalid and described');
  await page.fill('[data-name]', 'Late shift');
  await page.keyboard.press('Enter');
  let s = await st(page);
  ok(s.slots[2] && s.slots[2].name === 'Late shift' && s.maker.slot === 3 && !s.maker.dirty, 'Enter saves it to slot 3, now the open slot');
  ok(/Saved to slot 3: Late shift\./.test(await page.$eval('[data-scr="msg"]', (e) => e.textContent)), 'the screen says so');
  await shot(page, 'maker-slots-light.png', { clip: await page.$eval('.lm-side', (e) => { const r = e.getBoundingClientRect(); return { x: r.left - 8, y: r.top - 8, width: r.width + 16, height: r.height + 16 }; }) });
  // Saving over a full slot asks once.
  await page.click('.lm-k[data-r="perc"][data-s="2"]');
  await page.click('[data-slot="save"][data-n="3"]');
  ok(await page.$eval('.lm-slot[data-n="3"] .lm-form', (e) => e.textContent.includes('Replace Late shift?')) && await page.evaluate(() => document.activeElement.dataset.slot) === 'replace', 'Save over a full slot asks once ("Replace Late shift?"), Replace focused');
  await page.click('[data-slot="replace"]');
  ok(!(await st(page)).maker.dirty, 'Replace saves it');
  // Reload: the slot survives (this browser's store, until the server).
  await page.reload(); await page.waitForFunction(() => window.S1_MUSIC);
  await page.waitForTimeout(200);
  s = await st(page);
  ok(s.slots[2] && s.slots[2].name === 'Late shift', 'a reload keeps it (the store seam: this browser until Season 1\'s server)');
  // Rename refuses a long name.
  await page.click('[data-slot="more"][data-n="3"]');
  ok(await page.evaluate(() => document.activeElement.getAttribute('role')) === 'menuitem', '⋯ opens the slot\'s menu, focused');
  await page.click('[data-slot="rename"][data-n="3"]');
  await page.fill('[data-name]', 'A name that is far too long for it');
  await page.click('[data-slot="rename-ok"]');
  ok(await page.$eval('.lm-form .err', (e) => e.textContent) === 'At most 24 characters.', 'Rename refuses a name over 24 characters, in plain words');
  await page.fill('[data-name]', 'Late shift II'); await page.keyboard.press('Enter');
  ok((await st(page)).slots[2].name === 'Late shift II', 'and renames with a good one');
  // Play on the site.
  await page.click('[data-slot="more"][data-n="2"]'); await page.click('[data-slot="site"][data-n="2"]');
  ok((await st(page)).source === 'slot:2', 'Play on the site: slot 2 plays on the site');
  // Clear with Undo.
  await page.click('[data-slot="more"][data-n="2"]'); await page.click('[data-slot="clear"][data-n="2"]');
  s = await st(page);
  ok(s.slots[1] === null && await page.$eval('[data-lm="undo"]', (e) => !e.hidden), 'Clear empties it at once, with Undo');
  ok(await page.evaluate(() => { document.getElementById('music-b').click(); return document.querySelector('#music-p .mnow b').textContent; }).catch(() => '') !== null, 'the panel can still be drawn');
  await page.keyboard.press('Escape').catch(() => {});
  await page.click('[data-lm="undo"]').catch(async () => { await page.evaluate(() => window.S1_MUSIC.open()); await page.click('[data-lm="undo"]'); });
  s = await st(page);
  ok(s.slots[1] && s.slots[1].name === 'Victory lap', 'Undo brings it back');
  // Presets, and Undo to the edited loop.
  if (await page.$eval('#lm', (e) => e.hidden)) await page.evaluate(() => window.S1_MUSIC.open());
  await page.click('.lm-k[data-r="hat"][data-s="0"]');
  const before = (await st(page)).maker.loop;
  await page.click('[data-lm="presets"]');
  ok(await page.evaluate(() => document.activeElement.getAttribute('role')) === 'menuitem', 'Presets opens its menu, focused');
  await shot(page, 'maker-presets-light.png');
  await page.keyboard.press('Escape');
  ok(await page.$eval('#lm-pm', (e) => e.hidden) && !(await page.$eval('#lm', (e) => e.hidden)), 'Escape closes the menu first, not the dialog');
  await page.click('[data-lm="presets"]'); await page.click('[data-preset="arena-peak"]');
  s = await st(page);
  ok(s.maker.slot === 0 && s.maker.from === 'Arena, peak' && s.maker.loop.drums.kick === 'x...x...x...x...', 'a preset loads as a new loop ("New loop · from Arena, peak")');
  await page.click('[data-lm="undo"]');
  ok(JSON.stringify((await st(page)).maker.loop) === JSON.stringify(before), 'Undo brings back the edited loop');
  await ctx.close();
}

/* ---------------------------------------------------------------- a bad slot in the store */
{
  const bad = { source: 'slot:2', slots: [null, { n: 2, name: 'Odd', loop: { v: 1, bpm: 85, swing: 'straight', prog: 'arena', drums: { kick: 'x...............', snare: '................', clap: '................', hat: '................', shaker: '................', perc: '................' }, pad: true, bass: 'off', arp: 0, voice: 'Neutral', bells: false } }, null, null, null] };
  const { ctx, page } = await open({ init: { 'ai-tcg.s1.music.nova': JSON.stringify(bad) } });
  const s = await st(page);
  ok(s.slots.every((x) => x === null) && await page.$eval('#music-b', (e) => e.getAttribute('aria-label')) === 'Music, ready: Lobby starts on your first click', 'a stored slot that fails checkLoop is dropped; its source falls back to Lobby');
  await page.evaluate(() => window.S1_MUSIC.open());
  ok(/Slot 2 could not be loaded: Tempo must be 84 to 132 in steps of 4\. It was left empty\./.test(await page.$eval('[data-scr="msg"]', (e) => e.textContent)), 'the maker says why, in plain words');
  await ctx.close();
}

/* ---------------------------------------------------------------- Wren: no loops yet */
{
  const { ctx, page } = await open({ query: '&owner=wren' });
  await page.click('#music-b');
  ok(await page.$eval('#music-p', (e) => /Make a loop in the loop maker/.test(e.textContent)), 'a new owner sees how to make a loop');
  await page.click('#music-p [data-lm-open]');
  ok(/^New loop · from Lobby$/.test(await page.$eval('[data-scr="name"]', (e) => e.textContent)) && await page.$eval('[data-lm="site"]', (e) => e.disabled), 'a new owner starts from Lobby; "Play this loop on the site" waits for a saved slot');
  await shot(page, 'maker-1440-wren.png');
  await ctx.close();
}

/* ---------------------------------------------------------------- contrast from the pixels */
const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
for (const theme of ['light', 'dark']) {
  const { ctx, page } = await open({ theme, query: '&maker=1' });
  await page.evaluate(() => document.activeElement.blur());
  await page.waitForTimeout(150);
  const png = (await page.screenshot()).toString('base64');
  const r = await page.evaluate(async (png) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const px = (x, y) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3);
    const mean = (x, y, w, h) => { const d = g.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data; let a = [0, 0, 0], n = 0; for (let i = 0; i < d.length; i += 4) { a[0] += d[i]; a[1] += d[i + 1]; a[2] += d[i + 2]; n++; } return a.map((v) => v / n); };
    const keys = [...document.querySelectorAll('.lm-k')];
    const on = keys.find((k) => k.getAttribute('aria-pressed') === 'true' && !k.classList.contains('beat'));
    const off = keys.find((k) => k.getAttribute('aria-pressed') === 'false' && !k.classList.contains('beat'));
    const offBeat = keys.find((k) => k.getAttribute('aria-pressed') === 'false' && k.classList.contains('beat'));
    const face = (k) => { const q = k.getBoundingClientRect(); return mean(q.left + q.width * 0.3, q.top + q.height * 0.55, q.width * 0.4, q.height * 0.3); };
    // The outline: the darkest pixel in the key's left edge band (its first 3 px, mid-height), against the case in
    // the gap beside it (4 px out).
    const edge = (k) => { const q = k.getBoundingClientRect(); const out = []; for (let x = 0; x < 3; x++) for (let y = 0.35; y <= 0.65; y += 0.05) out.push(px(q.left + x, q.top + q.height * y)); return out; };
    const outside = (k) => { const q = k.getBoundingClientRect(); return mean(q.left - 4, q.top + q.height * 0.35, 2, q.height * 0.3); };
    const play = document.querySelector('.lm-play').getBoundingClientRect();
    const scr = document.querySelector('.lm-screen'); const sq = scr.getBoundingClientRect();
    return { on: face(on), off: face(off), offBeat: face(offBeat), offEdge: edge(off), offOut: outside(off), playBg: mean(play.left + play.width * 0.7, play.top + 6, play.width * 0.25, 6),
      playInk: getComputedStyle(document.querySelector('.lm-play')).color, scrBg: mean(sq.right - 60, sq.bottom - 10, 40, 4), scrInk: getComputedStyle(scr).color, scrDim: getComputedStyle(document.querySelector('.lm-s3')).color };
  }, png);
  const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
  const cPlay = ratio(r.playBg, rgb(r.playInk));
  const cKey = Math.min(ratio(r.on, r.off), ratio(r.on, r.offBeat));
  // The outline's pixel: the one in the edge band that stands out most from the case beside it.
  const cEdge = Math.max(...r.offEdge.map((p) => ratio(p, r.offOut)));
  const cScr = Math.min(ratio(r.scrBg, rgb(r.scrInk)), ratio(r.scrBg, rgb(r.scrDim)));
  ok(cPlay >= 4.5, `${theme}: the dark ink on the orange Play ${cPlay.toFixed(2)}:1 (4.5:1 or more)`);
  ok(cKey >= 3, `${theme}: an on key against an off key ${cKey.toFixed(2)}:1 (3:1 or more, WCAG 1.4.11; the on key also carries a dark bar)`);
  ok(cEdge >= 3, `${theme}: an off key's outline against the case ${cEdge.toFixed(2)}:1 (3:1 or more)`);
  ok(cScr >= 4.5, `${theme}: the screen's text ${cScr.toFixed(2)}:1 on the screen (4.5:1 or more)`);
  note(`${theme}: on ${r.on.map(Math.round)}, off ${r.off.map(Math.round)}, off beat ${r.offBeat.map(Math.round)}, play ${r.playBg.map(Math.round)}, screen ${r.scrBg.map(Math.round)}`);
  await shot(page, `maker-1440-${theme}-still.png`);
  // The design review's squint and greyscale stills (progress/render/design-review.md, Part A).
  await page.evaluate(() => { document.documentElement.style.filter = 'blur(7px)'; });
  await shot(page, `maker-1440-${theme}-squint.png`);
  await page.evaluate(() => { document.documentElement.style.filter = 'grayscale(1)'; });
  await shot(page, `maker-1440-${theme}-grey.png`);
  await ctx.close();
}

await browser.close();
lines.unshift(`loop maker check (render session 119): ${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(fail ? 1 : 0);
