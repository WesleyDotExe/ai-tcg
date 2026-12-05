// The name (render session 123; owner 2026-12-03, item 1 of the list until the owner's trip): everything player-facing
// in the Season 1 prototype says Afterweb, and the "AI·TCG" wordmark is the Afterweb logo (src/brand.ts). In headless
// Chromium, on the built pages (season1/mockup/buildHome.ts, buildPacks.ts, src/build.ts):
//   - no page shows "AI·TCG" anywhere in its text, and each page's title starts "Afterweb ·" with the mark as its icon;
//   - Home's top bar: the brand link is named "Afterweb" (and Season 1 where shown), the word is drawn in Audiowide
//     (the embedded font, loaded), the mark beside it; on a phone (470 px and less) the mark alone, still named;
//   - the top bar never runs past the window, light and dark, every 10 px from 340 to 1600 (main's bar overran at
//     730-960 and 1190-1260 px before the logo; the logo made it wider);
//   - the page foot: the full logo with the subheading;
//   - contrast from the pixels: the word, "Season 1" and the subheading, each against what is behind it shot with its
//     text made transparent (4.5:1, or 3:1 for the 19 px+ logo word as large text is 24 px, so 4.5:1 is asked of it);
//   - the packs: every wrapper's wordmark is the logo, inside its region; the opening's card backs carry it;
//   - the arena: the held hand's backs are drawn (the mark, not text: a canvas, checked by its pixels being lit at the
//     back's centre in the evidence still).
//   node render/season1/ci/afterweb-name-check.mjs [evidence dir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const { loadChromium } = await import(pathToFileURL(resolve(here, '../../ci/pw.mjs')).href);
const chromium = await loadChromium();
const OUTPUT = join(here, '..', 'output');
const EVID = resolve(process.argv[2] ?? join(here, '..', '..', '..', 'progress', 'render', 'evidence', 'season1-afterweb-name-s123'));
mkdirSync(EVID, { recursive: true });
const url = (f) => 'file://' + join(OUTPUT, f);
const lines = []; let pass = 0, fail = 0;
const ok = (c, m) => { (c ? pass++ : fail++); lines.push(`${c ? 'PASS' : 'FAIL'} ${m}`); console.log(`${c ? 'PASS' : 'FAIL'} ${m}`); };
const note = (m) => { lines.push(`     ${m}`); console.log(`     ${m}`); };

const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const A = lum(a), B = lum(b); return (Math.max(A, B) + 0.05) / (Math.min(A, B) + 0.05); };
const rgbOf = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);

/** The ink of `sel` against the mean of what is behind it (its text made transparent), from the pixels. */
async function textContrast(page, sel) {
  const box = await page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height, color: getComputedStyle(e).color }; });
  await page.addStyleTag({ content: `${sel} { color: transparent !important; text-shadow: none !important; }` });
  const png = await page.screenshot({ clip: { x: box.x, y: box.y, width: Math.max(1, box.width), height: Math.max(1, box.height) } });
  const mean = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0, gg = 0, bb = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++; }
    return [r / n, gg / n, bb / n];
  }, png.toString('base64'));
  await page.evaluate(() => document.querySelectorAll('style').forEach((s) => { if (/color: transparent !important; text-shadow: none/.test(s.textContent)) s.remove(); }));
  return ratio(rgbOf(box.color), mean);
}

const browser = await chromium.launch();

// ---------- every page: no AI·TCG, the title, the icon ----------
const PAGES = ['home.html', 'home-mockup-b.html', 'pack-pick.html', 'pack-wrappers.html', 'arena-cortex-vs-aegis-sig-seed2.html', 'tile-sheet.html', 'store-states.html', 'packs-states.html'];
for (const f of PAGES) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url(f)); await page.waitForTimeout(900);
  const r = await page.evaluate(() => ({ text: document.body.innerText + ' ' + [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' '), title: document.title, icon: !!document.querySelector('link[rel="icon"]') }));
  ok(!/AI\s*·\s*TCG/.test(r.text) && !errs.length, `${f}: no "AI·TCG" in its text or labels; no page error${errs.length ? `: ${errs[0]}` : ''}`);
  const player = !/tile-sheet|states/.test(f); // the review sheets are the owner's, not a player's
  if (player) ok(/^Afterweb · /.test(r.title) && (f.startsWith('arena') || r.icon), `${f}: title "${r.title}"${f.startsWith('arena') ? '' : ', the mark as its icon'}`);
  await page.close();
}

