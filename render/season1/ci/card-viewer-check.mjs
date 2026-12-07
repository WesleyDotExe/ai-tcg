// The final hardening and summary pass (render session 121), checked in headless Chromium. It measures, never assumes:
//   - the card viewer on Cards & Store (owner 2026-12-02, call 4 on render 114): every place in the binder is a button
//     that opens it; a held card (Acid Drone: three standard pack copies) shows its copies, Craft off at the playable
//     limit with the reason, Salvage's stepper and pay; a salvage that would leave a saved deck short says so in the
//     confirm and sends confirmDeckImpact; Cancel changes nothing; an empty place shows the card greyed, "Not held yet"
//     and Craft's price or how many pack points short; a version chip opens that version; Previous / Next and the
//     arrow keys walk the places the filters show; Tab stays inside; Escape closes and focus returns to the place;
//     a new owner's starter copies say why they can't be salvaged;
//   - the viewer's fit at 1440, 1280, 1024 and a phone (390 px), both themes: inside the viewport, nothing sideways, no
//     text under 11 px, every button 24 px or more; text contrast from the pixels (4.5:1, 3:1 for 24 px and up);
//   - render 116's three decisions (owner 2026-12-02): Claim free pack on Cards & Store's Packs (the page's one filled
//     button while a pack waits; it says what happened and stays on the page); "Open Agent" on the empty Match history
//     (it opens the Agent page); the Placement sub-line on Ladder M and L inside the tile; "(for crafting)" in the top
//     bar, which still fits on one line at 1280 and 1440 px;
//   - the Alerts panel is solid (render 119's debt): its fill opaque, and a band of bare panel calmer than main's page
//     (MAIN_PAGE=path to main's built home.html), its text 4.5:1 from the pixels;
//   - no page errors and no outside requests anywhere.
// Stills (with squint and greyscale for the design review's Part A): progress/render/evidence/season1-hardening-s121/.
//   node render/season1/ci/card-viewer-check.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = join(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-hardening-s121'));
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
const head = (s) => lines.push('', `## ${s}`);

const chromium = await loadPlaywright();
const browser = await chromium.launch();
const allErrors = [], allOutside = [];

async function open({ width = 1440, height = 1000, theme = 'light', owner = 'nova', hash = '#/cards', url = PAGE, phone = false } = {}) {
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => allErrors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') allErrors.push(m.text()); });
  page.on('request', (r) => { if (!/^(file|data|blob):/.test(r.url())) allOutside.push(r.url()); });
  await page.goto(`${url}?theme=${theme}&owner=${owner}${hash}`);
  await page.waitForSelector(hash === '#/cards' ? '.cs' : '.ugrid');
  await page.waitForTimeout(300);
  return { ctx, page };
}

/** A still, and its squint (7 px blur) and greyscale twins, for the design review. */
async function stills(page, name, clip) {
  const png = await page.screenshot(clip ? { clip } : {});
  const b64 = png.toString('base64');
  await page.screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 84, ...(clip ? { clip } : {}) });
  const ctx = await browser.newContext({ viewport: { width: Math.round(clip?.width ?? page.viewportSize().width), height: Math.round(clip?.height ?? page.viewportSize().height) }, deviceScaleFactor: 1 });
  const p = await ctx.newPage();
  for (const [suffix, filter] of [['squint', 'blur(7px)'], ['grey', 'grayscale(1)']]) {
    await p.setContent(`<body style="margin:0"><img src="data:image/png;base64,${b64}" style="display:block;filter:${filter}"></body>`);
    await p.waitForTimeout(100);
    await p.screenshot({ path: join(OUT, `${name}-${suffix}.jpg`), type: 'jpeg', quality: 80 });
  }
  await ctx.close();
}

/** Text contrast from the pixels inside a root: each text leaf held against the mean of its box with all text made
 * transparent (the same method as ci/contrast.mjs, for a dialog or a panel rather than a tile). */
