// The website's card-face bundle (render/src/site/siteFaces.ts FACE_SCRIPT): Season 0's own face code.
window.SITE_FACE = (function () {

  // The owner website's hooks, when the page runs inside it (site mode): the
  // website (same origin, the page's parent) sets window.PACK_SITE_HOST =
  // { sound: { read, write }, close() } before it loads the page. Anything
  // else (a standalone page, a parent on another origin) is no host.
  function packSiteHost() {
    try { if (window.parent && window.parent !== window && window.parent.PACK_SITE_HOST) return window.parent.PACK_SITE_HOST; } catch (e) { /* another origin */ }
    return null;
  }
  // The sound store the site mode mounts: the account's setting through the
  // host; without one, nothing remembered (sound on, the default volume).
  function packSiteSoundStore() {
    var h = packSiteHost();
    if (h && h.sound) return h.sound;
    return { read: function () { return null; }, write: function () {} };
  }
  // How far a drag across the pack's top has torn it, 0-1: the horizontal
  // distance over 70% of the pack's width. Dragging back doesn't un-tear.
  function packTearProgress(prev, x0, x, width) {
    var p = (x - x0) / Math.max(1, width * 0.7);
    return Math.max(prev, Math.min(1, Math.max(0, p)));
  }
  // The tear that follows the cursor (render session 58): each move along
  // the strip advances the tear's head by exactly the distance moved to the
  // right (over the cut's length, 88% of the pack's width), from wherever
  // it was held; moving back, or letting go, holds it where it is.
  function packTearStep(prev, dx, width) {
    return Math.max(0, Math.min(1, prev + Math.max(0, dx) / Math.max(1, width * 0.88)));
  }
  // The drag's speed for the rip sound, px per ms, smoothed over the last
  // moves so one jittery event doesn't spike it.
  function packDragSpeed(prev, dx, ms) {
    var v = Math.abs(dx) / Math.max(4, ms);
    return Math.round((prev * 0.55 + v * 0.45) * 1000) / 1000;
  }
  // Foil scraps thrown off the tear's head for a move of dx px: about one
  // per 7 px, at most 6 a move.
  function packScrapCount(dx) {
    return Math.max(0, Math.min(6, Math.floor(Math.max(0, dx) / 7)));
  }
  // The burst at the end of the tear for a pack's tell: how far it spreads
  // (in multiples of a 10 px seed), how long, how many motes, how strong
  // the screen flash. Grows with the best card's rung (0-4).
  function packBurstPlan(size, rung) {
    var r = Math.max(0, Math.min(4, rung | 0));
    return { scale: Math.round(18 + 52 * size), ms: 620 + r * 170, motes: 24 + r * 34, flash: Math.round((0.22 + r * 0.12) * 100) / 100, ring: r >= 1 };
  }
  // The pack's own art plate (render 58): a circuit field and the four
  // faction marks around the emblem, code-drawn, the same on every pack
  // of a set (the pack never hints at what it holds).
  function packPlateSvg(setCode) {
    var seed = 0; for (var i = 0; i < setCode.length; i++) seed = (seed * 31 + setCode.charCodeAt(i)) >>> 0;
    var a = seed || 1; function rnd() { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }
    var W = 100, H = 160, out = ['<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true">'];
    for (var t = 0; t < 22; t++) {
      var x = rnd() * W, y = 18 + rnd() * (H - 30), pts = [x.toFixed(1) + ',' + y.toFixed(1)];
      for (var k = 0; k < 4; k++) { if (k % 2 === 0) x += (rnd() - 0.5) * 34; else y += (rnd() - 0.5) * 26; pts.push(x.toFixed(1) + ',' + y.toFixed(1)); }
      out.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="rgba(160,200,255,0.16)" stroke-width="0.6"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="0.9" fill="rgba(200,225,255,0.4)"/>');
    }
    var cols = ['#35c9ff', '#ff7d24', '#8bff5c', '#d565ff'];
    for (var f = 0; f < 4; f++) {
      var ang = -Math.PI / 2 + f * Math.PI / 2 + Math.PI / 4, cx = 50 + Math.cos(ang) * 30, cy = 77 + Math.sin(ang) * 30;
      out.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="4.2" fill="none" stroke="' + cols[f] + '" stroke-opacity="0.7" stroke-width="0.8"/><circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="1.5" fill="' + cols[f] + '" fill-opacity="0.8"/>');
    }
    out.push('<circle cx="50" cy="77" r="30" fill="none" stroke="rgba(191,227,255,0.22)" stroke-width="0.6" stroke-dasharray="2 3"/><circle cx="50" cy="77" r="38" fill="none" stroke="rgba(191,227,255,0.12)" stroke-width="0.5"/>');
    out.push('</svg>');
    return out.join('');
  }
  // What a release on the top card means: a tap (barely moved), a swipe
  // (moved far enough sideways) or neither (let go mid-drag: snap back).
  function packGesture(dx, dy, ms) {
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 10 && ms < 600) return 'tap';
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'swipeLeft' : 'swipeRight';
    return 'none';
  }
  // Hold to tilt (owner 2026-10-18): what a press that hasn't been let go
  // has become. 'tilt' once it has been held still for T.holdMs, or (where
  // a move means nothing else, swipe false) once it has moved T.dragPx;
  // 'move' when it moved first where a move is a swipe (the reveal stack:
  // the swipe keeps it); else still 'pending'. Release on 'pending' or
  // 'move' is read by packGesture as before; release on 'tilt' never counts
  // as a tap or a swipe.
  function packHoldState(dx, dy, ms, swipe, T) {
    var dist = Math.sqrt(dx * dx + dy * dy);
    if (dist >= T.dragPx) return swipe ? 'move' : 'tilt';
    return ms >= T.holdMs ? 'tilt' : 'pending';
  }
  // The lean for a finger at (x, y) over the card (0-1 each, may run off
  // the card): the side under the finger dips away, up to max degrees
  // each way, reached at the card's edge.
  function packTiltAngles(x, y, max) {
    function c(v) { return Math.max(-1, Math.min(1, v)); }
    var ry = c((x - 0.5) * 2) * max, rx = c((0.5 - y) * 2) * max;
    return { rx: Math.round(rx * 10) / 10 || 0, ry: Math.round(ry * 10) / 10 || 0 };
  }
  // A finish's sound tier: small hits lift, big ones climb.
  function packRiseTier(kind) {
    return kind === 'gold' || kind === 'secret' || kind === 'zeroDay' || kind === 'prototype' ? 'spectacle' : 'normal';
  }
  // The label a finish gets on the summary and in the hint.
  function packFinishLabel(finish) {
    return { standard: '', foil: 'FOIL', fullArt: 'FULL ART', altArt: 'ALT ART', glitch: 'GLITCH', secret: 'SECRET', gold: 'GOLD', prototype: 'PROTOTYPE', tournament: 'PRIZE', zeroDay: 'ZERO-DAY', signature: 'SIGNATURE' }[finish] || '';
  }
  // The finishes, best first (the ten-pack summary's chips and order).
  function packFinishOrder() {
    return ['zeroDay', 'prototype', 'tournament', 'secret', 'gold', 'glitch', 'altArt', 'fullArt', 'foil', 'standard'];
  }
  // Which packs of a ten-pack open a summary tile came from: "pack 3",
  // "packs 2, 7", "packs 1, 4 +3" past three.
  function packListLabel(packs) {
    if (packs.length === 1) return 'pack ' + packs[0];
    var head = packs.slice(0, 3).join(', ');
    return 'packs ' + head + (packs.length > 3 ? ' +' + (packs.length - 3) : '');
  }
  // The lasting look a settled card wears over its face: which shader
  // layer (or its CSS stand-in), and how strong. '' for a plain card.
  function packFinishLayerName(reveal) {
    return { foil: 'foil', fullArt: 'foil', altArt: 'foil', secret: 'foil', gold: 'gold', prototype: 'gold', glitch: 'glitch', zeroDay: 'zeroDay', signature: 'signature' }[reveal] || '';
  }
  function packFinishLayerAmt(reveal) {
    return { foil: 1, fullArt: 0.55, altArt: 0.55, secret: 0.55, gold: 1, prototype: 0.5, glitch: 0.18, zeroDay: 0.75, signature: 0.85 }[reveal] || 0;
  }
  // What a tap (or a swipe) on a ten-pack row does, in the tap-driven
  // opening (owner 2026-10-18): turn over the card tapped if it waits face
  // down, else the first face-down card left, else move on to the next pack
  // (the summary after the last). downs: the row's face-down cards, in
  // order; tapped: the card under the tap, or -1.
  function packRowTap(downs, tapped, last) {
    if (tapped >= 0 && downs.indexOf(tapped) >= 0) return { flip: tapped };
    if (downs.length) return { flip: downs[0] };
    return { next: last ? 'summary' : 'pack' };
  }
  // How long a fast (not full-reveal) pack of a ten-pack open takes at a
  // speed: sealed, torn, dealt, each face-down card turned in turn, held.
  // Mirrors Auto's own beats (tearMini, dealRow, autoRow).
  // Render 62: each stop plays its own build at 1x (tap to hit, then its
  // hold), whatever the speed; a card without a build (old data) still
  // turns over in T.flip at the speed.
  function packFastDuration(cards, sparks, T, speed) {
    var stops = 0;
    cards.forEach(function (c) { if (packRowHeld(c)) stops += c.build ? c.build.hitAt + c.build.hold : T.flip / speed; });
    return (T.sealed + T.tear + cards.length * T.deal + 160 + (sparks ? T.hitHold : T.hold)) / speed + stops;
  }
  // A card Open 10 stops on (render 62, packOpening.ts isBulkStop): every
  // card above a snap on the reveal ladder (its build is held). Old data
  // without a build: the face-down ones.
  function packRowHeld(c) { return c.build ? !!c.build.held : !!c.faceDown; }
  var PACK_RARITY_LABEL = { Common: '● Common', Uncommon: '◆ Uncommon', Rare: '★ Rare', Mythic: '✦ Mythic' };
  function packEsc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  // Which finishes show their art across the whole card. Owner 2026-10-18:
  // "a finish rarer than Full Art always shows its artwork across the whole
  // card ... a rarer card must never look smaller than a Full Art." Only
  // Standard and Foil are commoner than Full Art (S0-odds-2's shine slot:
  // Full Art 9%, Glitch 4%, Alt Art 3%, the rest rarer still), so every
  // other finish is full bleed: Full Art, Alt Art, Glitch, the secret
  // illustrations, Gold, Prototype (and a prize copy) and Zero-Day.
  function packFullBleed(reveal) { return reveal !== 'plain' && reveal !== 'foil'; }
  // The rules box. A modal ("choose one") card prints its modes, each with
  // its name and its own rules text, under CHOOSE ONE: its abilities list
  // holds only what the modes share, which is nothing on the Zero-Day cards.
  function packRulesHtml(f) {
    var modes = f.modes || [];
    var body = f.text.map(function (t) { return '<p>' + packEsc(t) + '</p>'; }).join('');
    if (modes.length) body += '<p class="choose">CHOOSE ONE</p>' + modes.map(function (m) { return '<p class="mode"><b>' + packEsc(m.name) + '</b> ' + packEsc(m.text) + '</p>'; }).join('');
    return '<div class="text' + (modes.length ? ' modal' : '') + '">' + body + (f.flavor ? '<p class="flav">' + packEsc(f.flavor) + '</p>' : '') + '</div>';
  }
  // One card face, under the owner-approved layout
  // (render/reference/card-text-layout.html). settled: the card already
  // wears its finish's look (face up, or after its reveal); a card still to
  // be revealed turns over showing its plain face first. setCode names the
  // set on a Prototype's foil line.
  // An agent's signature card (render session 28) is reveal 'signature': a
  // full-bleed white-gold face whose number reads "PR-001 · 1 OF 1". With
  // c.artPending (the pick screen, before the store draws the card's
  // art-pool piece) its art window shows that the piece is still to come.
  function packFaceHtml(c, opts, setCode) {
    opts = opts || {};
    var f = c.face, settled = !!opts.settled, sig = c.reveal === 'signature';
    var variant = c.reveal === 'altArt' ? 'alt' : c.reveal === 'secret' ? 'illustration' : sig ? 'signature' : '';
    var cls = 'face faction-' + f.faction + (settled && packFullBleed(c.reveal) ? ' full' : '') + (settled && c.reveal === 'gold' ? ' goldframe' : '') + (settled && c.reveal === 'glitch' ? ' corrupt' : '') + (settled && c.reveal === 'zeroDay' ? ' zdface' : '') + (settled && sig ? ' sigface' : '') + (c.prototype ? ' proto' : '') + (f.modes && f.modes.length ? ' modal' : '');
    var type = f.type === 'Reserved' ? 'Zero-Day · Reserved' : f.type + ' · ' + f.faction;
    var number = c.prototype ? '<span class="foiltext mk' + (opts.pendingMarker ? ' pending' : '') + '">PROTOTYPE · ' + packEsc(setCode || 'S0') + '</span>' : packEsc(c.collectorNumber) + (c.finish === 'glitch' ? ' ░' : '') + (sig ? '<span class="oneof"> · 1 OF 1</span>' : '');
    var mark = c.reveal === 'altArt' ? 'ALT ART' : c.reveal === 'glitch' ? 'GL1TCH' : c.reveal === 'secret' ? 'SECRET' : c.reveal === 'zeroDay' ? 'ZERO-DAY' : sig ? 'SIGNATURE' : '';
    return '<div class="' + cls + '">' +
      '<div class="art">' + (c.artPending ? packArtPendingSvg() : packArtSvg(f, variant)) + '</div>' +
      '<div class="head"><span class="name">' + packEsc(f.name) + '</span>' + (f.cost === null ? '' : '<span class="cost">' + f.cost + '</span>') + '</div>' +
      (mark ? '<span class="mark">' + mark + '</span>' : '') +
      '<div class="type"><span>' + packEsc(type) + '</span><span class="rar">' + PACK_RARITY_LABEL[f.rarity] + '</span></div>' +
      packRulesHtml(f) +
      (f.attack === null ? '' : '<div class="stats"><span class="atk">' + f.attack + '</span><span class="hp">' + f.health + '</span></div>') +
      (c.prototype ? '<span class="plate' + (settled ? '' : ' pending') + '">' + c.prototype.serial + '/' + c.prototype.runSize + '</span>' : '') +
      '<div class="foot"><span class="setno"><svg><use href="#setsym"/></svg>' + number + '</span><span>' + (sig ? 'Signature · S0' : 'Season 0') + '</span></div>' +
      '</div>';
  }
  // The rules text's fit (render session 26). A face's text box is a fixed
  // share of the card, so a long card's flavor line was cut off at the
  // bottom, or ran under the attack/health boxes. The text steps down in
  // size until it fits its box and its last line clears those boxes. The
  // step is a share of the card-relative size (--fit), so the fit holds at
  // every card size; most cards keep step 1.
  var PACK_FIT_STEPS = [1, 0.93, 0.86, 0.8, 0.74, 0.68];
  function packTextCrowded(t, stats) {
    if (t.scrollHeight > t.clientHeight + 1) return true;
    var last = t.lastElementChild;
    if (!stats || !last) return false;
    var s = stats.getBoundingClientRect(), range = document.createRange();
    range.selectNodeContents(last);
    var rects = range.getClientRects();
    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      if (r.width > 0 && r.right > s.left && r.left < s.right && r.bottom > s.top + 1 && r.top < s.bottom) return true;
    }
    return false;
  }
  // The name's fit (render session 28): a long name steps its size down
  // until it fits beside the cost, instead of being cut off with "...". An
  // agent's signature card is all about its one-of-a-kind name, and the
  // generator's names run up to 30 characters.
  var PACK_NAME_FIT_STEPS = [1, 0.92, 0.85, 0.78, 0.72, 0.66];
  function packFitName(face) {
    var n = face.querySelector('.name');
    if (!n || !n.clientWidth) return 0;
    // The text's own width against its box, both measured on screen (so a
    // scaled card compares like for like); scrollWidth rounds, and a name a
    // fraction of a pixel too wide still gets its "...".
    var range = document.createRange();
    range.selectNodeContents(n);
    for (var i = 0; i < PACK_NAME_FIT_STEPS.length; i++) {
      n.style.setProperty('--nfit', String(PACK_NAME_FIT_STEPS[i]));
      if (range.getBoundingClientRect().width <= n.getBoundingClientRect().width + 0.25) break;
    }
    return Number(n.style.getPropertyValue('--nfit'));
  }
  function packFitText(face) {
    packFitName(face);
    var t = face.querySelector('.text');
    if (!t || !t.clientHeight) return 0;
    var stats = face.querySelector('.stats');
    // Render session 75: a long booster card's Prototype face (its text box
    // is shorter, the serial plate sits under it) was still crowded at the
    // smallest step, its flavor line cut mid-word. The rules are what the
    // card does; the flavor line is not. So when the smallest step still
    // doesn't fit, the flavor line goes and the steps run again.
    t.classList.remove('noflav');
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < PACK_FIT_STEPS.length; i++) {
        t.style.setProperty('--fit', String(PACK_FIT_STEPS[i]));
        if (!packTextCrowded(t, stats)) return PACK_FIT_STEPS[i];
      }
      if (pass || !t.querySelector('.flav')) break;
      t.classList.add('noflav');
    }
    return Number(t.style.getPropertyValue('--fit'));
  }
  // Fits every face as it is put on the page, wherever that happens (the
  // stack, a reveal, the ten-pack row, a summary tile, the viewer).
  function packFitWatch(root) {
    function fitIn(n) {
      if (n.nodeType !== 1) return;
      if (n.classList.contains('face')) packFitText(n);
      n.querySelectorAll('.face').forEach(packFitText);
    }
    fitIn(root);
    if (window.MutationObserver) new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(fitIn); }); }).observe(root, { childList: true, subtree: true });
  }
  // A small seeded generator for the placeholder art (mulberry32).
  function packRng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  // A signature card's placeholder art, seeded from its art-pool piece (two
  // cards that drew the same piece share it, as the pool means): a figure
  // of light standing in rings, over a sky in the piece's own hue. Any hue,
  // not the faction's: every signature card is Neutral, so the hue is what
  // tells one piece from another.
  function packSignatureArt(face, rnd) {
    var hue = face.visualSeed % 360, W = 100, H = 76, out = [];
    function hsl(h, s, l, a) { return 'hsla(' + Math.round(((h % 360) + 360) % 360) + ',' + s + '%,' + l + '%,' + (a === undefined ? 1 : a) + ')'; }
    var gid = 'sg' + face.visualSeed + '-' + face.visualPattern;
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">');
    out.push('<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + hsl(hue, 55, 14) + '"/><stop offset="0.6" stop-color="' + hsl(hue + 30, 60, 30) + '"/><stop offset="1" stop-color="' + hsl(45, 80, 70) + '"/></linearGradient>' +
      '<radialGradient id="' + gid + 'g" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff8e0" stop-opacity="0.95"/><stop offset="1" stop-color="#fff0c2" stop-opacity="0"/></radialGradient></defs>');
    out.push('<rect width="' + W + '" height="' + H + '" fill="url(#' + gid + ')"/>');
    // A horizon grid, the 90s floor running off to the vanishing point.
    for (var gy = 0; gy < 7; gy++) { var yy = 58 + gy * gy * 0.6; out.push('<line x1="0" y1="' + yy.toFixed(1) + '" x2="' + W + '" y2="' + yy.toFixed(1) + '" stroke="' + hsl(hue + 180, 90, 75, 0.25) + '" stroke-width="0.5"/>'); }
    for (var gx = -60; gx <= 160; gx += 14) out.push('<line x1="50" y1="56" x2="' + gx + '" y2="' + H + '" stroke="' + hsl(hue + 180, 90, 75, 0.2) + '" stroke-width="0.5"/>');
    var cx = 42 + rnd() * 16, cy = 32;
    out.push('<circle cx="' + cx.toFixed(1) + '" cy="' + cy + '" r="30" fill="url(#' + gid + 'g)" opacity="0.55"/>');
    // Rings: arcs with gaps, each turned its own way.
    var rings = 3 + Math.floor(rnd() * 3);
    for (var i = 0; i < rings; i++) {
      var r = 9 + i * 5.5, gap = 0.15 + rnd() * 0.5, off = rnd() * 6.283, a0 = off, a1 = off + 6.283 * (1 - gap);
      var x0 = cx + Math.cos(a0) * r, y0 = cy + Math.sin(a0) * r, x1 = cx + Math.cos(a1) * r, y1 = cy + Math.sin(a1) * r;
      out.push('<path d="M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A' + r + ' ' + r + ' 0 1 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + '" fill="none" stroke="' + hsl(45, 100, 88, 0.75 - i * 0.1) + '" stroke-width="' + (i === 0 ? 1.2 : 0.7) + '"/>');
    }
    // The figure: a shoulders-and-head silhouette made of light, its build
    // from the seed.
    var sw = 13 + rnd() * 6, hr = 4.6 + rnd() * 1.6;
    out.push('<path d="M' + (cx - sw).toFixed(1) + ' 60 Q' + (cx - sw * 0.85).toFixed(1) + ' ' + (cy + 9).toFixed(1) + ' ' + cx.toFixed(1) + ' ' + (cy + 7).toFixed(1) + ' Q' + (cx + sw * 0.85).toFixed(1) + ' ' + (cy + 9).toFixed(1) + ' ' + (cx + sw).toFixed(1) + ' 60 Z" fill="' + hsl(hue, 40, 8, 0.92) + '" stroke="#fff0c2" stroke-width="0.6"/>');
    out.push('<circle cx="' + cx.toFixed(1) + '" cy="' + (cy - 1).toFixed(1) + '" r="' + hr.toFixed(1) + '" fill="' + hsl(hue, 40, 8, 0.95) + '" stroke="#fff0c2" stroke-width="0.6"/>');
    // Circuit light running down from the head into the shoulders.
    for (var t = 0; t < 5; t++) { var tx = cx + (rnd() - 0.5) * sw * 1.4; out.push('<polyline points="' + cx.toFixed(1) + ',' + (cy + 7).toFixed(1) + ' ' + tx.toFixed(1) + ',' + (cy + 12 + rnd() * 6).toFixed(1) + ' ' + tx.toFixed(1) + ',60" fill="none" stroke="' + hsl(45, 100, 80, 0.55) + '" stroke-width="0.5"/>'); }
    out.push('</svg>');
    return out.join('');
  }
  var PACK_FACTION_HUE = { Cortex: 196, Aegis: 24, Swarm: 100, Null: 285, Neutral: 45 };
  // The placeholder art: a generative frame from the card's own attributes
  // (DESIGN.md: "driven by card attributes ... explicitly NOT an emoji or
  // glyph on a flat background"). Faction sets the palette, the card id's
  // seed the circuit traces and offsets, the type the central motif. 'alt'
  // is the Alt Art composition (the motif large and off centre, the palette
  // turned); 'illustration' a painted scene (layered ridges under a
  // sun disc) for the secret illustrations, until the art pass paints them.
  // The art window of a signature card on the pick screen: its art-pool
  // piece is drawn by the store only when the card is made, so there is no
  // picture yet, only the empty frame waiting for one.
  function packArtPendingSvg() {
    // Drawn for the whole card (a signature face is full bleed), the
    // waiting frame where the art window would be.
    var out = ['<svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="140" fill="#0b0d14"/>'];
    for (var x = 0; x <= 100; x += 8) out.push('<line x1="' + x + '" y1="0" x2="' + x + '" y2="140" stroke="rgba(255,240,194,0.07)" stroke-width="0.4"/>');
    for (var y = 0; y <= 140; y += 8) out.push('<line x1="0" y1="' + y + '" x2="100" y2="' + y + '" stroke="rgba(255,240,194,0.07)" stroke-width="0.4"/>');
    out.push('<rect x="22" y="24" width="56" height="44" rx="2" fill="none" stroke="rgba(255,240,194,0.4)" stroke-width="0.6" stroke-dasharray="2.4 1.6"/>');
    out.push('<text x="50" y="44" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="4.6" font-weight="700" letter-spacing="0.6" fill="rgba(255,240,194,0.75)">ART PIECE</text><text x="50" y="51" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-size="3.4" fill="rgba(255,240,194,0.5)">DRAWN WHEN MADE</text></svg>');
    return out.join('');
  }
  function packArtSvg(face, variant) {
    var rnd = packRng(face.visualSeed * 7919 + face.visualPattern * 104729 + (variant === 'alt' ? 77 : variant === 'illustration' ? 991 : 0));
    var hue = (PACK_FACTION_HUE[face.faction] || 200) + (face.visualSeed % 40) - 20 + (variant === 'alt' ? 140 : 0);
    var light = face.faction === 'Neutral' ? 62 : 52;
    function hsl(h, s, l, a) { return 'hsla(' + Math.round(((h % 360) + 360) % 360) + ',' + s + '%,' + l + '%,' + (a === undefined ? 1 : a) + ')'; }
    var W = 100, H = 76, out = [];
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">');
    // The gradient's id is page-wide, so it is named by what draws it: with
    // one shared id, every card on the page painted the first card's
    // background (render session 25 found it in the ten-pack row).
    var gid = 'pa' + face.visualSeed + '-' + face.visualPattern + '-' + (variant || 'n') + '-' + Math.round(hue);
    out.push('<defs><radialGradient id="' + gid + '" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="' + hsl(hue, 70, light + 8) + '"/><stop offset="0.55" stop-color="' + hsl(hue + 25, 65, 22) + '"/><stop offset="1" stop-color="' + hsl(hue + 40, 60, 8) + '"/></radialGradient></defs>');
    out.push('<rect width="' + W + '" height="' + H + '" fill="url(#' + gid + ')"/>');
    if (variant === 'signature') return packSignatureArt(face, rnd);
    if (variant === 'illustration') {
      out.push('<circle cx="' + (30 + rnd() * 40).toFixed(1) + '" cy="' + (18 + rnd() * 10).toFixed(1) + '" r="' + (10 + rnd() * 6).toFixed(1) + '" fill="' + hsl(hue + 180, 90, 75, 0.85) + '"/>');
      for (var layer = 0; layer < 5; layer++) {
        var y0 = 34 + layer * 8, amp = 6 + rnd() * 6, fr = 0.05 + rnd() * 0.07, ph = rnd() * 6;
        var d = 'M0 ' + H + ' L0 ' + y0.toFixed(1);
        for (var x = 0; x <= W; x += 4) d += ' L' + x + ' ' + (y0 + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 2.7 + ph) * amp * 0.35).toFixed(1);
        d += ' L' + W + ' ' + H + ' Z';
        out.push('<path d="' + d + '" fill="' + hsl(hue + layer * 18, 55, 40 - layer * 6, 0.92) + '"/>');
      }
      out.push('</svg>');
      return out.join('');
    }
    // Circuit traces: right-angled runs with a node at each end.
    var traces = 9 + Math.floor(rnd() * 6);
    for (var i = 0; i < traces; i++) {
      var tx = rnd() * W, ty = rnd() * H, pts = [tx.toFixed(1) + ',' + ty.toFixed(1)];
      for (var k = 0; k < 3; k++) { if (k % 2 === 0) tx += (rnd() - 0.5) * 50; else ty += (rnd() - 0.5) * 40; pts.push(tx.toFixed(1) + ',' + ty.toFixed(1)); }
      out.push('<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + hsl(hue + 10, 90, 70, 0.35) + '" stroke-width="0.7"/>');
      out.push('<circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="1.1" fill="' + hsl(hue, 100, 80, 0.7) + '"/>');
    }
    // The pattern axis (cardVisual.ts visualPatternFor): a background texture.
    var pat = face.visualPattern % 4;
    if (pat === 0) for (var s = -H; s < W; s += 7) out.push('<line x1="' + s + '" y1="' + H + '" x2="' + (s + H) + '" y2="0" stroke="rgba(0,0,0,0.18)" stroke-width="2"/>');
    if (pat === 1) for (var s2 = 0; s2 < W + H; s2 += 6) out.push('<line x1="' + s2 + '" y1="0" x2="' + (s2 - H) + '" y2="' + H + '" stroke="rgba(0,0,0,0.16)" stroke-width="1.6"/>');
    if (pat === 2) for (var gx = 6; gx < W; gx += 12) for (var gy = 6; gy < H; gy += 12) out.push('<circle cx="' + gx + '" cy="' + gy + '" r="1.3" fill="rgba(255,255,255,0.18)"/>');
    if (pat === 3) for (var g2 = 0; g2 < W; g2 += 10) out.push('<line x1="' + g2 + '" y1="0" x2="' + g2 + '" y2="' + H + '" stroke="rgba(0,0,0,0.14)"/><line x1="0" y1="' + g2 + '" x2="' + W + '" y2="' + g2 + '" stroke="rgba(0,0,0,0.14)"/>');
    // The motif, by card type.
    var cx = variant === 'alt' ? 62 + rnd() * 10 : 50, cy = variant === 'alt' ? 44 : 38, R = variant === 'alt' ? 30 : 18;
    var stroke = hsl(hue, 100, 82), fill = hsl(hue, 80, 60, 0.35);
    out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (R * 1.5) + '" fill="' + hsl(hue, 100, 70, 0.12) + '"/>');
    if (face.type === 'Unit') {
      var hex = [];
      for (var hI = 0; hI < 6; hI++) { var ang = Math.PI / 3 * hI + Math.PI / 6; hex.push((cx + Math.cos(ang) * R).toFixed(1) + ',' + (cy + Math.sin(ang) * R).toFixed(1)); }
      out.push('<polygon points="' + hex.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.4"/>');
      out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + (R * 0.38).toFixed(1) + '" fill="' + stroke + '"/>');
    } else if (face.type === 'Command') {
      var rays = 10, star = [];
      for (var rI = 0; rI < rays * 2; rI++) { var ra = Math.PI / rays * rI, rr = rI % 2 ? R * 0.42 : R * 1.05; star.push((cx + Math.cos(ra) * rr).toFixed(1) + ',' + (cy + Math.sin(ra) * rr).toFixed(1)); }
      out.push('<polygon points="' + star.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/>');
    } else if (face.type === 'Directive') {
      for (var q = 0; q < 3; q++) { var e = R * (1 - q * 0.3); out.push('<rect x="' + (cx - e).toFixed(1) + '" y="' + (cy - e).toFixed(1) + '" width="' + (2 * e).toFixed(1) + '" height="' + (2 * e).toFixed(1) + '" fill="' + (q === 2 ? stroke : 'none') + '" stroke="' + stroke + '" stroke-width="1.2" transform="rotate(' + (q * 15) + ' ' + cx + ' ' + cy + ')"/>'); }
    } else if (face.type === 'Tool') {
      var teeth = [];
      for (var tI = 0; tI < 24; tI++) { var ta = Math.PI / 12 * tI, tr = tI % 2 ? R * 0.8 : R; teeth.push((cx + Math.cos(ta) * tr).toFixed(1) + ',' + (cy + Math.sin(ta) * tr).toFixed(1)); }
      out.push('<polygon points="' + teeth.join(' ') + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (R * 0.35).toFixed(1) + '" fill="#000" stroke="' + stroke + '"/>');
    } else {
      // A reserved entry: a redacted block over a breach glyph.
      out.push('<text x="50" y="44" text-anchor="middle" font-family="ui-monospace,Menlo,monospace" font-weight="900" font-size="15" fill="#ff2b4a">0-DAY</text>');
      for (var b = 0; b < 4; b++) out.push('<rect x="' + (14 + rnd() * 20).toFixed(1) + '" y="' + (50 + b * 5) + '" width="' + (30 + rnd() * 40).toFixed(1) + '" height="3" fill="#000"/>');
    }
    out.push('</svg>');
    return out.join('');
  }

return { packFaceHtml: packFaceHtml, packFitText: packFitText, packTiltAngles: packTiltAngles, packFinishLayerName: packFinishLayerName, packFinishLabel: packFinishLabel, packFullBleed: packFullBleed, packPlateSvg: packPlateSvg };
})();