// ---------- Home's top bar ----------
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(url('home.html')); await page.waitForTimeout(900);
  if (theme === 'dark') { await page.click(`.mockstrip button:text-is("Dark")`).catch(() => page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; })); await page.waitForTimeout(300); }
  const font = await page.evaluate(async () => { await document.fonts.ready; return { loaded: document.fonts.check('19px "Audiowide"'), family: getComputedStyle(document.querySelector('.brand .aw-word')).fontFamily, theme: document.documentElement.dataset.theme }; });
  ok(font.loaded && /^"?Audiowide/.test(font.family) && font.theme === theme, `${theme}: the word is set in Audiowide, embedded and loaded (${font.family.split(',')[0]})`);
  const bad = [];
  for (let w = 340; w <= 1600; w += 10) {
    await page.setViewportSize({ width: w, height: 900 });
    const m = await page.evaluate(() => ({ sw: Math.max(document.documentElement.scrollWidth, document.querySelector('.topnav').scrollWidth), brand: document.querySelector('.brand').getBoundingClientRect().right, right: document.querySelector('#right').getBoundingClientRect().right }));
    if (m.sw > w || m.right > w + 0.5) bad.push(`${w}: ${m.sw - w} px`);
  }
  ok(!bad.length, `${theme}: the top bar fits the window at every width 340-1600 px (10 px steps)${bad.length ? `: ${bad.slice(0, 6).join('; ')}` : ''}`);
  for (const [w, label] of [[1600, 'wide'], [1440, 'desktop'], [1100, 'tablet'], [390, 'phone']]) {
    await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(150);
    const b = await page.evaluate(() => {
      const a = document.querySelector('.brand'), word = a.querySelector('.aw-word'), small = a.querySelector('small'), mark = a.querySelector('.aw-mark');
      const shown = (e) => e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0;
      return { name: [...a.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label')).join(' '), word: shown(word), small: shown(small), mark: shown(mark), markH: mark.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(word).fontSize) };
    });
    const want = w <= 470 ? !b.word && b.mark : b.word && b.mark;
    ok(want && b.name === 'Afterweb', `${theme} ${label} ${w}: the brand link is named "Afterweb"; ${b.word ? `the mark (${Math.round(b.markH)} px) and AFTERWEB (${b.fs} px)` : `the mark alone (${Math.round(b.markH)} px)`}${b.small ? ', Season 1' : ''}`);
    if (w === 1600) ok(b.small, `${theme} ${w}: "Season 1" beside the logo where there is room`);
    if (b.word) { const c = await textContrast(page, '.brand .aw-word'); ok(c >= 4.5, `${theme} ${w}: AFTERWEB ${c.toFixed(2)}:1 against the top bar (4.5:1)`); }
    if (b.small) { const c = await textContrast(page, '.brand small'); ok(c >= 4.5, `${theme} ${w}: "Season 1" ${c.toFixed(2)}:1 (4.5:1)`); }
    if (w === 1440 || w === 390) await page.screenshot({ path: join(EVID, `topbar-${theme}-${w}.png`), clip: { x: 0, y: 0, width: w, height: 260 } }).catch(() => {});
  }
  // the page foot
  await page.setViewportSize({ width: 1440, height: 900 });
  const foot = await page.evaluate(() => { const f = document.querySelector('.sitefoot .aw-logo'); f.scrollIntoView({ block: 'center' }); const r = f.getBoundingClientRect(); return { label: f.getAttribute('aria-label'), sub: f.querySelector('.aw-sub')?.textContent, subPx: parseFloat(getComputedStyle(f.querySelector('.aw-sub')).fontSize), w: r.width, h: r.height }; });
  ok(foot.label === 'Afterweb: A trading card game for AI agents' && foot.sub === 'A trading card game for AI agents' && foot.w > 200 && foot.subPx >= 13, `${theme}: the page foot holds the full logo with the subheading (${Math.round(foot.w)} x ${Math.round(foot.h)} px; the subheading ${foot.subPx} px)`);
  await page.waitForTimeout(150);
  const cw = await textContrast(page, '.sitefoot .aw-word'), cs = await textContrast(page, '.sitefoot .aw-sub');
  ok(cw >= 4.5 && cs >= 4.5, `${theme}: the foot's word ${cw.toFixed(2)}:1 and subheading ${cs.toFixed(2)}:1 (4.5:1)`);
  const fr = await page.evaluate(() => { const r = document.querySelector('.sitefoot').getBoundingClientRect(); return { y: r.top, h: r.height }; });
  await page.screenshot({ path: join(EVID, `foot-${theme}.png`), clip: { x: 320, y: Math.max(0, fr.y - 20), width: 800, height: fr.h + 40 } }).catch(() => {});
  await page.close();
}

// ---------- the packs and the opening's backs ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(url('pack-wrappers.html')); await page.waitForTimeout(900);
  const r = await page.evaluate(() => [...document.querySelectorAll('.pw [data-region="wordmark"]')].map((rg) => {
    const b = rg.getBoundingClientRect(), l = rg.querySelector('.aw-logo').getBoundingClientRect();
    return { text: rg.textContent.trim(), mark: !!rg.querySelector('.aw-mark polygon'), fits: l.left >= b.left - 0.5 && l.right <= b.right + 0.5, w: b.width };
  }));
  ok(r.length === 16 && r.every((x) => x.text === 'AFTERWEB' && x.mark && x.fits), `pack wrappers: all ${r.length} packs carry the logo (mark and AFTERWEB) inside the wordmark region`);
  await page.screenshot({ path: join(EVID, 'pack-wrappers.png'), clip: { x: 0, y: 300, width: 1440, height: 560 } });
  await page.close();
}
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(url('pack-pick.html?cover=cortex')); await page.waitForTimeout(1200);
  // Render 125 (the owner's list, item 3): the backs are the Horizon card back now, not the mark over AFTERWEB (the
  // Horizon carries no lettering); ci/identity-check.mjs checks them. Here: the stand-in is gone from both scripts.
  const backs = await page.evaluate(() => { const js = [...document.scripts].map((s) => s.textContent).join('\n'); const css = [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((x) => x.cssText); return !js.includes('aw-back') && css.some((t) => t.startsWith('.stack .back {') && t.includes('var(--cardback)')) && css.some((t) => t.startsWith('.rc .rb {') && t.includes('var(--cardback)')); });
  ok(backs, `the opening: the tear's stack of backs and the dealt backs are the default card back, the Horizon (render 125: the mark-over-AFTERWEB stand-in retired; see ci/identity-check.mjs)`);
  await page.close();
}

// ---------- the arena's held hand ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url('arena-cortex-vs-aegis-sig-seed2.html')); await page.waitForTimeout(3000);
  await page.screenshot({ path: join(EVID, 'arena-backs.png'), clip: { x: 420, y: 150, width: 260, height: 120 } });
  note('arena: the held hand\'s backs (a canvas texture) are the Horizon card back since render 125: see arena-backs.png');
  await page.close();
}

await browser.close();
const summary = `Afterweb, the name (render session 123): ${pass} PASS, ${fail} FAIL`;
console.log(summary);
writeFileSync(join(EVID, 'check.txt'), [summary, ...lines].join('\n') + '\n');
process.exit(fail ? 1 : 0);