async function textContrast(page, rootSel) {
  const leaves = await page.$$eval(`${rootSel} *`, (els) => els.filter((e) => {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return false;
    if (e.closest('.cface, svg, [aria-hidden="true"]')) return false;
    // WCAG 1.4.3 exempts an inactive control (a disabled stepper end, a Craft at its limit).
    if (e.closest('button:disabled')) return false;
    return [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
  }).map((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: r.left, y: r.top, w: r.width, h: r.height, color: s.color, size: parseFloat(s.fontSize), weight: +s.fontWeight, text: e.textContent.trim().slice(0, 40), opacity: +s.opacity }; }).filter((l) => l.w > 2 && l.h > 2));
  await page.addStyleTag({ content: `${rootSel}.__nt, ${rootSel}.__nt * { color: transparent !important; caret-color: transparent !important; }` });
  await page.$eval(rootSel, (e) => e.classList.add('__nt'));
  await page.waitForTimeout(60);
  const png = (await page.screenshot()).toString('base64');
  await page.$eval(rootSel, (e) => e.classList.remove('__nt'));
  return page.evaluate(async ({ png, leaves }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    const out = [];
    for (const l of leaves) {
      const d = g.getImageData(Math.max(0, Math.round(l.x)), Math.max(0, Math.round(l.y)), Math.max(1, Math.round(l.w)), Math.max(1, Math.round(l.h))).data;
      let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; }
      const bg = lum(r / n, gg / n, b / n);
      // rgb(r, g, b) is 0-255; color(srgb r g b / a) (what color-mix computes to) is 0-1 (as ci/contrast.mjs).
      const m = l.color.match(/[\d.]+/g).map(Number).map((v, i) => (l.color.startsWith('color(') && i < 3 ? v * 255 : v));
      const a = (m[3] ?? 1) * l.opacity;
      const fg = lum(m[0] * a + (r / n) * (1 - a), m[1] * a + (gg / n) * (1 - a), m[2] * a + (b / n) * (1 - a));
      const ratio = (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
      const large = l.size >= 24 || (l.size >= 18.66 && l.weight >= 700);
      out.push({ ratio, need: large ? 3 : 4.5, text: l.text });
    }
    return out;
  }, { png, leaves });
}

async function fit(page, sel) {
  return page.evaluate((sel) => {
    const box = document.querySelector(sel).getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    let small = [], tinyBtn = [], out = 0;
    for (const e of document.querySelectorAll(`${sel} *`)) {
      if (!e.offsetParent || e.closest('.cface')) continue;
      const r = e.getBoundingClientRect(); if (!r.width) continue;
      if (r.right > vw + 0.5 || r.left < -0.5) out++;
      const t = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (t && parseFloat(getComputedStyle(e).fontSize) < 11) small.push(e.textContent.trim().slice(0, 20));
      if (e.matches('button') && (r.width < 24 || r.height < 24)) tinyBtn.push(e.id || e.textContent.trim().slice(0, 12));
    }
    return { box: { l: Math.round(box.left), r: Math.round(box.right), w: Math.round(box.width) }, vw, out, small, tinyBtn, sideways: document.documentElement.scrollWidth > vw };
  }, sel);
}

const dlg = '#cvw .cvw';
const viewerState = (page) => page.evaluate(() => {
  const b = document.getElementById('cvw'), a = document.activeElement;
  return { open: !b.hidden, title: document.getElementById('cvw-t')?.textContent ?? '', focus: a?.id || a?.dataset?.view || a?.tagName, inside: b.contains(a), text: document.getElementById('cvw-in')?.innerText.replace(/\s+/g, ' ') ?? '', drawn: !!document.querySelector('#cvw .cface[data-drawn]') };
});

