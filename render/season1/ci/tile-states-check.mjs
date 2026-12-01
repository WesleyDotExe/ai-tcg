// A tile in every state the owner API can serve, in headless Chromium
// (render session 88 wrote it for My agent; render session 89 made it take
// the tile, for the Ladder). Loads render/season1/output/<tile>-states.html
// (built by season1/mockup/buildHome.ts) and, for every state at S, M and L
// on each of the grid's three units (191, 218 and 231 px: 1280, 1440 and
// 1024 px wide), checks:
//   - the tile fits its box: nothing scrolls, nothing ends past the padding;
//   - nothing spills: no text past the tile's edge, under its header or into
//     its button (PR #196's measure, as in home-grid-check.mjs);
//   - nothing is cut sideways: the agent's name wraps to two lines at most,
//     then ends in an ellipsis; a ladder name ends in an ellipsis in its row
//     (the whole name in its title);
//   - every size agrees (one source): My agent's pill and button; Ladder's
//     rating and tier;
//   - the tile is the glass every tile is: not the hero panel;
//   - text contrast on the glass, measured from the pixels: each text line's
//     colour against the glass behind it (the tile shot with its text made
//     transparent), 4.5:1 or more, in light and in dark (artwork marked
//     aria-hidden, such as the sealed pack's printed logo, is not text).
// My agent adds (render session 90, owner 2026-11-27 note 6): every size names
// the same current play style; L draws all six as choices, exactly one
// marked current (check, accent edge, "Current" all visible), each a link
// to My agent carrying its style, with a pointer; a hovered and a pressed
// choice each look different from a resting one (the .hov / .prs poses, and a
// real pointer hover), and their text meets the same 4.5:1.
// Ladder adds: the bar is one bar at M and L (placement or the next tier,
// never both), the standings hold the owner's row, and the form's dots sit
// on one line.
// Render 109 (owner 2026-11-30, the tier emblem and the ladder as levels): S and M name the next tier, L the next
// step (never further); L shows the tier as its emblem with a ring and no label beside it, the pips lighting the step
// (none at Mythic or in placement); M and L draw the tiers as levels (earned lit, its own brightest, the rest dim), a
// small emblem at each level and no text labels, ten step ticks, the agent's portrait, and this week's move with its
// direction in words. The dimmed tiers' outline contrast is ci/ladder-levels-contrast.mjs.
// Store adds (render session 91, owner 2026-11-28 point 9: the packs are the
// hero): every size says the same credits; no cosmetic on the tile (no
// cosmetics fact, coin, emblem or canvas); M draws exactly the featured pack,
// L 1 and 10 of each offer (two offers at most, a line naming the rest);
// every pack has a Buy or how many more credits, never both, and a Buy only
// when the credits cover its price (the price on the art the same as the
// one it's bought at); each Buy carries its purchase (data-buy="S0:10").
// Render 108 (owner 2026-11-30, the Store's layout kept, its packs larger; render 114: L's larger again, one width within each size): every pack one width at M and L on each
// unit, M's pack filling 80% or more of its picture's height and L's 60% or more, every pack and price chip whole
// inside the picture; L pages every offer on the shared pager (one offer a page, a pause when it pages).
// Packs adds: every size says the same count; S keeps to the count (no
// sentence); render 108 (the approved sheet): the stack with the count on it at every size, inside the tile and
// clear of the button, growing S < M < L; Open a pack is the loop's open step and with the stack opens the pick row;
// none waiting, Get packs in the Store; no guarantees at any size (owner 2026-12-01, render 114); no last pulls.
// Match history adds (render session 94): every size leads with the last
// result in words; the rows are the matches before it (S none, M 3, L 6), in
// order, under a header; L gives a Replay link to each row with a replay.
// Notifications adds: every size says the same new count (or "All caught
// up"); S names the newest new alert and lists none; M lists the newest 3,
// L 5, newest first, each one link to the tile that owns it, in two lines
// each kept to one; the "more new" line counts the new ones not shown.
// Fails on any miss (this is the session's own bar, not a report).
// Writes check.txt and the 191 px stills (light, dark) to
// progress/render/evidence/season1-<tile>-tile-s<session>/ (or the folder given).
//
//   node render/season1/ci/tile-states-check.mjs agent|ladder|store|packs|collection|daily|notif|history [outDir]

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { contrast, NOTEXT_CSS } from './contrast.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const season1 = resolve(here, '..');
const TILE = process.argv[2] ?? 'agent';
const SESSION = { agent: 106, ladder: 112, store: 108, packs: 108, collection: 107, daily: 104, notif: 94, history: 107 }[TILE];
if (!SESSION) throw new Error(`no states sheet for "${TILE}" (agent, ladder, store, packs, collection, daily, notif or history)`);
const OUT = resolve(process.argv[3] ?? join(season1, '..', '..', 'progress', 'render', 'evidence', `season1-${TILE}-tile-s${SESSION}`));
mkdirSync(OUT, { recursive: true });
const PAGE = pathToFileURL(join(season1, 'output', `${TILE}-states.html`)).href;

async function loadPlaywright() {
  const tries = [process.env.PW_CORE && pathToFileURL(resolve(process.env.PW_CORE)).href, 'playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright/index.mjs', '/opt/node-tools/node_modules/playwright-core/index.mjs', '/opt/node22/lib/node_modules/playwright/index.js'].filter(Boolean);
  for (const t of tries) {
    try { const m = await import(t); const c = m.chromium ?? m.default?.chromium; if (c) return c; } catch { /* next */ }
  }
  throw new Error('playwright not found (set PW_CORE to its index.mjs)');
}

const chromium = await loadPlaywright();
const browser = await chromium.launch();
const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };
let pass = 0, fail = 0;
const check = (ok, what) => { if (ok) pass++; else fail++; say(`${ok ? 'PASS' : 'FAIL'} ${what}`); };
const errors = [], external = [];

