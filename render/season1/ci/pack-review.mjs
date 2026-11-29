// The design review's evidence for the pack opening (progress/render/
// design-review.md, Part A; render session 102, the hardening pass: its scope
// names the opening alongside the Home). Loads render/season1/output/
// pack-pick.html (built by season1/mockup/buildPacks.ts) in headless Chromium
// and stops at each screen of the opening: the pick row, the picked pack
// waiting to be torn, the deck after the tear, a plain card face up, a Gold
// hit after its build, the Zero-Day terminal, and the summary; on a desktop
// (1280 x 900) and a phone (390 x 844). The room is dark in both site themes
// (the owner's call 1 at render 97), so one theme. For each screen:
//   - a screenshot, a squint still (blurred 7 px) and a greyscale still;
//   - the typography as computed, over the visible text outside the card
//     faces and the pack's printed art (their own lettering): families,
//     weights, sizes, uppercase runs, centred multi-line text, line height;
//   - text contrast from the pixels: the page shot with its text made
//     transparent, each text line's colour against the mean of its box, and
//     against the box's lightest tenth (the worst case on a glowing room);
//   - the controls' non-text contrast (buttons, checkboxes, links): the
//     most contrasting pixel of the edge band along the middle scanline
//     against the median of the room beside it (as edge-dpr-check.mjs).
// It reports; it does not fail (the judging is in review.md). Writes
// review-data.txt and the stills to the folder given.
//
//   node render/season1/ci/pack-review.mjs progress/render/evidence/season1-hardening-s102/packs

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-hardening-s102', 'packs'));
mkdirSync(OUT, { recursive: true });
const { loadChromium } = await import(pathToFileURL(resolve(season1, '../ci/pw.mjs')).href);
const chromium = await loadChromium();
const browser = await chromium.launch();
const url = (q = '') => pathToFileURL(join(season1, 'output', 'pack-pick.html')).href + q;
const out = [];
const say = (s = '') => { out.push(s); console.log(s); };
const DESK = { width: 1280, height: 900 }, PHONE = { width: 390, height: 844 };

// Text that is the cards' or the pack's own lettering (art), not the interface.
const ART = '.rc, .fan .fc .cface, .pack, .stack, .slot, template, script, style, [hidden], .vh, .term';

const TYPE_JS = (ART) => {
  const runs = [];
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.textContent.replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const el = n.parentElement;
    if (el.closest(ART)) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1 || r.bottom < 0 || r.top > innerHeight || s.visibility === 'hidden' || s.display === 'none') continue;
    let op = 1; for (let a = el; a; a = a.parentElement) op *= Number(getComputedStyle(a).opacity);
    if (op < 0.05) continue;
    const fs = parseFloat(s.fontSize), lh = s.lineHeight === 'normal' ? fs * 1.2 : parseFloat(s.lineHeight);
    const shown = s.textTransform === 'uppercase' ? text.toUpperCase() : text;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const rects = [...rg.getClientRects()].filter((q) => q.width > 0);
    const lines = new Set(rects.map((q) => Math.round(q.top))).size;
    runs.push({
      text: text.slice(0, 44), n: text.length, family: s.fontFamily.split(',')[0].replace(/"/g, '').trim(), weight: Number(s.fontWeight), size: fs, lh: lh / fs,
      upper: s.textTransform === 'uppercase' || (/[A-Z]{4,}/.test(shown) && shown === shown.toUpperCase()),
      centred: s.textAlign === 'center' && lines > 1, lines, color: s.color, op,
      box: rects.length ? { x: Math.min(...rects.map((q) => q.left)), y: Math.min(...rects.map((q) => q.top)), w: Math.max(...rects.map((q) => q.right)) - Math.min(...rects.map((q) => q.left)), h: Math.max(...rects.map((q) => q.bottom)) - Math.min(...rects.map((q) => q.top)) } : null,
    });
  }
  return runs;
};

async function textContrast(page, runs) {
  await page.addStyleTag({ content: 'body.__nt *:not(.rc *):not(.fan .fc *):not(.pack *) { color: transparent !important; text-shadow: none !important; } body.__nt input { visibility: hidden !important; }' });
  await page.evaluate(() => document.body.classList.add('__nt'));
  const png = (await page.screenshot({ type: 'png' })).toString('base64');
  await page.evaluate(() => document.body.classList.remove('__nt'));
  return page.evaluate(async ({ png, runs }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const L = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return runs.filter((r) => r.box && r.box.w > 1).map((r) => {
      const d = g.getImageData(Math.max(0, Math.floor(r.box.x)), Math.max(0, Math.floor(r.box.y)), Math.max(1, Math.floor(r.box.w)), Math.max(1, Math.floor(r.box.h))).data;
      const ls = []; for (let i = 0; i < d.length; i += 4) ls.push(L(d[i], d[i + 1], d[i + 2]));
      ls.sort((a, b) => a - b);
      const mean = ls.reduce((s, v) => s + v, 0) / ls.length;
      const m = r.color.match(/[\d.]+/g).map(Number);
      const v = (r.color.startsWith('color(') ? m.slice(0, 3).map((x) => x * 255) : m.slice(0, 3));
      const alpha = (m.length > 3 ? m[3] : 1) * r.op;
      // the text's own colour over the mean background (alpha composited in linear-ish sRGB is close enough here)
      const fg = L(...v) * alpha + mean * (1 - alpha);
      // the worst tenth: the background pixels nearest the text's luminance
      const near = fg > mean ? ls[Math.floor(ls.length * 0.9)] : ls[Math.floor(ls.length * 0.1)];
      return { text: r.text, size: r.size, weight: r.weight, mean: cr(fg, mean), worst: cr(fg, near) };
    });
  }, { png, runs });
}