/* ---------------------------------------------------------------- the card viewer: Nova */
head('The card viewer (Nova, light, 1440 px)');
{
  const { ctx, page } = await open();
  const counts = await page.evaluate(() => ({ places: document.querySelectorAll('.cs .bs').length, opens: document.querySelectorAll('.cs .bs > .bopen[data-view]').length, entries: window.S1_CARDS.viewer.entries.length }));
  ok(counts.places === counts.opens && counts.places >= 124, `every place in the binder is a button that opens the viewer (${counts.opens} of ${counts.places}; ${counts.entries} entries)`);
  // A held card: Acid Drone, three standard pack copies.
  await page.click('[data-view="base:SW-104"]');
  let s = await viewerState(page);
  const role = await page.$eval(dlg, (e) => [e.getAttribute('role'), e.getAttribute('aria-modal'), e.getAttribute('aria-labelledby')].join(' '));
  ok(s.open && role === 'dialog true cvw-t', `a click opens a modal dialog named by the card (${role})`);
  ok(s.title === 'Acid Drone' && s.focus === 'cvw-x', `it shows the card and focus starts on Close (title "${s.title}", focus ${s.focus})`);
  ok(s.drawn, 'the card is drawn large by the site\'s face bundle');
  ok(/You hold 3/.test(s.text) && (s.text.match(/Standard · From a pack/g) ?? []).length === 3, 'You hold 3: three Standard copies, each "From a pack"');
  ok(/Craft · 80 pack points/.test(s.text) && await page.$eval('#cvw-craft', (b) => b.disabled) && /crafting stops at the playable limit of 3/.test(s.text), 'Craft: 80 pack points, off at the playable limit, with the reason');
  ok(/Salvage 1 · \+10 pack points/.test(s.text) && /3 of 3 can be salvaged, 10 pack points each/.test(s.text), 'Salvage: the stepper at 1, +10 pack points, 3 of 3 can be salvaged');
  await page.click('#cvw-plus');
  s = await viewerState(page);
  ok(/Salvage 2 · \+20 pack points/.test(s.text) && s.inside, `+ raises it to 2 (+20), focus stays in the dialog (${s.focus})`);
  await page.click('#cvw-salv');
  s = await viewerState(page);
  ok(/Salvage\? 2 copies of Acid Drone for 20 pack points\. You'll hold 1\./.test(s.text) && /can't be undone/.test(s.text) && s.focus === 'cvw-yes', `Salvage asks first, in Season 0's words ("${(s.text.match(/Salvage\? [^.]*\.[^.]*\./) ?? [''])[0]}"), focus on its button`);
  await page.click('#cvw-no');
  s = await viewerState(page);
  ok(/Nothing changed\./.test(s.text), 'Cancel: "Nothing changed."');
  await stills(page, 'viewer-held-light-1440');
  // A version chip: Acid Drone's Glitch (held).
  const chip = await page.$('[data-cvw-go="glitch:SW-104"]');
  ok(!!chip, 'the Versions row offers Acid Drone\'s Glitch version');
  if (chip) { await chip.click(); s = await viewerState(page); ok(/Glitch · 106\/124/.test(s.text) && /Glitch versions can't be crafted/.test(s.text) && !/Salvage 1/.test(s.text), 'the chip opens the Glitch place: its caption, no craft (packs only), no salvage'); }
  // A card a saved deck uses, salvaged to below what the deck uses: the confirm names the deck, the send confirms it.
  const used = await page.evaluate(() => window.S1_CARDS.viewer.entries.find((e) => e.salvage && e.salvage.max > 0 && e.salvage.decks.some((d) => d.uses > e.salvage.owned - e.salvage.max))?.key);
  ok(!!used, `a card that a saved deck uses can be salvaged below the deck's count (${used})`);
  if (used) {
    await page.evaluate((k) => window.S1_CARDS.openView(k), used);
    for (let i = 0; i < 5; i++) { const p = await page.$('#cvw-plus:not([disabled])'); if (!p) break; await p.click(); }
    await page.click('#cvw-salv');
    s = await viewerState(page);
    ok(/would be short until you hold the copies again or change/.test(s.text), 'the confirm says which saved deck would be short');
    await page.click('#cvw-yes');
    s = await viewerState(page);
    ok(/Prototype: the site sends POST \/api\/collection\/cards\/[A-Z]+-\d+\/salvage \{ quantity: \d, confirmDeckImpact: true \}/.test(s.text), 'confirmed, it names the request with confirmDeckImpact: true; nothing is salvaged here');
    await stills(page, 'viewer-salvage-deck-light-1440');
  }
  // An empty place.
  const miss = await page.evaluate(() => window.S1_CARDS.viewer.entries.find((e) => e.key.startsWith('base:') && !e.held && e.craft.cost !== null).key);
  await page.keyboard.press('Escape');
  await page.click(`[data-view="${miss}"]`);
  s = await viewerState(page);
  const greyed = await page.$eval('.cvw-card', (e) => e.classList.contains('missing') && getComputedStyle(e.querySelector('.cface')).filter.includes('grayscale'));
  ok(greyed && /Not held yet/.test(s.text) && /Not in your collection yet/.test(s.text), `an empty place (${miss}): the card greyed, "Not held yet"`);
  ok(/Craft · \d+ pack points/.test(s.text) && /(pack points short: you have 65|Makes one standard copy)/.test(s.text) && /You have 65 pack points/.test(s.text), 'Craft shows its price and how many pack points short, and the balance');
  await stills(page, 'viewer-missing-light-1440');
  // Previous / Next and the arrow keys walk the places the filters show.
  const t0 = s.title;
  await page.keyboard.press('ArrowRight'); const t1 = (await viewerState(page)).title;
  await page.keyboard.press('ArrowLeft'); const t2 = (await viewerState(page)).title;
  ok(t1 !== t0 && t2 === t0, `→ and ← move to the next place and back (${t0} → ${t1} → ${t2})`);
  // Tab stays inside.
  let out = 0; for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); if (!(await viewerState(page)).inside) out++; }
  await page.keyboard.down('Shift'); for (let i = 0; i < 10; i++) { await page.keyboard.press('Tab'); if (!(await viewerState(page)).inside) out++; } await page.keyboard.up('Shift');
  ok(out === 0, `Tab and Shift+Tab stay inside the dialog (35 presses, ${out} outside)`);
  await page.keyboard.press('Escape');
  s = await viewerState(page);
  ok(!s.open && s.focus === miss, `Escape closes it and focus returns to the place (${s.focus})`);
  // Filters: with Owned, Next walks only the held places.
  await page.click('[data-bshow="owned"]');
  const firstOwned = await page.$eval('.cs .bblock:not([hidden]) .bs:not([hidden]) [data-view]', (b) => b.dataset.view);
  await page.click(`[data-view="${firstOwned}"]`);
  let allHeld = true; for (let i = 0; i < 6; i++) { await page.keyboard.press('ArrowRight'); const k = await page.evaluate(() => window.S1_CARDS.view.key); allHeld = allHeld && (await page.evaluate((k) => window.S1_CARDS.viewer.entries.find((e) => e.key === k).held, k)); }
  ok(allHeld, 'with Owned picked, Next walks only the places held');
  await page.mouse.click(10, 10);
  ok(!(await viewerState(page)).open, 'a click on the backdrop closes it');
  // Keyboard: Enter on a place opens it.
  await page.focus(`[data-view="${firstOwned}"]`); await page.keyboard.press('Enter');
  ok((await viewerState(page)).open, 'Enter on a place opens it');
  await ctx.close();
}