const measure = () => [...document.querySelectorAll('.case')].flatMap((sec) => [...sec.querySelectorAll('.tile')].map((el) => {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const pad = { b: parseFloat(cs.paddingBottom), l: parseFloat(cs.paddingLeft), r: parseFloat(cs.paddingRight) };
  const visible = (e) => { const q = e.getBoundingClientRect(); const s = getComputedStyle(e); return q.width > 0 && q.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const hd = el.querySelector(':scope > header').getBoundingClientRect();
  const btn = el.querySelector(':scope > footer .btn');
  const fb = btn ? btn.getBoundingClientRect() : null;
  const spills = new Set();
  for (const e of el.querySelectorAll(':scope > .headline *, :scope > .body *')) {
    // Render 106: a pager's other pages sit beside the shown one, clipped and aria-hidden (the showcase); a card is
    // measured by its slot (the printed face's own layers are the face code's).
    if (e.closest('.q, .pgp[aria-hidden="true"], .cface') || !visible(e)) continue;
    const q = e.getBoundingClientRect();
    const n = e.closest('[data-fact]')?.dataset.fact ?? 'headline';
    if (q.bottom > r.bottom - pad.b + 1 || q.right > r.right - pad.r + 1 || q.left < r.left + pad.l - 1) spills.add(n + ' past the tile');
    else if (q.top < hd.bottom - 1) spills.add(n + ' under the header');
    else if (fb && q.bottom > fb.top + 1 && q.right > fb.left + 1 && q.left < fb.right - 1 && q.top < fb.bottom) spills.add(n + ' into the button');
  }
  const past = Math.max(0, ...[...el.children].filter((c) => !c.classList.contains('q') && getComputedStyle(c).display !== 'none').map((c) => c.getBoundingClientRect().bottom - (r.bottom - pad.b)));
  const b = el.querySelector('.body');
  const name = el.querySelector('[data-fact="agentName"] .big');
  const nameLines = name ? Math.round(name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight)) : 0;
  // A text box wider than its own box is cut sideways, unless it ends in an
  // ellipsis on purpose (text-overflow) with the whole text in a title.
  let cut = 0;
  for (const e of el.querySelectorAll(':scope > .headline *, :scope > .body *')) {
    // The printed card face is a picture (its own text fit is the face code's, packFitText).
    if (e.closest('.q, details:not([open]), .pgp[aria-hidden="true"], .cface') || !visible(e) || e.tagName === 'svg' || e.closest('svg')) continue;
    // Screen-reader-only text (.vh: a 1 px box, clipped on purpose) is not cut.
    if (e.getBoundingClientRect().width <= 1) continue;
    // A pager clips its other pages on purpose (they slide in): not a cut.
    if (e.classList.contains('pager')) continue;
    const over = e.scrollWidth - e.clientWidth;
    if (over > 1 && getComputedStyle(e).overflowX !== 'visible' && !(getComputedStyle(e).textOverflow === 'ellipsis' && e.title)) cut = Math.max(cut, over);
  }
  const txt = (sel) => el.querySelector(sel)?.textContent.trim() ?? '';
  const dots = [...el.querySelectorAll('[data-fact="form"] .dot')];
  const dotRows = new Set(dots.map((x) => Math.round(x.getBoundingClientRect().top))).size;
  const choices = [...el.querySelectorAll('[data-fact="personality"] .choice')];
  const on = choices.filter((c) => c.classList.contains('on'));
  const seen = (e) => !!e && visible(e);
  const look = (c) => { const s = getComputedStyle(c); return s.backgroundColor + ' | ' + s.boxShadow + ' | ' + s.transform; };
  const rest = choices.find((c) => !c.classList.contains('on') && !c.classList.contains('hov') && !c.classList.contains('prs'));
  const hov = choices.find((c) => c.classList.contains('hov')), prs = choices.find((c) => c.classList.contains('prs'));
  return {
    styleCut: (() => { const n = el.querySelector('[data-fact="personality"] [data-style-name]'); return n ? n.scrollWidth - n.clientWidth : 0; })(),
    style: el.querySelector('[data-fact="personality"] [data-style-name]')?.textContent.trim() ?? on[0]?.querySelector('b')?.textContent.trim() ?? '',
    choices: choices.length, onCount: on.length,
    onMarked: on.every((c) => seen(c.querySelector('.tick')) && seen(c.querySelector('.cur')) && c.querySelector('.cur').textContent.trim() === 'Current' && c.getAttribute('aria-current') === 'true' && getComputedStyle(c).boxShadow.includes('inset')),
    offPlain: choices.filter((c) => !c.classList.contains('on')).every((c) => !seen(c.querySelector('.tick')) && !seen(c.querySelector('.cur'))),
    links: choices.every((c) => c.dataset.go === 'agent' && c.dataset.style && c.tagName === 'A'),
    pointer: choices.filter((c) => !c.classList.contains('on')).every((c) => getComputedStyle(c).cursor === 'pointer'),
    poses: hov && prs && rest ? { rest: look(rest), hov: look(hov), prs: look(prs) } : null,
    state: sec.dataset.case, unit: Number(sec.dataset.unit), size: el.dataset.size,
    overflow: Math.round(Math.max(0, el.scrollHeight - el.clientHeight, b ? b.scrollHeight - b.clientHeight : 0, past)),
    sideways: Math.max(0, el.scrollWidth - el.clientWidth, name ? name.scrollWidth - name.clientWidth : 0, cut),
    spills: [...spills],
    nameLines,
    pill: el.querySelector('[data-fact="agentStatus"] :is(.pill, .pill2)')?.textContent ?? '',
    // Render 105 (My agent from the approved tile sheet): the button in the sheet's foot, the portrait in its ring.
    footBtn: [...el.querySelectorAll('[data-fact="startStop"] .btn')].filter((b) => !b.hidden).map((b) => b.textContent.trim()).join('+'),
    port: (() => { const p = el.querySelector('.port'); if (!p) return null; const q = p.getBoundingClientRect(); return { px: Math.round(q.width), round: Math.abs(q.width - q.height) < 1, inside: q.left >= r.left + pad.l - 1 && q.right <= r.right - pad.r + 1 && q.bottom <= r.bottom - pad.b + 1 && q.top >= hd.bottom - 1, tone: ['live', 'ok', 'warn', 'off'].find((c) => p.classList.contains(c)), live: !!p.querySelector('.plive') }; })(),
    cards: (() => { const cs = [...el.querySelectorAll('[data-fact="personality"] .choice')]; if (!cs.length) return null; const ws = cs.map((c) => c.offsetWidth); const hs = cs.map((c) => c.offsetHeight); return { icons: cs.filter((c) => c.querySelector('.si svg')).length, rows: new Set(cs.map((c) => c.closest('li').offsetTop)).size, w: Math.min(...ws), h: Math.min(...hs), sameSize: Math.max(...ws) - Math.min(...ws) <= 1 && Math.max(...hs) - Math.min(...hs) <= 1, tagCut: cs.some((c) => { const t = c.querySelector('.ct'); return t && t.scrollHeight > t.clientHeight + 1; }) }; })(),
    rating: txt('[data-fact="rating"]'), tier: txt('[data-fact="tier"] > .vh') || txt('[data-fact="tier"]'), // render 109: L's emblem names its tier in its screen-reader line
    bars: el.querySelectorAll('.body .bar').length, climb: el.querySelector('[data-fact="climb"] .lab')?.textContent ?? '',
    meRow: !!el.querySelector('[data-fact="standings"] li.me'), standings: !!el.querySelector('[data-fact="standings"]'),
    // The Ladder from the tile sheet (render 103): the tier ladder, the agent's marker on it and its labels.
    ladders: el.querySelectorAll('[data-fact="tierLadder"] svg.ladr').length,
    climbText: el.querySelector('[data-fact="climb"]')?.textContent.replace(/\s+/g, ' ').trim() ?? '',
    // Render 109 (owner 2026-11-30, the tier emblem and the ladder as levels): L's emblem (its tier, the step its pips
    // light, the ring), no tier label beside it, and on the ladder the levels, the ticks, the small emblems, the
    // portrait and this week's move.
    emb: (() => {
      const e = el.querySelector('.temb'); if (!e) return null;
      const q = e.getBoundingClientRect();
      return { tier: e.querySelector('.emblem')?.dataset.tier ?? 'Placement', step: e.dataset.step, on: e.querySelectorAll('.pips .on').length, pips: e.querySelectorAll('.pips circle').length, ring: !!e.querySelector('.ering .trk'), prg: !!e.querySelector('.ering .prg'), label: e.getAttribute('aria-label') ?? '', visibleTierText: [...el.querySelectorAll('.ld-n :is(.tier, .pill)')].length, inside: q.left >= el.getBoundingClientRect().left && q.right <= el.getBoundingClientRect().right,
        // Render 112 (owner 2026-12-01, call 1 changed): the caption under the emblem, and L using its space: the
        // ladder's share of the body's width and the largest run of empty glass between the emblem side's parts.
        cap: el.querySelector('.ld-emb .tcap')?.textContent.trim() ?? '', placing: e.classList.contains('placing'), title: e.getAttribute('title') ?? '',
        ladShare: (() => { const s = el.querySelector('.ld-svg.v'), bd = el.querySelector('.ld-l'); return s && bd ? Math.round((s.getBoundingClientRect().width / bd.getBoundingClientRect().width) * 100) : 0; })(),
        level: Math.round(el.querySelector('.ld-svg.v rect.band:not(.glow)')?.getBoundingClientRect().width ?? 0),
        maxGap: (() => { const kids = [...el.querySelectorAll('.ld-l > .ld-n > *')].map((k) => k.getBoundingClientRect()).filter((k) => k.height > 0); let g = 0; for (let i = 1; i < kids.length; i++) g = Math.max(g, kids[i].top - kids[i - 1].bottom); return Math.round(g); })() };
    })(),
    levels: (() => {
      const svg = el.querySelector('[data-fact="tierLadder"] svg.ladr'); if (!svg) return null;
      const st = [...svg.querySelectorAll('rect.band:not(.glow)')].map((b) => ['lit', 'cur', 'dim'].find((c) => b.classList.contains(c)));
      return { st: st.join(''), small: [...svg.querySelectorAll('svg.emblem.lv')].map((x) => x.dataset.tier).join(','), ticks: svg.querySelectorAll('line.tick').length, text: [...svg.querySelectorAll('text.tl')].length, portrait: svg.querySelectorAll('g.me .pa svg').length, ghost: svg.querySelectorAll('.wk .ghost').length, wk: svg.querySelector('.wk')?.classList.contains('up') ? 'up' : svg.querySelector('.wk') ? 'down' : '', aria: svg.getAttribute('aria-label') ?? '' };
    })(),
    ladder: (() => {
      const svg = el.querySelector('[data-fact="tierLadder"] svg.ladr'); if (!svg) return null;
      const r = el.getBoundingClientRect(), b = svg.getBoundingClientRect();
      const labs = [...svg.querySelectorAll('text.mel, text.othl')].map((t) => t.getBoundingClientRect());
      let overlap = false;
      for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) { const p = labs[i], q = labs[j]; if (p.left < q.right - 0.5 && q.left < p.right - 0.5 && p.top < q.bottom - 0.5 && q.top < p.bottom - 0.5) overlap = true; }
      return { me: svg.querySelectorAll('g.me').length, you: [...svg.querySelectorAll('text.mel')].map((t) => t.textContent).join('|'), overlap, inside: b.left >= r.left - 0.5 && b.right <= r.right + 0.5 && b.top >= r.top - 0.5 && b.bottom <= r.bottom + 0.5, labsIn: labs.every((q) => q.left >= r.left - 0.5 && q.right <= r.right + 0.5) };
    })(),
    dotRows,
    button: btn?.textContent.trim() ?? '',
    hero: el.classList.contains('hero'),
    credits: txt('[data-fact="credits"] .big'),
    cosmetic: !!el.querySelector('[data-fact="cosmetics"], .sh-emb, canvas, [data-coin]'),
    offers: sec.dataset.offers ? JSON.parse(sec.dataset.offers) : null, wallet: Number(sec.dataset.credits ?? NaN),
    pbs: [...el.querySelectorAll('.pb')].map((f) => ({ offer: f.dataset.offer, count: Number(f.dataset.count), price: Number(f.dataset.price), shown: Number((f.querySelector('.pb-p')?.textContent ?? '').replace(/[^\d]/g, '')), buy: f.querySelector('.pb-buy')?.dataset.buy ?? null, need: !!f.querySelector('.pb-need'), hero: f.classList.contains('hero'),
      // Render 108 (owner 2026-11-30, the packs larger): each pack's width, how much of its picture's height the pack
      // (or the 10's fan) fills, whether every pack and the price chip sit whole inside the picture, and the chip
      // clear of the 10's own count. Measured on the page that shows (a pager's other pages are slid aside).
      page: f.closest('.pgp')?.getAttribute('aria-hidden') === 'true' ? 'off' : 'on',
      pw: (() => { const k = f.querySelector('.spk'); return k ? Math.round(k.offsetWidth * 10) / 10 : 0; })(),
      fill: (() => { const a = f.querySelector('.pb-art').getBoundingClientRect(); const k = f.querySelector('.pk').getBoundingClientRect(); return Math.round((k.height / a.height) * 100) / 100; })(),
      whole: (() => { const a = f.querySelector('.pb-art').getBoundingClientRect(); return [...f.querySelectorAll('.spk, .pb-p, .pk.pile b')].every((k) => { const q = k.getBoundingClientRect(); return q.left >= a.left - 0.5 && q.right <= a.right + 0.5 && q.top >= a.top - 0.5 && q.bottom <= a.bottom + 0.5; }); })(),
      chipClear: (() => { const p = f.querySelector('.pb-p')?.getBoundingClientRect(), b = f.querySelector('.pk.pile b')?.getBoundingClientRect(); return !p || !b || !(p.left < b.right && b.left < p.right && p.top < b.bottom && b.top < p.bottom); })() })),
    shelf: (() => { const p = el.querySelector('.pager.pshelf'); return p ? { per: Number(p.dataset.per), pages: Number(p.dataset.pages), pause: !!p.querySelector('.pz') } : null; })(),
    expect: sec.dataset.expect ? JSON.parse(sec.dataset.expect) : null,
    held: txt('[data-fact="completion"] .big'), ring: !!el.querySelector('.headline .ring'),
    best: [...el.querySelectorAll('[data-fact="bestCards"] .mcard')].map((c) => Math.round(c.getBoundingClientRect().top)),
    bestIn: [...el.querySelectorAll('[data-fact="bestCards"] .mcard')].every((c) => { const q = c.getBoundingClientRect(); return q.left >= r.left + pad.l - 1 && q.right <= r.right - pad.r + 1 && q.bottom <= r.bottom - pad.b + 1; }),
    binderRows: el.querySelectorAll('[data-fact="binder"] li').length,
    // Render 106 (Your agent's cards from the approved tile sheet): the showcase, the count in the header, L's sixth cell.
    show: (() => {
      const p = el.querySelector('[data-fact="bestCards"] .pager'); if (!p) return null;
      const pq = p.getBoundingClientRect();
      const page = p.querySelector('.pgp[aria-hidden="false"]');
      const shown = page ? [...page.querySelectorAll('.cslot')] : [];
      const rs = shown.map((c) => c.getBoundingClientRect());
      const all = [...p.querySelectorAll('.cslot')];
      const ctl = p.querySelector('.pctl')?.getBoundingClientRect();
      const panel = el.querySelector('.cpanel')?.getBoundingClientRect();
      const hit = (a, b) => a && b && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
      return {
        per: Number(p.dataset.per), pages: Number(p.dataset.pages), items: all.length, shown: shown.length,
        w: rs.map((q) => Math.round(q.width * 10) / 10), h: rs.map((q) => Math.round(q.height)),
        inside: rs.every((q) => q.left >= r.left + pad.l - 1 && q.right <= r.right - pad.r + 1 && q.top >= hd.bottom - 1 && q.bottom <= r.bottom - pad.b + 1 && q.bottom <= pq.bottom + 1),
        drawn: shown.filter((c) => c.querySelector('.cface .face')).length,
        first: all[0]?.getAttribute('aria-label') ?? '',
        named: all.every((c) => c.getAttribute('role') === 'img' && c.getAttribute('aria-label') && c.querySelector('.cface')?.getAttribute('aria-hidden') === 'true'),
        pause: !!p.querySelector('.pz'), ctlClear: !ctl || (!rs.some((q) => hit(q, ctl)) && !hit(panel, ctl)),
        panelClear: !panel || !rs.some((q) => hit(q, panel)),
        panelFit: !panel || [...el.querySelectorAll('.cpanel > *')].every((c) => { const q = c.getBoundingClientRect(); return q.top >= panel.top - 0.5 && q.bottom <= panel.bottom + 0.5 && q.left >= panel.left - 0.5 && q.right <= panel.right + 0.5; }),
        ctlIn: !ctl || (ctl.bottom <= pq.bottom + 0.5 && ctl.right <= pq.right + 0.5),
        auto: p.dataset.auto,
      };
    })(),
    cnt: (el.querySelector('header [data-fact="completion"]')?.textContent ?? '').replace(/\s+/g, ''),
    // Render 107 (owner 2026-11-30): no sixth cell; the tile's name, its buttons, and the cards marked pinned.
    ringAny: !!el.querySelector('.cpanel, .ringc'), anyBtn: el.querySelectorAll('.tb .btn').length,
    name: el.querySelector('header h3')?.textContent.trim() ?? '',
    pinnedNames: [...el.querySelectorAll('.cslot[data-pinned]')].map((c) => c.getAttribute('aria-label')),
    priBtns: el.querySelectorAll('.btn.pri').length,
    earned: txt('[data-fact="earnedToday"] .big'), nextPays: txt('[data-fact="nextWinPays"] b'),
    freePill: txt('[data-fact="freePack"] .pill'), claimed: /claimed/.test(txt('[data-fact="freePack"]')),
    nowSteps: [...el.querySelectorAll('[data-fact="winSchedule"] .steps li')].map((li, i) => li.classList.contains('now') ? i : -1).filter((i) => i >= 0),
    stepsOneRow: new Set([...el.querySelectorAll('[data-fact="winSchedule"] .steps li')].map((li) => Math.round(li.getBoundingClientRect().top))).size <= 1,
    results: el.querySelectorAll('[data-fact="paidToday"] .paid li').length, noResults: !!el.querySelector('[data-fact="paidToday"] > .sub'),
    // Render 104: Earned today and Match history from the approved tile sheet.
    payRing: (() => {
      const g = el.querySelector('[data-fact="earnedToday"].pring2'); if (!g) return null;
      const q = g.getBoundingClientRect();
      const cls = [...g.querySelectorAll('circle')].map((c) => c.getAttribute('class'));
      const num = g.querySelector('.pr-in').getBoundingClientRect();
      return { arcs: cls.length, got: cls.filter((c) => c === 'got').length, next: cls.filter((c) => c === 'next').length, inside: q.left >= r.left + pad.l - 1 && q.right <= r.right - pad.r + 1 && q.bottom <= r.bottom - pad.b + 1, numIn: num.left >= q.left && num.right <= q.right && num.top >= q.top && num.bottom <= q.bottom, px: Math.round(q.width) };
    })(),
    nextText: (el.querySelector('[data-fact="nextWinPays"]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    claim: [...el.querySelectorAll('.foot .btn')].filter((b) => /Claim free pack/.test(b.textContent)).map((b) => (b.classList.contains('pri') ? 'pri' : 'plain') + ':' + (b.dataset.step ?? '')).join(','),
    freeText: (el.querySelector('[data-fact="freePack"]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
    paidLis: el.querySelectorAll('[data-fact="paidToday"] li').length, steps: el.querySelectorAll('[data-fact="winSchedule"]').length,
    banner: (() => { const b = el.querySelector('.banner[data-fact="lastResult"]'); if (!b) return null; const q = b.getBoundingClientRect(); return { word: b.querySelector('.bw').textContent.trim(), tone: [...b.classList].find((c) => ['win', 'loss', 'draw', 'void', 'none'].includes(c)), inside: q.left >= r.left + pad.l - 1 && q.right <= r.right - pad.r + 1 && q.bottom <= r.bottom - pad.b + 1, cut: [...b.querySelectorAll('small')].filter((x) => x.getBoundingClientRect().width > 1).some((x) => x.scrollWidth > x.clientWidth + 1 && !x.title) }; })(),
    chipsShown: [...el.querySelectorAll('.chips:not(.ghost) i')].map((i) => i.textContent.trim()),
    chipsIn: [...el.querySelectorAll('.chips i')].every((c) => { const q = c.getBoundingClientRect(); return q.right <= r.right - pad.r + 1 && q.bottom <= r.bottom - pad.b + 1; }),
    replayBtn: [...el.querySelectorAll('.foot .btn')].filter((b) => b.textContent.trim() === 'Replay').length,
    rowsList: el.querySelectorAll('.mh li').length,
    // Render session 94: Match history and Notifications.
    last: txt('[data-fact="lastResult"] .rw'), mrows: [...el.querySelectorAll('.mh li:not(.hd)')].map((li) => li.querySelector('.chip')?.textContent.trim() ?? ''),
    mhead: !!el.querySelector('.mh li.hd'), rpLinks: el.querySelectorAll('.mh a.rp').length,
    unreadBig: txt('[data-fact="unread"] .big'), caught: /All caught up|No alerts yet/.test(txt('[data-fact="unread"]')),
    arows: [...el.querySelectorAll('.al .alink')].map((a) => ({ t: a.querySelector('.at b')?.textContent.trim() ?? '', to: a.dataset.to ?? '', twoLines: !!a.querySelector('.at .sub'), oneLine: [...a.querySelectorAll('.at > *')].every((x) => x.getBoundingClientRect().height <= 18) })),
    moreNew: Number((txt('[data-fact="alerts"] .more').match(/\d+/) ?? [0])[0]), latest: txt('[data-fact="alerts"] .ln1'),
    moreLine: /more pack/.test(txt('[data-fact="buyPacks"] > .sub')),
    count: txt('[data-fact="unopened"] .cnt2'), why: !!el.querySelector('[data-fact="unopened"] .goes'),
    // Render 108 (Packs from the approved sheet): the stack inside the tile, its height, the count on it, the button.
    fanOut: (() => { const f = el.querySelector('.stack'); if (!f) return 0; const q = f.getBoundingClientRect(); return Math.max(0, r.left + pad.l - q.left, q.right - (r.right - pad.r), q.bottom - (r.bottom - pad.b)); })(),
    stack: (() => { const f = el.querySelector('.stack'); if (!f) return null; const q = f.getBoundingClientRect(); const c = f.querySelector('.cnt2').getBoundingClientRect(); const ft = el.querySelector('.foot')?.getBoundingClientRect(); return { h: Math.round(q.height), packs: f.querySelectorAll('.spk').length, countOn: c.left >= q.left - 1 && c.right <= q.right + 1 && c.top >= q.top - 1 && c.bottom <= q.bottom + 1, link: f.tagName === 'A' ? f.getAttribute('href') : null, clearBtn: !ft || !(q.left < ft.right - 1 && ft.left < q.right - 1 && q.top < ft.bottom - 1 && ft.top < q.bottom - 1) }; })(),
    openBtn: (() => { const b = el.querySelector('.foot .btn'); return b ? { text: b.textContent.trim(), href: b.getAttribute('href'), step: b.dataset.step ?? '', go: b.dataset.go ?? '' } : null; })(),
    meters: [...el.querySelectorAll('[data-fact="guarantee"] .meter')].map((m) => m.textContent.trim()),
    lastPulls: !!el.querySelector('[data-fact="lastPulls"]'), bodyText: el.querySelector('.tb')?.textContent ?? '',
    bg: cs.backgroundImage + ' ' + cs.backgroundColor,
    chart: (() => {
      // The rating chart (render 92, owner 2026-11-28 point 8), in screen px.
      const svg = el.querySelector('[data-fact="trend"] svg.chart'); if (!svg) return null;
      const m = svg.getScreenCTM();
      const pts = svg.querySelector('path.rline').getAttribute('d').match(/-?[\d.]+/g).map(Number).reduce((a, v, i, all) => (i % 2 ? a : [...a, { x: v, y: all[i + 1] }]), []).map((q) => ({ x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f }));
      const plot = el.querySelector('[data-fact="trend"] .plot').getBoundingClientRect();
      const rect = (e) => { const q = e.getBoundingClientRect(); return { l: q.left, t: q.top, r: q.right, b: q.bottom, text: e.textContent.trim() }; };
      const values = [...el.querySelectorAll('[data-fact="trend"] .stepv')].map(rect);
      const names = [...el.querySelectorAll('[data-fact="trend"] .floors > span')].map(rect);
      // How close the line comes to a box (px; 0 = it crosses it).
      const near = (b) => { let d = 99; for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k]; const n = Math.max(2, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y))); for (let s = 0; s <= n; s++) { const x = p.x + ((q.x - p.x) * s) / n, y = p.y + ((q.y - p.y) * s) / n; const dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(b.t - y, 0, y - b.b); d = Math.min(d, Math.hypot(dx, dy)); } } return d; };
      const segs = pts.slice(1).map((q, k) => ({ dx: Math.abs(q.x - pts[k].x), dy: Math.abs(q.y - pts[k].y) }));
      const dot = el.querySelector('[data-fact="trend"] .enddot').getBoundingClientRect();
      const last = pts[pts.length - 1];
      const title = el.querySelector('[data-fact="trend"] .plot').getAttribute('title') ?? '';
      return {
        valuesNear: Math.min(99, ...values.map(near)), namesNear: Math.min(99, ...names.map(near)),
        valuesOut: values.filter((b) => b.l < plot.left - 0.5 || b.r > plot.right + 0.5 || b.t < plot.top - 0.5 || b.b > plot.bottom + 0.5).map((b) => b.text),
        valuesOverlap: values.some((a, i) => values.some((b, j) => i < j && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b)),
        namesOverlap: names.some((a, i) => names.some((b, j) => i < j && a.t < b.b && b.t < a.b)),
        // A drawn segment steeper than 75 degrees and taller than 6 px is a
        // slope that reads as a straight drop, unless it is a step (exactly vertical).
        steepSlopes: segs.filter((g) => g.dx > 0.5 && g.dy > 6 && g.dy > 3.73 * g.dx).length,
        verticals: segs.filter((g) => g.dx <= 0.5 && g.dy > 0.5).length,
        steps: title ? title.replace(/^Big days: /, '').split('; ').length : 0,
        values: values.map((b) => b.text), title,
        dotOff: Math.hypot((dot.left + dot.right) / 2 - last.x, (dot.top + dot.bottom) / 2 - last.y),
        dotIn: dot.right <= plot.right + 0.5 && dot.left >= plot.left - 0.5,
        to: (svg.getAttribute('aria-label').match(/ to (\d[\d,]*\d)/) ?? [])[1] ?? '',
      };
    })(),
  };
}));

