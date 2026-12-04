// The opening's ways out and on (render session 122, a hardening pass on the owner's approved items):
//   - the owner's call 4 on render 98 (2026-11-29): "Open another" goes straight into the next waiting pack's row;
//     when none wait it reads "Get packs" and goes to the Store;
//   - render 116's finding 6 (the NN/g review, "user control and freedom"): a "Cards & Store" back link at the pick
//     page's top left, and Done going there.
// In headless Chromium, from Home's own link: Nova (weeks in, several packs waiting) opens a pack from Cards & Store;
// the pick page carries the owner, theme and count; the summary says how many more wait and its Open another opens
// the next row with one fewer; at the last pack the summary reads Get packs, which lands on the Store section of
// Cards & Store, focused; Done lands on Cards & Store; the back link leaves before a pick. Each link is 44 px tall or
// more, on screen on a phone, and its text 4.5:1 or more on its fill (from the pixels). Fails on any miss.
//
//   node render/season1/ci/opening-exits-check.mjs [outDir]

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const out = resolve(process.argv[2] ?? join(season1, '../../progress/render/evidence/season1-opening-exits-s122'));
mkdirSync(out, { recursive: true });
const { loadChromium } = await import(pathToFileURL(resolve(season1, '../ci/pw.mjs')).href);
const chromium = await loadChromium();
const browser = await chromium.launch();
const OUT = pathToFileURL(join(season1, 'output')).href + '/';

const lines = [];
let pass = 0, fail = 0;
const ok = (cond, what) => { if (cond) pass++; else fail++; lines.push(`${cond ? 'PASS' : 'FAIL'} ${what}`); return cond; };
const DESK = { width: 1280, height: 900 }, PHONE = { width: 390, height: 844 };
const shot = (page, name) => page.screenshot({ path: join(out, name), type: 'jpeg', quality: 84 });
const rel = (u) => decodeURIComponent(String(u).replace(OUT, ''));

async function context(phone) {
  const ctx = await browser.newContext({ viewport: phone ? PHONE : DESK, deviceScaleFactor: 1, hasTouch: !!phone, isMobile: !!phone, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return { ctx, page, errors };
}
// Pick (Enter), tear (Enter), then Enter through every card until the summary's links take focus.
async function openPack(page) {
  await page.waitForFunction(() => window.__row && document.querySelector('.slot'), null, { timeout: 8000 });
  await page.focus('#pick'); await page.keyboard.press('Enter'); await page.waitForTimeout(650);
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__reveal.phase === 'cards', null, { timeout: 8000 });
  for (let k = 0; k < 40; k++) {
    if ((await page.evaluate(() => window.__reveal.phase)) !== 'cards') break;
    await page.waitForFunction(() => { const r = window.__reveal; return r.phase !== 'cards' || (r.face !== 'busy' && (r.face === 'down' || performance.now() >= r.holdUntil)); }, null, { timeout: 20000 });
    if ((await page.evaluate(() => window.__reveal.phase)) !== 'cards') break;
    await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  }
  await page.waitForFunction(() => window.__reveal.phase === 'done', null, { timeout: 8000 });
}
const summaryState = (page) => page.evaluate(() => {
  const acts = [...document.querySelectorAll('.sumbar .acts a')].map((a) => { const r = a.getBoundingClientRect(); return { act: a.dataset.act, text: a.textContent.trim(), href: a.getAttribute('href'), h: r.height, inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, primary: a.classList.contains('primary') }; });
  return { acts, left: document.querySelector('.sumbar .left')?.textContent ?? null, focus: document.activeElement?.dataset?.act ?? null, note: document.getElementById('note').textContent };
});
// Text contrast from the pixels: the link's text against its own fill (the text made transparent for the second shot).
async function textContrast(page, sel) {
  const box = await page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + 4, y: r.top + 4, width: r.width - 8, height: r.height - 8 }; }, sel);
  const grab = async () => page.screenshot({ clip: box, type: 'png' });
  const withText = await grab();
  await page.evaluate((s) => { document.querySelector(s).style.color = 'transparent'; }, sel);
  const without = await grab();
  await page.evaluate((s) => { document.querySelector(s).style.color = ''; }, sel);
  return page.evaluate(async ([a, b]) => {
    const load = (b64) => new Promise((res) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); res(x.getImageData(0, 0, i.width, i.height).data); }; i.src = 'data:image/png;base64,' + b64; });
    const A = await load(a), B = await load(b);
    const L = (r, g, bl) => { const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
    let bg = 0, n = 0; for (let i = 0; i < B.length; i += 4) { bg += L(B[i], B[i + 1], B[i + 2]); n++; } bg /= n;
    // the text: the pixels that differ most from the fill (the glyphs' cores)
    const d = []; for (let i = 0; i < A.length; i += 4) { const l = L(A[i], A[i + 1], A[i + 2]); if (Math.abs(l - L(B[i], B[i + 1], B[i + 2])) > 0.02) d.push(l); }
    d.sort((p, q) => Math.abs(q - bg) - Math.abs(p - bg));
    const core = d.slice(0, Math.max(1, Math.round(d.length * 0.2)));
    const t = core.reduce((s, x) => s + x, 0) / core.length;
    return (Math.max(t, bg) + 0.05) / (Math.min(t, bg) + 0.05);
  }, [withText.toString('base64'), without.toString('base64')]);
}