const CTRL_SEL = 'button:not([hidden]), input[type="checkbox"], .designs-nav a';
async function controlContrast(page) {
  const items = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]'); }).map((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { label: (e.getAttribute('aria-label') || e.textContent.trim() || e.closest('label')?.textContent.trim() || e.id || e.tagName).replace(/\s+/g, ' ').slice(0, 26), tag: e.tagName.toLowerCase(), x: r.left, y: r.top, w: r.width, h: r.height, filled: s.backgroundColor !== 'rgba(0, 0, 0, 0)' && !/, 0\)$/.test(s.backgroundColor), bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopColor }; }), CTRL_SEL);
  const png = (await page.screenshot({ type: 'png' })).toString('base64');
  return page.evaluate(async ({ png, items }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const one = (x, y) => { const d = g.getImageData(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), 1, 1).data; return 0.2126 * lin(d[0]) + 0.7152 * lin(d[1]) + 0.0722 * lin(d[2]); };
    const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return items.map((t) => {
      const y = t.y + t.h / 2;
      const scan = (xe, dir) => { const gl = []; for (let k = 4; k <= 10; k++) gl.push(one(xe - dir * k, y)); gl.sort((a, b) => a - b); const g0 = gl[gl.length >> 1]; let b = 1; for (let k = -1; k <= 3; k++) b = Math.max(b, cr(one(xe + dir * k, y), g0)); if (t.filled) b = Math.max(b, cr(one(xe + dir * Math.min(6, t.w / 3), y), g0)); return b; };
      return { ...t, cr: Math.min(scan(t.x, 1), scan(t.x + t.w - 1, -1)) };
    });
  }, { png, items });
}

async function stills(page, name) {
  await page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
  await page.evaluate(() => { document.documentElement.style.filter = 'blur(7px)'; });
  await page.waitForTimeout(60);
  await page.screenshot({ path: join(OUT, `${name}-squint.jpg`), type: 'jpeg', quality: 66 });
  await page.evaluate(() => { document.documentElement.style.filter = 'grayscale(1)'; });
  await page.waitForTimeout(60);
  await page.screenshot({ path: join(OUT, `${name}-grey.jpg`), type: 'jpeg', quality: 70 });
  await page.evaluate(() => { document.documentElement.style.filter = ''; });
}

const pct = (a, b) => `${b ? Math.round((100 * a) / b) : 0}%`;
async function review(page, name) {
  say(`\n=== ${name} ===`);
  // Freeze the page's own motion for the measure (the stills are taken first, as it moves).
  await stills(page, name);
  const runs = await page.evaluate(TYPE_JS, ART);
  const chars = runs.reduce((s, r) => s + r.n, 0);
  const by = (k) => { const m = new Map(); for (const r of runs) m.set(r[k], (m.get(r[k]) ?? 0) + r.n); return [...m].sort((a, b) => b[1] - a[1]); };
  say(`  text runs: ${runs.length} (${chars} characters)`);
  say(`  families: ${by('family').map(([f, n]) => `${f} ${pct(n, chars)}`).join(', ')}`);
  say(`  weights: ${by('weight').map(([w, n]) => `${w} ${pct(n, chars)}`).join(', ')} (${by('weight').length} in use)`);
  say(`  sizes: ${by('size').slice(0, 8).map(([f, n]) => `${f}px ${pct(n, chars)}`).join(', ')}; under 12 px ${pct(runs.filter((r) => r.size < 12).reduce((s, r) => s + r.n, 0), chars)}, under 14 px ${pct(runs.filter((r) => r.size < 14).reduce((s, r) => s + r.n, 0), chars)}`);
  const up = runs.filter((r) => r.upper).sort((a, b) => b.n - a.n);
  say(`  uppercase runs: ${up.length}${up.length ? ': ' + up.slice(0, 4).map((r) => `"${r.text}" (${r.n})`).join(', ') : ''}`);
  say(`  centred over 1 line: ${runs.filter((r) => r.centred).map((r) => `"${r.text}" (${r.lines} lines)`).join(', ') || 'none'}`);
  const multi = runs.filter((r) => r.lines > 1 && r.size < 20);
  say(`  multi-line body text: ${multi.map((r) => `"${r.text.slice(0, 24)}" ${r.size}px lh ${r.lh.toFixed(2)}`).join('; ') || 'none'}`);
  const tc = await textContrast(page, runs);
  const low = tc.filter((r) => r.mean < 4.5 || r.worst < 4.5).sort((a, b) => a.worst - b.worst);
  const minMean = tc.length ? Math.min(...tc.map((r) => r.mean)) : 99;
  say(`  text contrast: ${tc.length} lines, lowest against the mean ${minMean.toFixed(2)}; under 4.5:1 (mean / worst tenth): ${low.map((r) => `"${r.text.slice(0, 30)}" ${r.size}px ${r.mean.toFixed(2)} / ${r.worst.toFixed(2)}`).join('; ') || 'none'}`);
  const ctl = await controlContrast(page);
  say(`  controls: ${ctl.map((c) => `${c.tag} "${c.label}" ${c.w.toFixed(0)}x${c.h.toFixed(0)} ${c.cr.toFixed(2)}`).join('; ') || 'none'}`);
  const small = ctl.filter((c) => c.tag !== 'input' && c.h < 24);
  if (small.length) say(`  targets under 24 px tall: ${small.map((c) => `"${c.label}" ${c.h.toFixed(0)} px`).join(', ')}`);
  return { name, weights: by('weight').length, families: by('family').length, minText: minMean, lowText: low.length, weakCtl: ctl.filter((c) => c.cr < 3).length, upper: up.length };
}

