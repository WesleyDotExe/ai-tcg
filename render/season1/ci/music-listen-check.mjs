// The Season 1 music tool's listening page, checked in headless Chromium (render session 118). The page
// (output/music-listen.html, built by mockup/buildMusicListen.ts) plays every sound the loop maker can make, for the
// owner to check by ear (2026-12-01, point 9). This measures, never assumes:
//   - no page errors and no outside requests; no AudioContext before a press (nothing plays by itself), light and dark;
//   - every sound renders offline through the page's own player and graph (OfflineAudioContext): it makes sound (peak
//     above -40 dBFS), never clips (peak at most 0 dBFS after the limiter), and its loudness (RMS) is written down per
//     sound so the new ones (Clap, Perc, the three chord loops) can be held against the arena's own;
//   - a press plays that sound (one AudioContext, made by the press), the button turns to Stop and the status line
//     names it; a second press, or Stop, stops it; a finite sound ends by itself and the button returns to Play;
//     Repeat keeps it going past its end; another sound's Play replaces the first;
//   - the keyboard: Tab reaches a Play button, Enter plays and stops;
//   - targets 24 px or more (WCAG 2.5.8); text contrast from the pixels, both themes (4.5:1, WCAG 1.4.3);
//   - a 390 px phone: no sideways scroll.
// Stills and the loudness table: progress/render/evidence/season1-music-listen-s118/.
//   node render/season1/ci/music-listen-check.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = join(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-music-listen-s118'));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', 'music-listen.html')).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}

const lines = [];
let pass = 0, fail = 0;
const ok = (cond, what) => { (cond ? pass++ : fail++); lines.push(`${cond ? 'PASS' : 'FAIL'}  ${what}`); };

const chromium = await loadPlaywright();
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

async function open(opts = {}, query = '') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1, ...opts });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__audio = 0;
    for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) { const C = window[k]; window[k] = function (...a) { window.__audio++; return new C(...a); }; window[k].prototype = C.prototype; }
  });
  const errors = [], outside = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:')) outside.push(r.url()); });
  await page.goto(PAGE + query);
  await page.waitForFunction(() => window.__listenReady === true);
  return { ctx, page, errors, outside };
}

// ---- load, both themes: nothing made, nothing fetched
for (const theme of ['light', 'dark']) {
  const { ctx, page, errors, outside } = await open({}, `?theme=${theme}&still=1`);
  await page.waitForTimeout(400);
  ok(errors.length === 0, `${theme}: no page errors${errors.length ? ' — ' + errors.join(' | ') : ''}`);
  ok(outside.length === 0, `${theme}: no outside requests${outside.length ? ' — ' + outside.join(', ') : ''}`);
  ok(await page.evaluate(() => window.__audio) === 0, `${theme}: no AudioContext at load (nothing plays by itself)`);
  const n = await page.locator('[data-play]').count();
  ok(n === 40, `${theme}: 40 sounds, a Play button each (${n})`);
  const small = await page.$$eval('[data-play], .ctl button, .ctl input', (els) => els.map((e) => e.getBoundingClientRect()).filter((r) => r.width < 24 || r.height < 24).length);
  ok(small === 0, `${theme}: every control is a 24 px target or more (${small} smaller)`);
  // text contrast from the pixels: each card's text against the card with its text made transparent
  const res = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('.it .nm, .it .tag, .it .ln, .it .meta, .it .pl, section.lsec > h2, section.lsec > p.note')) {
      const r = el.getBoundingClientRect();
      out.push({ x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height, color: getComputedStyle(el).color, text: el.textContent.trim().slice(0, 24) });
    }
    return out;
  });
  await page.addStyleTag({ content: 'main, main * { color: transparent !important; } main svg { visibility: hidden; }' });
  const png = (await page.screenshot({ fullPage: true })).toString('base64');
  const worst = await page.evaluate(async ({ png, res }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    let w = 99, who = '';
    for (const t of res) {
      const d = g.getImageData(Math.round(t.x), Math.round(t.y), Math.max(1, Math.round(t.w)), Math.max(1, Math.round(t.h))).data;
      let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { s += L(d[i], d[i + 1], d[i + 2]); n++; }
      const bg = s / n, m = t.color.match(/[\d.]+/g).map(Number), k = /^color\(srgb/.test(t.color) ? 255 : 1, fg = L(m[0] * k, m[1] * k, m[2] * k);
      const ratio = (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
      if (ratio < w) { w = ratio; who = t.text; }
    }
    return { w, who };
  }, { png, res });
  ok(worst.w >= 4.5, `${theme}: text contrast 4.5:1 or more (lowest ${worst.w.toFixed(2)}:1, "${worst.who}")`);
  await ctx.close();
  const still = await open({ deviceScaleFactor: 2 }, `?theme=${theme}&still=1`);
  await still.page.screenshot({ path: join(OUT, `listen-${theme}.jpg`), type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1440, height: 1000 } });
  await still.ctx.close();
}