head('The card viewer (Wren, a new owner: starter copies)');
{
  const { ctx, page } = await open({ owner: 'wren' });
  const k = await page.evaluate(() => window.S1_CARDS.viewer.entries.find((e) => e.key.startsWith('base:') && e.held).key);
  await page.click(`[data-view="${k}"]`);
  const s = await viewerState(page);
  ok(/Starter deck/.test(s.text) && /Account-bound/.test(s.text) && /Nothing to salvage/.test(s.text) && /Account-bound \(starter copy\): it can be played, never salvaged/.test(s.text), `a starter copy (${s.title}): Account-bound, nothing to salvage, and why`);
  ok(/0 pack points short: you have 0|pack points short: you have 0|crafting stops/.test(s.text), 'Craft says how many pack points short (Wren has 0)');
  await stills(page, 'viewer-starter-wren-light-1440');
  await ctx.close();
}

head('The viewer\'s fit and contrast');
for (const theme of ['light', 'dark']) {
  for (const w of [1440, 1280, 1024, 'phone']) {
    const { ctx, page } = await open({ theme, width: w === 'phone' ? 390 : w, phone: w === 'phone' });
    await page.click('[data-view="base:SW-104"]');
    await page.waitForTimeout(150);
    const f = await fit(page, dlg);
    ok(f.out === 0 && !f.sideways && !f.small.length && !f.tinyBtn.length, `${theme} ${w}: inside the viewport (${f.box.l}-${f.box.r} of ${f.vw} px), nothing sideways, no text under 11 px${f.small.length ? ` (${f.small.join(', ')})` : ''}, no button under 24 px${f.tinyBtn.length ? ` (${f.tinyBtn.join(', ')})` : ''}`);
    if (w === 1440 || w === 'phone') {
      // Measured with the whole dialog on screen: a viewport tall enough, the backdrop scrolled to its top.
      await page.setViewportSize({ width: w === 'phone' ? 390 : w, height: 2600 });
      await page.evaluate(() => { document.getElementById('cvw').scrollTop = 0; });
      await page.waitForTimeout(150);
      const c = await textContrast(page, dlg);
      const worst = c.reduce((a, b) => (b.ratio / b.need < a.ratio / a.need ? b : a));
      ok(c.every((x) => x.ratio >= x.need), `${theme} ${w}: every text line in the viewer ${worst.need}:1 or more from the pixels (lowest ${worst.ratio.toFixed(2)}:1, "${worst.text}"; ${c.length} lines)`);
      await stills(page, `viewer-${theme}-${w}`, await page.$eval(dlg, (e) => { const r = e.getBoundingClientRect(); return { x: 0, y: 0, width: document.documentElement.clientWidth, height: Math.ceil(r.bottom + 40) }; }));
    }
    await ctx.close();
  }
}