async function open(q, phone) {
  const ctx = await browser.newContext({ viewport: phone ? PHONE : DESK, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  await page.goto(url(q));
  await page.waitForTimeout(400);
  return { ctx, page };
}
const waitCardReady = (page) => page.waitForFunction(() => { const r = window.__reveal; return r.phase !== 'cards' || (r.face !== 'busy' && (r.face === 'down' || performance.now() >= r.holdUntil)); }, null, { timeout: 20000 });

const summary = [];
try {
  for (const phone of [false, true]) {
    const dev = phone ? 'phone' : 'desktop';
    // pick row, picked, deck, plain face, a Gold hit, summary
    {
      const { ctx, page } = await open('?best=gold&rip=11', phone);
      summary.push(await review(page, `${dev}-1-pick-row`));
      await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(900);
      summary.push(await review(page, `${dev}-2-picked`));
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
      await page.waitForTimeout(500);
      summary.push(await review(page, `${dev}-3-deck`));
      await page.keyboard.press('Enter'); await page.waitForTimeout(700);
      summary.push(await review(page, `${dev}-4-plain-face`));
      // on to the held card: tap until the top card is a held one, then its build and hold
      for (let k = 0; k < 8; k++) {
        await waitCardReady(page);
        const st = await page.evaluate(() => ({ phase: window.__reveal.phase, top: window.__reveal.top, face: window.__reveal.face, held: window.__reveal.lights.some((l) => /bloom/.test(l.what)) }));
        if (st.phase !== 'cards' || st.held) break;
        await page.keyboard.press('Enter'); await page.waitForTimeout(250);
      }
      await page.waitForTimeout(1500);
      summary.push(await review(page, `${dev}-5-gold-hit`));
      for (let k = 0; k < 12; k++) {
        const ph = await page.evaluate(() => window.__reveal.phase);
        if (ph !== 'cards') break;
        await waitCardReady(page);
        await page.keyboard.press('Enter'); await page.waitForTimeout(250);
      }
      await page.waitForFunction(() => window.__reveal.phase === 'done', null, { timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(1200);
      summary.push(await review(page, `${dev}-7-summary`));
      await ctx.close();
    }
    // Zero-Day's terminal
    {
      const { ctx, page } = await open('?best=zeroDay&rip=11', phone);
      await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(700);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
      // tap through until the terminal starts typing, then stop while it types
      let typing = false;
      for (let k = 0; k < 8 && !typing; k++) {
        await waitCardReady(page);
        await page.keyboard.press('Enter'); await page.waitForTimeout(300);
        if ((await page.evaluate(() => window.__reveal.face)) !== 'busy') continue; // a plain card turned
        typing = await page.waitForFunction(() => window.__reveal.events.some((e) => e.terminal) && document.querySelector('.term').textContent.replace(/\s/g, '').length > 30, null, { timeout: 12000, polling: 50 }).then(() => true, () => false);
      }
      await page.waitForTimeout(900);
      summary.push(await review(page, `${dev}-6-zero-day-terminal`));
      await ctx.close();
    }
  }
  say('\n=== summary ===');
  for (const s of summary) say(`${s.name.padEnd(30)} weights ${s.weights}  families ${s.families}  text min ${s.minText.toFixed(2)}  lines<4.5 ${s.lowText}  controls<3:1 ${s.weakCtl}  caps runs ${s.upper}`);
} finally {
  await browser.close();
  writeFileSync(join(OUT, 'review-data.txt'), out.join('\n') + '\n');
}