// Contrast from pixels (shared with home-grid-check.mjs since render 92): ci/contrast.mjs.

try {
  for (const theme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('request', (r) => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && u !== 'about:blank') external.push(u); });
    // The pagers hold still while the page is measured (they never page by themselves under reduced motion).
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(PAGE);
    await page.evaluate(([t, css]) => { document.documentElement.dataset.theme = t; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }, [theme, NOTEXT_CSS]);
    await page.waitForTimeout(150);
    say(`\n=== ${theme} ===`);
    const all = await page.evaluate(measure);
    const states = [...new Set(all.map((t) => t.state))];
    const units = [...new Set(all.map((t) => t.unit))];
    if (theme === 'light') {
      for (const u of units) for (const s of states) {
        const row = all.filter((t) => t.unit === u && t.state === s);
        const bad = row.filter((t) => t.overflow > 1 || t.sideways > 1 || t.spills.length || t.nameLines > 2);
        check(!bad.length, `unit ${u}px, ${s}: S, M and L fit their boxes, nothing spills${bad.length ? ': ' + bad.map((t) => `${t.size} overflow ${t.overflow}px, sideways ${t.sideways}px, name ${t.nameLines} lines${t.spills.length ? ', spills ' + t.spills.join('/') : ''}`).join('; ') : ''}`);
      }
      for (const s of states) {
        const row = all.filter((t) => t.state === s);
        if (TILE === 'agent') {
          const agree = new Set(row.map((t) => t.pill)).size === 1 && new Set(row.map((t) => t.footBtn)).size === 1 && !!row[0].footBtn;
          check(agree, `${s}: every size says the same ("${row[0].pill}", button "${row[0].footBtn}")`);
          // Render 105, the approved tile sheet: the portrait in its state ring is the hero at every size.
          const tone = row[0].port?.tone;
          check(row.every((t) => t.port && t.port.round && t.port.inside && t.port.tone === tone && t.port.live === (tone === 'live')), `${s}: the portrait in its ${tone} ring at every size, round and inside the tile${tone === 'live' ? ', "Live" on it' : ''} (${row.map((t) => t.size + ' ' + (t.port?.px ?? 0) + 'px').join(', ')})`);
          check(row.filter((t) => t.size !== 'S').every((t) => t.port.px > row.find((x) => x.size === 'S').port.px), `${s}: the portrait is larger at M and L than at S`);
          const Lc = row.filter((t) => t.size === 'L');
          check(Lc.every((t) => t.cards && t.cards.icons === 6 && t.cards.rows === 2 && t.cards.sameSize && !t.cards.tagCut), `${s}: L's six play styles are six icon cards in two rows of three, one size, every tag whole (${Lc.map((t) => t.cards ? `${t.cards.w}x${t.cards.h}` : 'none').join(', ')})`);
          check(row.every((t) => !t.choices || t.size === 'L'), `${s}: S and M draw no cards (the style's name, and at M Change)`);
          const noAgent = s === 'no-agent';
          const named = row.filter((t) => !(noAgent && t.size === 'L'));
          check(row.every((t) => t.styleCut <= 1), `${s}: the play style's name is never cut at S or M${row.some((t) => t.styleCut > 1) ? ': ' + row.filter((t) => t.styleCut > 1).map((t) => `${t.size} at ${t.unit}px, ${t.styleCut}px`).join(', ') : ''}`);
          check(new Set(named.map((t) => t.style)).size === 1 && !!named[0].style, `${s}: every size names the same play style ("${named[0].style}"${noAgent ? ', L none marked' : ''})`);
          const L = row.filter((t) => t.size === 'L');
          check(L.every((t) => t.choices === 6 && t.onCount === (noAgent ? 0 : 1) && t.onMarked && t.offPlain && t.links && t.pointer), `${s}: L draws the six play styles as choices, ${noAgent ? 'none marked (no agent)' : 'one marked current (check, accent edge, "Current")'}, each a link to My agent with its style and a pointer`);
          const posed = row.filter((t) => t.poses);
          if (posed.length) check(posed.every((t) => t.poses.hov !== t.poses.rest && t.poses.prs !== t.poses.rest && t.poses.prs !== t.poses.hov), `${s}: a hovered and a pressed choice each look different from a resting one, and from each other (${posed.length} tiles)`);
        } else if (TILE === 'store') {
          const offers = row[0].offers, wallet = row[0].wallet;
          // Layout C (owner 2026-11-29, point 4): the balance is the top bar's; no size draws it.
          check(row.every((t) => t.credits === ''), `${s}: no size draws the credit balance (the top bar has it)`);
          check(row.every((t) => !t.cosmetic), `${s}: no cosmetic on the tile at any size (the packs are the hero)`);
          const M = row.filter((t) => t.size === 'M'), L = row.filter((t) => t.size === 'L'), S = row.filter((t) => t.size === 'S');
          const shown = offers.slice(0, 2);
          check(S.every((t) => t.pbs.length === 0) && M.every((t) => offers.length ? t.pbs.length === 1 && t.pbs[0].hero && t.pbs[0].offer === offers[0].setCode && t.pbs[0].count === 1 : t.pbs.length === 0), `${s}: S draws no pack; M exactly the featured pack${offers.length ? ` (${offers[0].name})` : ' (none on sale)'}`);
          // Render 108: L pages every offer (1 and 10 a page) on the shared pager, so every pack keeps its size.
          check(L.every((t) => t.pbs.length === offers.length * 2 && offers.every((o) => t.pbs.some((p) => p.offer === o.setCode && p.count === 1) && t.pbs.some((p) => p.offer === o.setCode && p.count === 10)) && (!offers.length || (t.shelf && t.shelf.per === 2 && t.shelf.pages === offers.length && t.shelf.pause === offers.length > 1)) && t.pbs.filter((p) => p.page === 'on').length === Math.min(2, offers.length * 2)), `${s}: L draws 1 and 10 of each of ${offers.length} offer(s), one offer a page${offers.length > 1 ? ' with a pause control' : ''}`);
          // The owner's 2026-11-30 ask: the packs larger, every pack one size, the same at M and L, nothing cut off.
          for (const u of units) {
            // Render 114 (owner 2026-12-01 point 1): L's packs larger again, "every pack still one width": one width
            // within each size, L's at least M's.
            const wOf = (z) => row.filter((t) => t.unit === u && t.size === z).flatMap((t) => t.pbs.filter((p) => p.page === 'on').map((p) => p.pw));
            const wm = wOf('M'), wl = wOf('L');
            const one = (ws) => !ws.length || Math.max(...ws) - Math.min(...ws) <= 0.5;
            if (wm.length || wl.length) check(one(wm) && one(wl) && (!wm.length || !wl.length || Math.min(...wl) >= Math.max(...wm) - 0.5), `${s}, unit ${u}px: every pack one width within M and within L, L's at least M's (M ${wm.length ? Math.max(...wm) : '-'} px, L ${wl.length ? Math.min(...wl) + '-' + Math.max(...wl) : '-'} px)`);
          }
          const on = row.flatMap((t) => t.pbs.filter((p) => p.page === 'on').map((p) => ({ ...p, size: t.size, unit: t.unit })));
          if (on.length) {
            check(on.every((p) => p.whole && p.chipClear), `${s}: every pack and its price chip whole inside the picture, the chip clear of the 10's count (${on.length} packs)`);
            const M1 = on.filter((p) => p.size === 'M'), L1 = on.filter((p) => p.size === 'L');
            check(M1.every((p) => p.fill >= 0.8), `${s}: M's pack fills its picture's height (${M1.map((p) => Math.round(p.fill * 100) + '%').join(', ')})`);
            check(L1.every((p) => p.fill >= 0.65), `${s}: L's packs fill most of the picture's height (65% or more since render 114, was 60%) (${[...new Set(L1.map((p) => Math.round(p.fill * 100) + '%'))].join(', ')})`);
          }
          const all = row.flatMap((t) => t.pbs);
          check(all.every((p) => (p.buy !== null) !== p.need && (p.buy !== null) === (wallet >= p.price) && p.shown === p.price && (p.buy === null || p.buy === `${p.offer}:${p.count}`)), `${s}: each pack has Buy (carrying its purchase) only when ${wallet} credits cover it, else how many more; the price on the art is the price (${all.length} packs)`);
        } else if (TILE === 'packs') {
          check(new Set(row.map((t) => t.count)).size === 1, `${s}: every size says the same count ("${row[0].count || 'none'}")`);
          check(row.filter((t) => t.size === 'S').every((t) => !t.why), `${s}: S keeps to the count (no sentence)`);
          check(row.every((t) => t.fanOut <= 1), `${s}: the stack stays inside the tile at every size`);
          // Render 108 (the approved sheet): the stack with the count on it is the hero; it opens the pick row.
          const n = Number(row[0].count);
          check(row.every((t) => t.stack && t.stack.countOn && t.stack.clearBtn && t.stack.packs === Math.min(3, n) && t.stack.link === (n ? 'pack-pick.html' : null)), `${s}: every size draws the stack (${Math.min(3, n)} packs) with the count on it, clear of the button${n ? ', a tap opening the pick row' : ''}`);
          for (const u of units) { const h = Object.fromEntries(row.filter((t) => t.unit === u).map((t) => [t.size, t.stack.h])); check(h.S < h.M && h.M < h.L, `${s}, unit ${u}px: the stack grows with the tile (S ${h.S}, M ${h.M}, L ${h.L} px)`); }
          check(row.every((t) => n ? t.openBtn?.text === 'Open a pack' && t.openBtn.href === 'pack-pick.html' && t.openBtn.step === 'open' : t.openBtn?.text === (t.size === 'S' ? 'Buy packs' : 'Get packs in the Store') && t.openBtn.go === 'cards' && !t.openBtn.step), `${s}: the button is ${n ? '"Open a pack" (the loop\'s open step, to the pick row)' : '"Get packs in the Store" (S "Buy packs"; not a loop step)'}`);
          check(row.every((t) => !t.lastPulls && !t.meters.length && !/Guaranteed|Full Art|Mythic/.test(t.bodyText)), `${s}: no size says anything of the guarantees (owner 2026-12-01 point 4, render 114); no last pulls`);
        } else if (TILE === 'collection') {
          // Render 106 (the approved tile sheet): the showcase is the hero; one card width at every size. Render 107
          // (owner 2026-11-30): "Card showcase", 1 / 3 / 6, the total cards owned in the header, the owner's pins first.
          const e = row[0].expect;
          const per = { S: 1, M: 3, L: 6 };
          check(row.every((t) => t.name === 'Card showcase'), `${s}: the tile is named "Card showcase" at every size`);
          check(row.every((t) => t.show && t.show.per === per[t.size] && t.show.items === e.pages.S && t.show.shown === Math.min(per[t.size], t.show.items) && t.show.pages === e.pages[t.size]), `${s}: the showcase shows 1 / 3 / 6 a page at S / M / L (${row.map((t) => `${t.size} ${t.show?.shown} of ${t.show?.items}, ${t.show?.pages} page${t.show?.pages === 1 ? '' : 's'}`).join('; ')})`);
          for (const u of units) {
            const ws = row.filter((t) => t.unit === u).flatMap((t) => t.show.w);
            check(ws.length && Math.max(...ws) - Math.min(...ws) <= 0.5, `${s}, unit ${u}px: one card width at every size (${Math.min(...ws)}-${Math.max(...ws)} px)`);
          }
          check(row.every((t) => t.show.inside && t.show.ctlClear), `${s}: every shown card inside the tile, under the header; the pause control clear of the cards`);
          check(row.every((t) => t.show.drawn === t.show.shown), `${s}: every shown card is drawn with its printed face (the site's face bundle)`);
          const firstName = e.first + (e.pins ? ', pinned' : '');
          check(row.every((t) => t.show.first === firstName && t.show.named), `${s}: the showcase starts with "${firstName}" at every size; each card is named (role img), its face a picture`);
          check(row.filter((t) => t.size === 'L').every((t) => t.pinnedNames.length === e.pins && t.pinnedNames.join('|') === e.pinNames.map((n) => n + ', pinned').join('|')), `${s}: the owner's pins lead, in order (${e.pins} of up to 6: ${e.pinNames.join(', ') || 'none sent'})`);
          check(row.every((t) => t.show.pause === (t.show.pages > 1)), `${s}: a pause button wherever it pages by itself (WCAG 2.2.2), none on one page`);
          check(row.every((t) => (t.size === 'S' ? t.cnt === '' : t.cnt === `${e.owned}cards`)), `${s}: the total cards owned in the header at M and L ("${e.owned} cards"), none at S`);
          check(row.every((t) => !t.ringAny && t.anyBtn === 0), `${s}: no set ring and no button on the tile (L's sixth slot is a card; the arrow opens the binder)`);
          check(row.every((t) => t.show.ctlIn), `${s}: the pause control and the page count sit inside the showcase`);
          check(row.every((t) => t.priBtns === 0 && t.binderRows === 0), `${s}: no filled button (the loop's steps are elsewhere); rare finds and cards by faction are the binder's`);
        } else if (TILE === 'daily') {
          // Render 104 (the approved tile sheet): the ring of the day's pay is the hero at every size.
          const e = row[0].expect;
          check(row.every((t) => t.earned === String(e.earned) && t.payRing && t.payRing.numIn), `${s}: every size says the same credits from wins ("${e.earned}"), inside the ring`);
          check(row.every((t) => t.payRing && t.payRing.arcs === e.arcs && t.payRing.got === e.got && t.payRing.next === e.next && t.payRing.inside), `${s}: the ring has one arc per paid win (${e.arcs}), ${e.got} earned, ${e.next ? 'the next one lit' : 'none lit (every paid win in)'}, inside the tile (${row.map((t) => t.size + ' ' + (t.payRing?.px ?? 0) + 'px').join(', ')})`);
          check(row.every((t) => (e.nextPays ? t.nextText.includes('+' + e.nextPays) : /all in|All earned/.test(t.nextText))), `${s}: every size says what the next win pays (${e.nextPays ? '+' + e.nextPays : 'all in'}: "${row.map((t) => t.nextText).join('" / "')}")`);
          check(row.every((t) => (e.waiting ? t.claim === 'pri:claim' : t.claim === '' && /claimed/i.test(t.freeText))), `${s}: Claim free pack (filled, the loop's claim step) only when one waits (${e.waiting} waiting); else "claimed"`);
          check(row.every((t) => t.steps === 0), `${s}: no step list on the tile (the ring is the steps; the list is on Results)`);
          check(row.filter((t) => t.size === 'L').every((t) => t.paidLis === e.results), `${s}: L lists today's results (${e.results || 'none yet'})`);
        } else if (TILE === 'history') {
          // Render 104 (the approved tile sheet): the last result as a banner in its colour; the ones before as chips.
          const e = row[0].expect;
          check(row.every((t) => t.banner && t.banner.word === e.last && t.banner.tone === e.tone && t.banner.inside && !t.banner.cut), `${s}: every size leads with the last match as a ${e.tone} banner ("${e.last}"), inside the tile, no line cut without its title`);
          const by = { S: 0, M: e.m, L: e.l };
          check(row.every((t) => t.chipsShown.length === by[t.size] && t.chipsShown.join('') === e.shorts.slice(0, by[t.size]).join('') && t.chipsIn), `${s}: the matches before it as chips, never the last again: S none, M ${e.m}, L ${e.l} (${e.shorts.join(' ') || 'none'}), inside the tile`);
          check(row.every((t) => t.replayBtn === (t.size === 'L' ? e.replay : 0)), `${s}: L has Replay only when the last match's replay was kept (${e.replay}), M and S none`);
          check(row.every((t) => t.rowsList === 0), `${s}: no per-match rows on the tile (they moved to Results)`);
        } else if (TILE === 'notif') {
          const e = row[0].expect;
          check(row.every((t) => (e.unread ? t.unreadBig === String(e.unread) && !t.caught : t.caught && !t.unreadBig)), `${s}: every size says the same new count (${e.unread || 'all caught up'})`);
          check(row.filter((t) => t.size === 'S').every((t) => t.latest === e.latest && !t.arows.length), `${s}: S names the newest new alert ("${e.latest || 'none'}") and lists none`);
          const by = { S: 0, M: e.m, L: e.l };
          check(row.every((t) => t.arows.length === by[t.size] && t.arows.map((a) => a.t).join('|') === e.titles.slice(0, by[t.size]).join('|')), `${s}: M lists the newest ${e.m}, L ${e.l}, newest first`);
          check(row.every((t) => t.arows.every((a) => a.to && a.twoLines && a.oneLine)), `${s}: each alert is one link to the tile that owns it, in two lines, each kept to one line`);
          check(row.every((t) => t.size === 'S' || t.moreNew === (t.size === 'M' ? e.moreM : e.moreL)), `${s}: a "more new" line counts the new ones not shown (M ${e.moreM}, L ${e.moreL})`);
        } else {
          const agree = new Set(row.map((t) => t.rating)).size === 1 && new Set(row.map((t) => t.tier)).size === 1;
          check(agree, `${s}: every size says the same rating and tier ("${row[0].rating}", "${row[0].tier}")`);
          // Render 103 (the approved tile sheet): the tier ladder is the hero at M and L, none at S (owner 2026-11-29);
          // the next step says the same at every size; the agent is one marker on the rail; L's names never overlap.
          const ml = row.filter((t) => t.size !== 'S');
          check(ml.every((t) => t.ladders === 1) && row.filter((t) => t.size === 'S').every((t) => t.ladders === 0), `${s}: the tier ladder at M and L, none at S`);
          const key = (x) => (x.match(/\d+|Diamond|Mythic|Platinum|Gold|Silver|Top tier|place/g) || []).join(' ');
          // S and M name the next tier; L (render 109, owner 2026-11-30) the next step, the ring's meaning: the same
          // points when the next step is the next tier's first, fewer when it is a step inside the tier.
          const sm = row.filter((t) => t.size !== 'L'), ls = row.filter((t) => t.size === 'L');
          check(new Set(sm.map((t) => key(t.climbText))).size === 1, `${s}: S and M name the same next tier ("${sm.map((t) => t.climbText).join('" / "')}")`);
          const nt = sm[0].climbText.match(/(\d+) points to (\w+)/);
          const okL = (c) => { if (/more to place/.test(sm[0].climbText)) return key(c) === key(sm[0].climbText); if (/Top tier/.test(sm[0].climbText)) return c === 'Top tier'; const m = c.match(/^(\d+) to (\w+)(?: ([123]))?$/); if (!m || !nt) return false; const same = m[2] === nt[2] && (m[3] ?? '1') === '1'; return same ? Number(m[1]) === Number(nt[1]) : m[3] !== undefined && Number(m[1]) < Number(nt[1]); };
          check(ls.every((t) => okL(t.climbText)), `${s}: L names the next step, never further than the next tier ("${ls[0].climbText}" vs "${sm[0].climbText}")`);
          // The emblem (owner points 1-4): at L only, in place of the tier's label; its pips light the step (none at
          // Mythic or in placement); the ring is there, with progress unless the step has just begun.
          const tierWord = row[0].tier.replace(/ .*/, '');
          check(ls.every((t) => t.emb && t.emb.visibleTierText === 0 && t.emb.ring && t.emb.inside) && sm.every((t) => !t.emb), `${s}: L shows the tier as an emblem with its ring, no tier label beside it; S and M keep their label`);
          const placedRow = !/of \d+ matches/.test(row[0].tier);
          check(ls.every((t) => placedRow ? t.emb.tier === tierWord : t.emb.tier === 'Placement'), `${s}: the emblem is the agent's tier (${ls[0].emb.tier})`);
          check(ls.every((t) => (t.emb.tier === 'Mythic' || t.emb.tier === 'Placement' ? t.emb.pips === 0 : t.emb.pips === 3 && t.emb.on === Number(t.emb.step) && t.emb.on >= 1)), `${s}: the pips light the step (${ls[0].emb.on} of ${ls[0].emb.pips}; Mythic and placement have none)`);
          check(ls.every((t) => (t.emb.placing ? t.emb.cap === '' : t.emb.cap === (t.emb.tier === 'Mythic' ? 'Mythic' : `${t.emb.tier} ${t.emb.step}`) && t.emb.cap === t.emb.title)), `${s}: L's caption under the emblem names the tier and step ("${ls[0].emb.cap || 'none in placement'}")`);
          check(ls.every((t) => t.emb.ladShare >= 50 && t.emb.level >= 32 && t.emb.maxGap <= 64), `${s}: L uses its space: the ladder ${ls.map((t) => t.emb.ladShare).join('/')}% of the width (50+, was a thin column), its levels ${ls.map((t) => t.emb.level).join('/')} px broad (32+; main 18-20), the emblem side's largest empty run ${ls.map((t) => t.emb.maxGap).join('/')} px (64 or less)`);
          check(ls.every((t) => /step \d of 3|top rank|In placement/.test(t.emb.label)), `${s}: the emblem's accessible name says the tier and the step ("${ls[0].emb.label}")`);
          // The ladder as levels (owner points 1-5).
          const lv = ml.map((t) => t.levels);
          const want = placedRow ? (() => { const tiers = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond', 'Mythic'], i = tiers.indexOf(tierWord); return tiers.map((_, k) => (k < i ? 'lit' : k === i ? 'cur' : 'dim')).join(''); })() : 'dim'.repeat(6);
          check(lv.every((v) => v.st === want), `${s}: the tiers read as levels: earned lit, its own brightest, the rest dimmed (${lv[0].st})`);
          check(lv.every((v) => v.small === 'Bronze,Silver,Gold,Platinum,Diamond,Mythic' && v.text === 0 && /Bronze, Silver, Gold, Platinum, Diamond, Mythic/.test(v.aria)), `${s}: a small emblem at each level in place of the text labels, the names in the ladder's accessible name`);
          check(lv.every((v) => v.ticks === 10), `${s}: two step ticks in each tier below Mythic (${lv[0].ticks})`);
          check(lv.every((v) => v.portrait === 1), `${s}: the agent is its small portrait in its ring`);
          check(lv.every((v) => (placedRow ? (v.wk === '' ? /this week/.test(v.aria) === false : /this week (up|down) \d+/.test(v.aria) && v.aria.includes(v.wk)) : v.wk === '')), `${s}: this week's move drawn with its direction in words too (${lv[0].wk || 'none'}, ghost ${lv[0].ghost})`);
          check(ml.every((t) => t.ladder.me === 1 && t.ladder.inside && t.ladder.labsIn && !t.ladder.overlap), `${s}: one marker for the agent on the rail, the ladder and its labels inside the tile, no two labels overlapping ("${ml.find((t) => t.size === 'L')?.ladder.you}")`);
          check(row.every((t) => !t.standings && !t.chart && t.dotRows === 0), `${s}: the chart, the form and the standings are off the tile (moved to Results)`);
          // The rating chart (render 92, owner 2026-11-28 point 8).
          const ch = row.filter((t) => t.chart);
          if (ch.length) {
            const c0 = ch[0].chart;
            check(ch.every((t) => t.chart.namesNear >= 2 && !t.chart.namesOverlap), `${s}: the chart's tier names never touch the line (closest ${Math.min(...ch.map((t) => t.chart.namesNear)).toFixed(1)}px) or each other`);
            check(ch.every((t) => t.chart.steepSlopes === 0), `${s}: no slope on the chart reads as a straight drop (steeper than 75deg and over 6px)${ch.some((t) => t.chart.steepSlopes) ? ': ' + ch.map((t) => `${t.unit}px ${t.chart.steepSlopes}`).join(', ') : ''}`);
            check(ch.every((t) => t.chart.verticals === t.chart.steps), `${s}: every vertical on the chart is a big day, each named with its value in the chart's title (${c0.steps} step${c0.steps === 1 ? '' : 's'})`);
            check(ch.every((t) => t.chart.valuesNear >= 1 && !t.chart.valuesOut.length && !t.chart.valuesOverlap), `${s}: each step's value (${c0.values.join(', ') || 'none'}) is clear of the line (closest ${Math.min(...ch.map((t) => t.chart.valuesNear)).toFixed(1)}px), inside the plot and clear of the others`);
            check(ch.every((t) => t.chart.dotOff <= 1.5 && t.chart.dotIn), `${s}: the line ends in a dot on its last point, inside the plot`);
            check(ch.every((t) => t.chart.to === t.rating.replace(/[^\d,]/g, '')), `${s}: the chart ends at the tile's rating ("${c0.to}")`);
          }
        }
      }
    }
    check(all.every((t) => !t.hero), `${theme}: no tile is the hero panel (${all.length} tiles)`);
    if (TILE === 'agent') {
      // A real pointer on a resting choice (not the .hov pose): it changes.
      const sel = '.case[data-case="playing"][data-unit="191"] .tile.s-L .choice:not(.on)';
      const before = await page.$eval(sel, (c) => getComputedStyle(c).backgroundColor + getComputedStyle(c).boxShadow);
      await page.hover(sel); await page.waitForTimeout(200);
      const after = await page.$eval(sel, (c) => getComputedStyle(c).backgroundColor + getComputedStyle(c).boxShadow);
      await page.mouse.move(0, 0); await page.waitForTimeout(200);
      check(before !== after, `${theme}: a real pointer over a resting play style changes its look`);
    }
    for (const u of units) {
      const c = await contrast(page, `.case[data-unit="${u}"] .tile`);
      check(c.worst >= 4.5, `${theme}, unit ${u}px: every text line on the glass reads at 4.5:1 or more, measured from the pixels (lowest ${c.worst.toFixed(1)}:1, ${c.who})`);
    }
    // The tightest unit (191 px, the grid at 1280), in each theme.
    const box = await page.evaluate(() => { const a = document.querySelectorAll('.case[data-unit="191"]'); const r1 = a[0].getBoundingClientRect(), r2 = a[a.length - 1].getBoundingClientRect(); return { y: r1.top + scrollY, h: r2.bottom - r1.top }; });
    await page.screenshot({ path: join(OUT, `${TILE}-states-1280-${theme}.jpg`), type: 'jpeg', quality: 72, fullPage: true, clip: { x: 0, y: box.y, width: 1040, height: box.h } });
    await ctx.close();
  }
  check(!errors.length, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  check(!external.length, `no outside requests${external.length ? ': ' + external.join(', ') : ''}`);
} catch (e) {
  fail++;
  say(`FAIL the run stopped: ${e && e.stack || e}`);
}
say(`\n${pass} PASS, ${fail} FAIL`);
writeFileSync(join(OUT, 'check.txt'), lines.join('\n') + '\n');
await browser.close();
process.exitCode = fail ? 1 : 0;
