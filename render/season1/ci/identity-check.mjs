// The card back, the faction emblems and the rank emblems in headless Chromium (render session 125; the owner's
// 2026-12-03 list, item 3). Loads render/season1/output/identity.html (season1/mockup/buildIdentity.ts), the pick
// page and an arena page, and checks:
//   - the placement badge (owner fix 2): "3/5" and "placed" sit inside the dashed shield, clear of its outline, at
//     every size the badge is drawn and in six fonts (the page's own sans, Arial, Helvetica, DejaVu Sans, Liberation
//     Sans, a serif): each text box's corners and edge midpoints are inside the shield and 3 units or more from its
//     outline (getBBox, isPointInFill, isPointInStroke on a 6-unit stroke);
//   - Mythic (owner fix 3): the emblem's pixels hold all four faction colours (each at least 2% of the coloured
//     pixels) and Null's violet is not most of them; the top rank's ring is painted with the prism;
//   - the faction emblems: the art decodes (the owner's 128 px copy) at 32 px and up; under it a vector of the right
//     faction; a large pack carries the art, a small one (128, 96, 62 px) the vector;
//   - the card back: the sheet's backs, the pick page's tear stack and dealt cards (their CSS) and the arena's held
//     hand paint with the Horizon (--cardback, a WebP that decodes), and the stand-in (the mark over AFTERWEB) is gone;
//   - no page error.
// Writes its log and stills to progress/render/evidence/season1-identity-s125/ (or argv[2]).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const OUT = resolve(process.argv[2] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', 'season1-identity-s125'));
mkdirSync(OUT, { recursive: true });
const url = (f) => pathToFileURL(join(season1, 'output', f)).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}

const lines = [];
let pass = 0, fail = 0;
const ok = (c, msg) => { (c ? pass++ : fail++); lines.push(`${c ? 'PASS' : 'FAIL'}  ${msg}`); };
const note = (msg) => lines.push(`      ${msg}`);

const chromium = await loadPlaywright();
const browser = await chromium.launch();
const errors = [];
const watch = (page, name) => { page.on('pageerror', (e) => errors.push(`${name}: ${e}`)); };