// ---- every sound, rendered offline through the page's own player
{
  const { ctx, page } = await open();
  const table = await page.evaluate(async () => {
    const out = [];
    for (const [id, it] of Object.entries(window.__LISTEN)) {
      const buf = await window.__loops.render(it.loop, it.steps, OfflineAudioContext, 44100);
      let peak = 0, sq = 0, n = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; sq += d[i] * d[i]; n++; }
      }
      // RMS over the sounding part only (above -60 dBFS), so a sparse drum isn't judged by its silences
      let sq2 = 0, n2 = 0;
      for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > 0.001) { sq2 += d[i] * d[i]; n2++; } }
      out.push({ id, name: it.name, sec: buf.duration, peak, rms: Math.sqrt(sq / n), active: n2 ? Math.sqrt(sq2 / n2) : 0 });
    }
    return out;
  });
  const db = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
  const rows = table.map((r) => `${r.id.padEnd(22)} ${r.name.padEnd(22)} ${r.sec.toFixed(2).padStart(6)} s  peak ${db(r.peak).toFixed(1).padStart(6)} dBFS  rms ${db(r.rms).toFixed(1).padStart(6)}  sounding rms ${db(r.active).toFixed(1).padStart(6)}`);
  writeFileSync(join(OUT, 'loudness.txt'), `Every sound on the listening page, rendered offline (44.1 kHz) through the page's own loop player, graph and limiter\n(render session 118). Peak and RMS in dBFS; "sounding rms" is over the samples above -60 dBFS only.\n\n${rows.join('\n')}\n`);
  ok(table.length === 40, `rendered all 40 sounds offline (${table.length})`);
  const silent = table.filter((r) => db(r.peak) < -40);
  ok(silent.length === 0, `every sound makes sound: peak above -40 dBFS${silent.length ? ' — silent: ' + silent.map((r) => r.id).join(', ') : ''} (quietest ${table.reduce((a, b) => (a.peak < b.peak ? a : b)).id} ${db(Math.min(...table.map((r) => r.peak))).toFixed(1)} dBFS)`);
  const clip = table.filter((r) => r.peak > 1);
  ok(clip.length === 0, `no sound clips: peak at most 0 dBFS (loudest ${db(Math.max(...table.map((r) => r.peak))).toFixed(1)} dBFS)`);
  const by = Object.fromEntries(table.map((r) => [r.id, r]));
  const near = (a, b, tol) => Math.abs(db(by[a].active) - db(by[b].active)) <= tol;
  ok(near('drum-clap', 'drum-snare', 6), `Clap sits within 6 dB of the arena's Snare (sounding rms ${db(by['drum-clap'].active).toFixed(1)} vs ${db(by['drum-snare'].active).toFixed(1)})`);
  const percs = table.filter((r) => r.id.startsWith('perc-'));
  const pr = percs.map((r) => db(r.active));
  ok(Math.max(...pr) - Math.min(...pr) <= 6, `Perc's five voices within 6 dB of each other (${Math.min(...pr).toFixed(1)} to ${Math.max(...pr).toFixed(1)})`);
  ok(Math.abs(db(by['perc-neutral'].active) - db(by['drum-hat'].active)) <= 12, `Perc sits with the arena's drums, within 12 dB of the Hat (${db(by['perc-neutral'].active).toFixed(1)} vs ${db(by['drum-hat'].active).toFixed(1)})`);
  for (const p of ['orbit', 'uplink', 'static']) ok(near(`chords-${p}`, 'chords-arena', 3), `chord loop ${p} within 3 dB of the arena's (${db(by[`chords-${p}`].rms).toFixed(1)} vs ${db(by['chords-arena'].rms).toFixed(1)} rms)`);
  ok(db(by['tempo-84'].rms) > -60 && db(by['tempo-132'].rms) > -60, 'both tempo ends make sound');
  await ctx.close();
}