/* ---------------------------------------------------------------- render 116's three decisions */
head('Render 116\'s decisions (owner 2026-12-02)');
{
  const { ctx, page } = await open();
  const pri = await page.$$eval('.cs .btn.pri', (b) => b.map((x) => x.textContent.trim()));
  ok(pri.length === 1 && pri[0] === 'Claim free pack', `Cards & Store: Claim free pack is the page's one filled button while a pack waits (${pri.join(', ')})`);
  await page.click('.cs [data-step="claim"]');
  await page.waitForTimeout(150);
  const said = await page.evaluate(() => ({ hash: location.hash, said: document.querySelector('.cs .said')?.textContent ?? '' }));
  ok(said.hash === '#/cards' && /Claimed \(prototype: the site sends POST \/api\/packs\/daily\/claim\)/.test(said.said), `Claim says what happened and stays on Cards & Store (${said.hash})`);
  await stills(page, 'cards-packs-claim-light-1440', await page.$eval('#packs', (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top + scrollY, width: r.width, height: r.height }; }).then((c) => ({ ...c, y: Math.max(0, c.y - 0) })));
  await ctx.close();
}
{
  const { ctx, page } = await open({ owner: 'wren', hash: '#/home' });
  const b = await page.$('.tile[data-tile="history"] button[data-go="agent"]');
  ok(!!b && (await b.textContent()).trim() === 'Open Agent', 'the empty Match history\'s button reads "Open Agent"');
  if (b) { await b.click(); await page.waitForTimeout(200); ok(await page.evaluate(() => location.hash === '#/agent'), 'and it opens the Agent page'); }
  await ctx.close();
}
for (const size of ['M', 'L']) {
  const { ctx, page } = await open({ owner: 'wren', hash: '#/home' });
  // Resize Ladder through Edit board's own buttons when the board doesn't have it at this size.
  const cur = await page.$eval('.tile[data-tile="ladder"]', (t) => t.dataset.size);
  if (cur !== size) {
    await page.click('#edit');
    await page.click(`.tile[data-tile="ladder"] .edit [data-sz="${size}"]`);
    await page.click('#edit');
    await page.waitForTimeout(200);
  }
  const r = await page.$eval('.tile[data-tile="ladder"]', (t) => {
    const w = t.querySelector('.plw'); const tb = t.getBoundingClientRect();
    if (!w) return { size: t.dataset.size, none: true };
    const b = w.getBoundingClientRect();
    return { size: t.dataset.size, text: w.textContent, inside: b.left >= tb.left - 0.5 && b.right <= tb.right + 0.5 && b.top >= tb.top - 0.5 && b.bottom <= tb.bottom + 0.5, px: parseFloat(getComputedStyle(w).fontSize) };
  });
  ok(r.size === size && !r.none && r.inside && r.text === 'Its first 5 matches set its rating', `Ladder ${r.size} (Wren, placing): "${r.text}" under Placement, inside the tile (${r.px} px)`);
  await stills(page, `ladder-${size}-placement-wren`, await page.$eval('.tile[data-tile="ladder"]', (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, width: b.width, height: b.height }; }));
  await ctx.close();
}
for (const w of [1440, 1280]) {
  const { ctx, page } = await open({ hash: '#/home', width: w });
  const t = await page.evaluate(() => {
    const a = document.querySelector('.topnav .wallet'), pp = a.querySelector('.pp'), nav = a.closest('.topnav') || a.parentElement;
    const lines = Math.round(a.getBoundingClientRect().height / parseFloat(getComputedStyle(a).lineHeight || '20'));
    return { text: a.innerText.replace(/\s+/g, ' '), shown: getComputedStyle(pp).display !== 'none', oneLine: a.scrollHeight <= a.clientHeight + 1 && a.getBoundingClientRect().height < 56, navOver: nav.scrollWidth > nav.clientWidth + 1, h: Math.round(a.getBoundingClientRect().height), label: a.getAttribute('aria-label') };
  });
  // Render 123 (owner-approved) hides the pack points at 1300 px and less so the Afterweb logo fits; the wallet's name
  // still carries them. This line expected them at 1280 until render 127 brought it up to date.
  const ppOk = w === 1440 ? t.shown && /pack points \(for crafting\)/.test(t.text) : !t.shown && /pack points/.test(t.label);
  ok(ppOk && t.oneLine && !t.navOver, `${w} px: the top bar reads "${t.text}" on one line (${t.h} px tall), nothing past the bar${w === 1440 ? '' : '; the pack points in its name only'}`);
  if (w === 1440) ok(/pack points \(for crafting\): open Cards & Store/.test(t.label), `its name says it too ("${t.label}")`);
  if (w === 1280) await stills(page, 'topbar-1280', { x: 0, y: 0, width: 1280, height: 90 });
  await ctx.close();
}