// ---------- the identity sheet ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  watch(page, 'identity');
  await page.goto(url('identity.html'));
  await page.waitForTimeout(800);

  // The placement badge in six fonts.
  const FONTS = [null, 'Arial', 'Helvetica', 'DejaVu Sans', 'Liberation Sans', 'serif'];
  for (const font of FONTS) {
    await page.evaluate((f) => {
      let st = document.getElementById('fontprobe');
      if (!st) { st = document.createElement('style'); st.id = 'fontprobe'; document.head.append(st); }
      st.textContent = f ? `.emblem.placing text { font-family: "${f}" !important; }` : '';
    }, font);
    await page.waitForTimeout(100);
    const r = await page.evaluate(() => [...document.querySelectorAll('.bdg[data-kind="placing"]')].map((fig) => {
      const svg = fig.querySelector('svg.emblem.placing');
      const shield = svg.querySelector('path');
      const probe = shield.cloneNode(); probe.setAttribute('stroke-width', '6'); probe.removeAttribute('stroke-dasharray'); probe.style.visibility = 'hidden'; svg.append(probe);
      const texts = [...svg.querySelectorAll('text')].map((t) => {
        const b = t.getBBox();
        const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height], [b.x + b.width / 2, b.y], [b.x + b.width / 2, b.y + b.height], [b.x, b.y + b.height / 2], [b.x + b.width, b.y + b.height / 2]];
        const bad = pts.filter(([x, y]) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; return !shield.isPointInFill(p) || probe.isPointInStroke(p); });
        return { text: t.textContent, w: +b.width.toFixed(1), bad: bad.length };
      });
      probe.remove();
      return { px: +fig.dataset.px, theme: fig.closest('.th').dataset.themePanel, drawn: Math.round(svg.getBoundingClientRect().width), texts };
    }));
    const all = r.every((b) => b.texts.length === 2 && b.texts.every((t) => t.bad === 0));
    ok(all && r.length === 10, `placement badge, font ${font ?? 'the page\'s sans'}: "${r[0]?.texts.map((t) => t.text).join(' ')}" inside the shield and 3+ units clear of its outline in all ${r.length} badges (${[...new Set(r.map((b) => b.px))].join(', ')} px, light and dark); widest count ${Math.max(...r.map((b) => b.texts[0].w))}, caption ${Math.max(...r.map((b) => b.texts[1].w))} units`);
    if (!all) for (const b of r) for (const t of b.texts) if (t.bad) note(`  ${b.theme} ${b.px} px: "${t.text}" ${t.bad} of 8 points outside or on the outline`);
  }
  await page.evaluate(() => document.getElementById('fontprobe')?.remove());
  await (await page.$('.th.light .bdg[data-kind="placing"][data-px="95"]')).screenshot({ path: join(OUT, 'placing-95.png') });
  await (await page.$('.th.dark .bdg[data-kind="placing"][data-px="176"]')).screenshot({ path: join(OUT, 'placing-176-dark.png') });

  // Mythic's prism, from the pixels.
  const FAC = { Cortex: [0x2f, 0xb6, 0xff], Aegis: [0xff, 0x7d, 0x24], Swarm: [0x6b, 0xdc, 0x3a], Null: [0xc9, 0x5c, 0xff] };
  for (const theme of ['light', 'dark']) {
    const el = await page.$(`.th.${theme} table.rank tr[data-tier="Mythic"] .cell[data-px="96"]`);
    const shot = await el.screenshot({ path: join(OUT, `mythic-${theme}.png`) });
    const counts = await page.evaluate(async ({ b64, FAC }) => {
      const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const n = Object.fromEntries(Object.keys(FAC).map((k) => [k, 0])); let coloured = 0;
      for (let i = 0; i < d.length; i += 4) {
        const [r, gg, b] = [d[i], d[i + 1], d[i + 2]]; const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
        if (mx - mn < 60 || mx < 90) continue; // greys, the dark core and the page
        coloured++;
        let best = null, bd = 1e9;
        for (const [k, [R, G, B]] of Object.entries(FAC)) { const dd = (r - R) ** 2 + (gg - G) ** 2 + (b - B) ** 2; if (dd < bd) { bd = dd; best = k; } }
        if (bd < 95 ** 2) n[best]++;
      }
      return { n, coloured };
    }, { b64: shot.toString('base64'), FAC });
    const share = Object.fromEntries(Object.entries(counts.n).map(([k, v]) => [k, v / counts.coloured]));
    ok(Object.values(share).every((s) => s >= 0.02) && share.Null < 0.6, `Mythic (${theme}): the emblem's colour is the four faction colours, not Null's violet: ${Object.entries(share).map(([k, s]) => `${k} ${(100 * s).toFixed(0)}%`).join(', ')} of ${counts.coloured} coloured pixels`);
  }
  const ring = await page.evaluate(() => [...document.querySelectorAll('.bdg[data-kind="mythic"] .prg')].map((c) => getComputedStyle(c).stroke));
  ok(ring.length === 8 && ring.every((s) => s.startsWith('url(')), `the top rank's badge ring is painted with the prism gradient (${ring.length} badges: ${ring[0]})`);

  // The faction emblems.
  const fac = await page.evaluate(() => [...document.querySelectorAll('table.fac tbody tr')].map((tr) => ({
    f: tr.dataset.faction,
    art: [...tr.querySelectorAll('.cell[data-kind="art"]')].map((c) => { const im = c.querySelector('img.femb'); return { px: +c.dataset.px, ok: !!im && im.complete && im.naturalWidth === 128 && im.dataset.faction === tr.dataset.faction && Math.round(im.getBoundingClientRect().width) === +c.dataset.px }; }),
    vec: [...tr.querySelectorAll('.cell[data-kind="vector"]')].map((c) => { const s = c.querySelector('svg.fmark'); return { px: +c.dataset.px, ok: !!s && s.dataset.faction === tr.dataset.faction && s.childElementCount >= 3 && Math.round(s.getBoundingClientRect().width) === +c.dataset.px }; }),
  })));
  ok(fac.length === 8 && fac.every((r) => r.art.every((a) => a.ok)), `the owner's emblem art decodes (128 px copy) and draws at ${fac[0].art.map((a) => a.px).join(', ')} px for each faction, light and dark`);
  ok(fac.every((r) => r.vec.every((a) => a.ok)), `under 32 px each faction is its vector shape, drawn at ${fac[0].vec.map((a) => a.px).join(', ')} px`);
  const shapes = await page.evaluate(() => { const s = [...document.querySelectorAll('.th.light table.fac .cell[data-kind="vector"][data-px="24"] svg')].map((v) => v.innerHTML.replace(/#[0-9a-f]{6}/g, '')); return new Set(s).size; });
  ok(shapes === 4, `the four vectors are four different shapes, not one shape in four colours (${shapes} distinct)`);
  const packs = await page.evaluate(() => [...document.querySelectorAll('.th.light .packs .pw')].map((p) => ({ px: Math.round(p.getBoundingClientRect().width), art: !!p.querySelector('.rg-emblem .emb'), vec: !!p.querySelector('.rg-emblem svg.embv[data-faction="Swarm"]') })));
  ok(packs.length === 4 && packs[0].art && !packs[0].vec && packs.slice(1).every((p) => p.vec && !p.art), `the pack's emblem: the art on the ${packs[0].px} px pack, the vector on the ${packs.slice(1).map((p) => p.px).join(', ')} px packs`);
  await (await page.$('.th.light table.fac')).screenshot({ path: join(OUT, 'faction-emblems-light.png') });
  await (await page.$('.th.dark table.fac')).screenshot({ path: join(OUT, 'faction-emblems-dark.png') });

  // The card back on the sheet.
  const backs = await page.evaluate(async () => {
    const v = getComputedStyle(document.documentElement).getPropertyValue('--cardback').trim();
    const m = /^url\((["']?)(.*)\1\)$/.exec(v); if (!m) return { ok: false };
    const im = new Image(); im.src = m[2]; await im.decode();
    const els = [...document.querySelectorAll('.cback')];
    return { ok: true, w: im.naturalWidth, h: im.naturalHeight, webp: m[2].startsWith('data:image/webp'), drawn: els.length, all: els.every((e) => getComputedStyle(e).backgroundImage.includes('data:image/webp')) };
  });
  ok(backs.ok && backs.webp && backs.w === 400 && backs.h === 585 && backs.all && backs.drawn === 8, `the card back: --cardback is the Horizon's web copy (${backs.w} x ${backs.h} WebP, decodes), painting all ${backs.drawn} backs on the sheet`);
  await (await page.$('.th.light .flow')).screenshot({ path: join(OUT, 'card-backs.png') });
  await page.screenshot({ path: join(OUT, 'identity-sheet.png'), fullPage: true });
  await page.close();
}

// ---------- the opening: the tear's stack and the dealt cards ----------
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  watch(page, 'pick');
  await page.goto(url('pack-pick.html') + '?cover=cortex');
  await page.waitForTimeout(1000);
  const r = await page.evaluate(async () => {
    const rules = [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((x) => x.cssText);
    const has = (sel) => rules.some((t) => t.startsWith(sel + ' {') && t.includes('var(--cardback)'));
    const v = getComputedStyle(document.documentElement).getPropertyValue('--cardback').trim();
    const m = /^url\((["']?)(.*)\1\)$/.exec(v); let w = 0; if (m) { const im = new Image(); im.src = m[2]; await im.decode(); w = im.naturalWidth; }
    const js = [...document.scripts].map((s) => s.textContent).join('\n');
    return { stack: has('.stack .back'), dealt: has('.rc .rb'), w, standin: js.includes('aw-back') || rules.some((t) => t.includes('aw-back')) };
  });
  ok(r.stack && r.dealt && r.w === 400 && !r.standin, `the opening: the tear's stack of backs and the dealt cards' backs paint with --cardback (the Horizon, ${r.w} px wide, decodes); the mark-over-AFTERWEB stand-in is gone`);
  await page.close();
}

// ---------- the arena: the held hand and the 3D backs ----------
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  watch(page, 'arena');
  await page.goto(url('arena-cortex-vs-aegis-sig-seed2.html'));
  await page.waitForTimeout(3000);
  // The near hand shows backs only when its faces are hidden from the viewer (a live match watched from the other
  // seat), so the rule is read from the page's CSS; the far side's held hand and the piles are 3D (arena.png).
  const r = await page.evaluate(() => {
    const rules = [...document.styleSheets].flatMap((s) => [...s.cssRules]).map((x) => x.cssText);
    return { rule: rules.some((t) => t.startsWith('.hc.back {') && t.includes('var(--cardback)')), back: getComputedStyle(document.documentElement).getPropertyValue('--cardback').includes('data:image/webp') };
  });
  ok(r.rule && r.back, `the arena: a hidden hand's card (.hc.back) paints with the page's --cardback, the Horizon`);
  await page.screenshot({ path: join(OUT, 'arena.png') });
  await page.screenshot({ path: join(OUT, 'arena-held-hand.png'), clip: { x: 380, y: 120, width: 360, height: 180 } });
  note('arena.png: the 3D piles and the cards face down are a canvas texture drawn from the same art once it decodes (arenaClient.ts drawBack)');
  await page.close();
}

ok(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
await browser.close();
const text = `identity-check (render session 125): ${pass} PASS, ${fail} FAIL\n\n${lines.join('\n')}\n`;
writeFileSync(join(OUT, 'check.txt'), text);
console.log(text);
process.exit(fail ? 1 : 0);