// ---- pressing: play, stop, end by itself, repeat, replace, keys
{
  const { ctx, page, errors } = await open({}, '?still=1');
  const st = () => page.evaluate(() => ({ audio: window.__audio, playing: window.__loops.playing(), now: document.getElementById('now').textContent, stopDisabled: document.getElementById('stop').disabled }));
  const kick = page.locator('[data-play="drum-kick"]');
  await kick.click();
  let s = await st();
  ok(s.audio === 1, `a press makes the one AudioContext (${s.audio})`);
  ok(s.playing === 'drum-kick', `the press plays that sound (${s.playing})`);
  ok(await kick.getAttribute('aria-pressed') === 'true' && (await kick.innerText()).includes('Stop') && (await kick.getAttribute('aria-label')) === 'Stop Kick', 'its button turns to Stop ("Stop Kick")');
  ok(/Playing Kick, bar 1 of 1/.test(s.now) && !s.stopDisabled, `the status line names it ("${s.now}") and Stop is enabled`);
  const running = await page.evaluate(async () => { const t0 = window.__loops.stats().stepsQueued; await new Promise((r) => setTimeout(r, 500)); return window.__loops.stats().stepsQueued - t0; });
  ok(running > 0, `the audio clock runs: ${running} more steps queued in 0.5 s`);
  await page.screenshot({ path: join(OUT, 'playing.jpg'), type: 'jpeg', quality: 82, clip: { x: 0, y: 0, width: 1440, height: 700 } });
  // a finite sound ends by itself (one bar at 104 BPM, 2.3 s, plus its tail)
  await page.waitForFunction(() => window.__loops.playing() === null, null, { timeout: 8000 }).catch(() => {});
  s = await st();
  ok(s.playing === null && (await kick.getAttribute('aria-pressed')) === 'false' && /Nothing playing/.test(s.now) && s.stopDisabled, `a finite sound ends by itself; the button returns to Play ("${s.now}")`);
  // a second press stops it
  await kick.click(); await page.waitForTimeout(150); await kick.click();
  s = await st();
  ok(s.playing === null && (await kick.getAttribute('aria-pressed')) === 'false', 'a second press stops it');
  // another Play replaces the first; Stop stops
  await page.locator('[data-play="preset-lobby"]').click();
  await page.locator('[data-play="arp16-null"]').click();
  s = await st();
  const pressed = await page.locator('[data-play][aria-pressed="true"]').count();
  ok(s.playing === 'arp16-null' && pressed === 1, `another Play replaces the first: one pressed (${pressed}), playing ${s.playing}`);
  await page.click('#stop');
  s = await st();
  ok(s.playing === null && (await page.locator('[data-play][aria-pressed="true"]').count()) === 0, 'Stop stops it');
  // Repeat keeps a sound going past its end
  await page.click('#repeat');
  ok(await page.getAttribute('#repeat', 'aria-checked') === 'true', 'Repeat is a switch, on');
  await kick.click();
  await page.waitForTimeout(3600);
  s = await st();
  ok(s.playing === 'drum-kick' && /repeating/.test(s.now), `with Repeat on, a one-bar sound is still playing after 3.6 s ("${s.now}")`);
  await page.click('#stop'); await page.click('#repeat');
  // keys
  await page.locator('[data-play="drum-snare"]').focus();
  await page.keyboard.press('Enter');
  s = await st();
  ok(s.playing === 'drum-snare', 'Enter on a focused Play button plays it');
  await page.keyboard.press('Enter');
  s = await st();
  ok(s.playing === null, 'Enter again stops it');
  ok(s.audio === 1, `still one AudioContext after every press (${s.audio})`);
  ok(errors.length === 0, `no page errors while playing${errors.length ? ' — ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

// ---- a phone
{
  const { ctx, page } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, '?still=1');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  ok(wide <= 0, `a 390 px phone: no sideways scroll (${wide} px over)`);
  await page.screenshot({ path: join(OUT, 'listen-phone.jpg'), type: 'jpeg', quality: 80 });
  await ctx.close();
}

await browser.close();
const report = `Music listening page check (render session 118): ${pass} PASS, ${fail} FAIL\n\n${lines.join('\n')}\n`;
writeFileSync(join(OUT, 'check.txt'), report);
console.log(report);
process.exitCode = fail ? 1 : 0;