/* ---------------------------------------------------------------- the Alerts panel */
head('The Alerts panel (render 119\'s debt: see-through glass)');
async function alertsRead(url, theme) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => { if (url === PAGE) allErrors.push(String(e)); });
  await page.goto(`${url}?theme=${theme}&owner=nova#/home`);
  await page.waitForSelector('.ugrid');
  await page.click('#alerts-b');
  await page.waitForTimeout(250);
  const css = await page.$eval('#alerts-p', (e) => getComputedStyle(e).backgroundColor);
  // A band of bare panel: the panel's full width inside its padding, from its top edge to its first line of text.
  const box = await page.$eval('#alerts-p', (e) => { const r = e.getBoundingClientRect(); const kids = [...e.querySelectorAll('*')].filter((k) => k.getBoundingClientRect().height > 0); const top = Math.min(...kids.map((k) => k.getBoundingClientRect().top)); const bottom = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom)); return { x: r.left + 6, y: r.top + 4, w: r.width - 12, h: Math.max(3, top - r.top - 6), y2: bottom + 2, h2: Math.max(3, r.bottom - bottom - 6) }; });
  await page.addStyleTag({ content: '#alerts-p, #alerts-p * { color: transparent !important; } #alerts-p * { box-shadow: none !important; background: none !important; border-color: transparent !important; } #alerts-p svg, #alerts-p img, #alerts-p .cface { visibility: hidden !important; }' });
  await page.waitForTimeout(80);
  const png = (await page.screenshot({ clip: { x: box.x, y: box.y, width: box.w, height: Math.max(box.h, 3) + 0 } })).toString('base64');
  const whole = (await page.screenshot({ clip: await page.$eval('#alerts-p', (e) => { const r = e.getBoundingClientRect(); return { x: r.left + 8, y: r.top + 8, width: r.width - 16, height: r.height - 16 }; }) })).toString('base64');
  const sd = await page.evaluate(async (pngs) => {
    const out = [];
    for (const png of pngs) {
      const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, img.width, img.height).data;
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = []; for (let i = 0; i < d.length; i += 4) L.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
      const m = L.reduce((a, b) => a + b, 0) / L.length;
      out.push(Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length));
    }
    return out;
  }, [png, whole]);
  await ctx.close();
  // Its text, measured in a fresh page (the style above blanked it).
  let contrast = null, shotPath = null;
  if (url === PAGE) {
    const o = await open({ theme, hash: '#/home' });
    await o.page.click('#alerts-b'); await o.page.waitForTimeout(250);
    contrast = await textContrast(o.page, '#alerts-p');
    const clip = await o.page.$eval('#alerts-p', (e) => { const r = e.getBoundingClientRect(); return { x: Math.max(0, r.left - 300), y: 0, width: Math.min(1440, r.width + 320), height: Math.min(1000, r.bottom + 20) }; });
    await stills(o.page, `alerts-panel-${theme}-1440`, clip);
    await o.ctx.close();
  } else {
    const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
    const p2 = await ctx2.newPage(); await p2.goto(`${url}?theme=${theme}&owner=nova#/home`); await p2.waitForSelector('.ugrid'); await p2.click('#alerts-b'); await p2.waitForTimeout(250);
    const clip = await p2.$eval('#alerts-p', (e) => { const r = e.getBoundingClientRect(); return { x: Math.max(0, r.left - 300), y: 0, width: Math.min(1440, r.width + 320), height: Math.min(1000, r.bottom + 20) }; });
    shotPath = `alerts-panel-${theme}-1440-main.jpg`;
    await p2.screenshot({ path: join(OUT, shotPath), type: 'jpeg', quality: 84, clip });
    await ctx2.close();
  }
  return { bg: css, band: sd[0], whole: sd[1], contrast };
}
for (const theme of ['light', 'dark']) {
  const now = await alertsRead(PAGE, theme);
  const alpha = Number((now.bg.match(/[\d.]+/g) ?? [])[3] ?? 1);
  ok(alpha === 1, `${theme}: the panel's fill is opaque (${now.bg})`);
  note(`${theme}: luminance spread (sd) of the bare panel with its text and art blanked: top band ${now.band.toFixed(4)}, whole panel ${now.whole.toFixed(4)}`);
  if (MAIN_PAGE) {
    const was = await alertsRead(MAIN_PAGE, theme);
    ok(now.whole < was.whole, `${theme}: calmer than main's page: whole panel ${was.whole.toFixed(4)} -> ${now.whole.toFixed(4)}, top band ${was.band.toFixed(4)} -> ${now.band.toFixed(4)} (main ${was.bg})`);
  }
  const worst = now.contrast.reduce((a, b) => (b.ratio / b.need < a.ratio / a.need ? b : a));
  ok(now.contrast.every((x) => x.ratio >= x.need), `${theme}: every text line in the panel ${worst.need}:1 or more from the pixels (lowest ${worst.ratio.toFixed(2)}:1, "${worst.text}"; ${now.contrast.length} lines)`);
}

ok(allErrors.length === 0, `no page errors (${allErrors.length}${allErrors.length ? ': ' + allErrors.slice(0, 3).join(' | ') : ''})`);
ok(allOutside.length === 0, `no outside requests (${allOutside.length})`);

await browser.close();
lines.unshift(`Card viewer and the final hardening pass check (render session 121): ${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
process.exit(fail ? 1 : 0);