// ---------- from Home: Nova opens a pack from Cards & Store; the pick page carries owner, theme and count ----------
{
  const { ctx, page, errors } = await context(false);
  await page.goto(OUT + 'home.html?owner=nova&theme=dark#/cards');
  await page.waitForSelector('#packs');
  const waiting = await page.evaluate(() => window.SHELL.D.owners.nova.shell.waiting);
  ok(waiting >= 2, `Nova has ${waiting} packs waiting (the fixture's wallet), so the walk has a next pack`);
  await page.click('#packs a[data-step="open"]');
  await page.waitForURL(/pack-pick\.html/);
  const q = new URL(page.url()).searchParams;
  ok(q.get('owner') === 'nova' && q.get('theme') === 'dark' && Number(q.get('waiting')) === waiting, `Home's "Open a pack" carries the owner, theme and count to the pick row (${rel(page.url())})`);
  const back = await page.evaluate(() => { const a = document.getElementById('back'), r = a.getBoundingClientRect(); return { text: a.textContent.trim(), href: a.getAttribute('href'), x: r.left, y: r.top, h: r.height, first: document.querySelector('main').firstElementChild.contains(a) }; });
  ok(back.text === '← Cards & Store' && back.href === 'home.html?owner=nova&theme=dark#/cards' && back.first && back.x < 40 && back.y < 60 && back.h >= 44,
    `the back link "${back.text}" is the page's first thing, top left (${Math.round(back.x)}, ${Math.round(back.y)}), ${Math.round(back.h)} px tall, to ${back.href}`);
  const cBack = await textContrast(page, '#back');
  ok(cBack >= 4.5, `the back link's text on its fill ${cBack.toFixed(2)}:1 (4.5:1 or more, from the pixels)`);
  await shot(page, 'pick-back-link-desktop.jpg');
  // the first pack: more wait, so Open another into the next row
  await openPack(page);
  let s = await summaryState(page);
  const again = s.acts.find((a) => a.act === 'again'), done = s.acts.find((a) => a.act === 'done');
  ok(s.left === `${waiting - 1 === 1 ? '1 more pack' : `${waiting - 1} more packs`} waiting` && again?.primary && again.text === 'Open another' && done?.text === 'Done' && s.acts.length === 2,
    `the summary says "${s.left}" and offers ${s.acts.map((a) => `"${a.text}"${a.primary ? ' (primary)' : ''}`).join(' and ')}`);
  ok(again && again.href === `pack-pick.html?owner=nova&theme=dark&cover=cortex&waiting=${waiting - 1}` && done.href === 'home.html?owner=nova&theme=dark#/cards',
    `Open another goes to the next pack's row (${again?.href}); Done to Cards & Store (${done?.href})`);
  ok(s.focus === 'again' && /more packs? waiting\.$/.test(s.note), `focus lands on Open another; the status line says the count too ("${s.note}")`);
  ok(s.acts.every((a) => a.h >= 44 && a.inView), `both links 44 px tall or more (${s.acts.map((a) => Math.round(a.h)).join(', ')}) and on screen`);
  const cPri = await textContrast(page, '.sumbar .acts a.primary'), cDone = await textContrast(page, '.sumbar .acts a[data-act="done"]');
  ok(cPri >= 4.5 && cDone >= 4.5, `the links' text on their fills: Open another ${cPri.toFixed(2)}:1, Done ${cDone.toFixed(2)}:1 (4.5:1 or more, from the pixels)`);
  await shot(page, 'summary-open-another-desktop.jpg');
  await page.click('.sumbar .acts a[data-act="again"]');
  await page.waitForFunction(() => window.__reveal && window.__reveal.phase === 'none' && document.querySelectorAll('.slot').length === 7, null, { timeout: 8000 });
  const q2 = new URL(page.url()).searchParams;
  ok(Number(q2.get('waiting')) === waiting - 1 && q2.get('owner') === 'nova', `Open another opened a fresh row of seven packs, nothing picked (waiting ${q2.get('waiting')})`);
  // walk the rest down to the last pack (the stand-in counts what's left, as the wallet does)
  let guard = 0;
  while (Number(new URL(page.url()).searchParams.get('waiting')) > 1 && guard++ < 20) {
    await openPack(page);
    await page.click('.sumbar .acts a[data-act="again"]');
    await page.waitForFunction(() => window.__reveal && window.__reveal.phase === 'none' && document.querySelectorAll('.slot').length === 7, null, { timeout: 8000 });
  }
  await openPack(page);
  s = await summaryState(page);
  const get = s.acts.find((a) => a.act === 'getpacks');
  ok(s.left === 'No more packs waiting' && get?.primary && get.text === 'Get packs' && !s.acts.some((a) => a.act === 'again') && s.focus === 'getpacks',
    `the last pack's summary says "${s.left}" and offers ${s.acts.map((a) => `"${a.text}"${a.primary ? ' (primary, focused)' : ''}`).join(' and ')}`);
  ok(get?.href === 'home.html?owner=nova&theme=dark&at=store#/cards', `Get packs goes to the Store (${get?.href})`);
  await shot(page, 'summary-get-packs-desktop.jpg');
  await page.click('.sumbar .acts a[data-act="getpacks"]');
  await page.waitForURL(/home\.html/);
  await page.waitForSelector('#store');
  await page.waitForTimeout(300);
  const land = await page.evaluate(() => ({ focus: document.activeElement?.id, top: Math.round(document.getElementById('store').getBoundingClientRect().top), owner: window.SHELL.st.owner, theme: document.documentElement.dataset.theme, h1: document.querySelector('main h1')?.textContent }));
  ok(land.focus === 'store' && land.top >= -2 && land.top < 120 && land.owner === 'nova' && land.theme === 'dark',
    `Get packs lands on ${land.h1}'s Store section, its heading at the top (${land.top} px) and focused (${land.focus}), still Nova in dark`);
  await shot(page, 'get-packs-lands-on-store.jpg');
  ok(errors.length === 0, `no page errors on the walk${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// ---------- Done, and the back link before a pick ----------
{
  const { ctx, page, errors } = await context(false);
  await page.goto(OUT + 'pack-pick.html?owner=nova&waiting=4');
  await openPack(page);
  await page.click('.sumbar .acts a[data-act="done"]');
  await page.waitForURL(/home\.html/);
  await page.waitForSelector('#packs');
  const d = await page.evaluate(() => ({ hash: location.hash, owner: window.SHELL.st.owner, y: scrollY, h1: document.querySelector('main h1')?.textContent }));
  ok(d.hash === '#/cards' && d.owner === 'nova' && d.y === 0 && d.h1 === 'Cards & Store', `Done lands on ${d.h1} at its top (Packs first), Nova's`);
  await page.goto(OUT + 'pack-pick.html?owner=wren');
  await page.click('#back');
  await page.waitForURL(/home\.html/);
  await page.waitForSelector('#packs');
  const b = await page.evaluate(() => ({ hash: location.hash, owner: window.SHELL.st.owner }));
  ok(b.hash === '#/cards' && b.owner === 'wren', `the back link leaves before a pick, to Cards & Store (${b.owner}'s)`);
  // a direct visit (no Home): the stand-in's three, so the summary offers Open another
  await page.goto(OUT + 'pack-pick.html');
  await openPack(page);
  const s = await summaryState(page);
  ok(s.left === '2 more packs waiting' && s.acts[0].href === 'pack-pick.html?cover=cortex&waiting=2' && s.acts[1].href === 'home.html#/cards', `a direct visit: "${s.left}", ${s.acts.map((a) => a.href).join(' / ')}`);
  ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

// ---------- the phone ----------
{
  const { ctx, page, errors } = await context(true);
  await page.goto(OUT + 'pack-pick.html?owner=nova&waiting=1');
  const back = await page.evaluate(() => { const r = document.getElementById('back').getBoundingClientRect(); return { x: r.left, y: r.top, h: r.height, w: r.width }; });
  ok(back.x >= 12 && back.y < 60 && back.h >= 44 && back.x + back.w <= 390, `phone: the back link top left (${Math.round(back.x)}, ${Math.round(back.y)}), ${Math.round(back.h)} px tall`);
  await shot(page, 'pick-back-link-phone.jpg');
  await openPack(page);
  const s = await summaryState(page);
  ok(s.acts.map((a) => a.text).join() === 'Get packs,Done' && s.acts.every((a) => a.h >= 44 && a.inView), `phone: one pack waiting, its summary offers ${s.acts.map((a) => `"${a.text}" (${Math.round(a.h)} px, ${a.inView ? 'on screen' : 'OFF SCREEN'})`).join(' and ')}`);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  ok(wide, 'phone: no sideways scroll at the summary');
  await shot(page, 'summary-get-packs-phone.jpg');
  ok(errors.length === 0, `phone: no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

await browser.close();
lines.push('', `${pass} PASS, ${fail} FAIL`);
writeFileSync(join(out, 'check.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(fail ? 1 : 0);
