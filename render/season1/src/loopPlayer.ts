// The Season 1 music tool, build part one (render session 118): the loop
// player. The spec (MUSIC.md, src/musicSpec.ts) was approved on 2026-12-01;
// the owner's point 9 says the build starts by making every sound playable.
// This file is that sound: what a Loop plays on each sixteenth (pure data,
// LOOP_PURE_SOURCE) and the WebAudio player that plays it (LOOP_RUNTIME_SOURCE).
//
// The same single-source rule as render/src/musicFx.ts and soundFx.ts: the
// page embeds both strings verbatim after SOUND_FX_PURE_SOURCE,
// SOUND_FX_RUNTIME_SOURCE and MUSIC_PURE_SOURCE (it reuses musFreq, MUS_ARP,
// sfxVoiceOf, SFX_BELL and SND's one context and limiter). Node evaluates
// the pure half for the tests; the runtime is tested against a recording
// fake AudioContext, and in Chromium by ci/music-listen-check.mjs, which
// renders every sound offline and measures it.
//
// The one claim the tests prove: a loop made from the arena music
// (musicSpec's arenaLoop at each level where a layer changes) plays exactly
// the voices musStep plays, voice for voice, on all 64 sixteenths, in every
// faction voice. So the arena presets ARE the arena music, not a copy that
// sounds about the same.
//
// What a loop has that the arena music doesn't (the spec's table):
//   - its own tempo (84-132): every length is in the loop's sixteenths, so at
//     104 BPM they equal musStep's;
//   - a groove: the odd sixteenths land late by 15% or 30% of a sixteenth;
//   - four chord loops (PROGRESSIONS), one chord a bar;
//   - bass off, the pad off, the arpeggio in any faction voice;
//   - two new drums, Clap and Perc (DRUM_VOICE's recipes);
//   - the bells on their own (the arena rings them only for a Mythic).
// The arena's brightness (the pad's and bass's filters open as intensity
// rises) has no knob in the spec, so a loop's brightness follows how busy it
// is, by the arena's own thresholds (loopLift): a loop with the peak's layers
// is as bright as the peak.
//
// Fenced off: nothing outside render/season1/ imports it.

import { SOUND_FX_PURE_SOURCE } from "../../src/soundFx.js";
import { MUSIC_PURE_SOURCE, type MusVoice } from "../../src/musicFx.js";
import { DRUM_ROWS, PROGRESSIONS, SWING, type DrumRow, type Loop } from "./musicSpec.js";

const PROG_CHORDS = Object.fromEntries(Object.entries(PROGRESSIONS).map(([id, p]) => [id, p.chords]));
const SWING_SHARE = Object.fromEntries(SWING.map((s) => [s.id, s.pct / 100]));

export const LOOP_PURE_SOURCE = String.raw`
  var LOOP_PROGS = ${JSON.stringify(PROG_CHORDS)};
  var LOOP_ROWS = ${JSON.stringify(DRUM_ROWS)};
  var LOOP_SWING = ${JSON.stringify(SWING_SHARE)};
  // One sixteenth of this loop, in seconds.
  function loopS16(l) { return 60 / l.bpm / 4; }
  function loopCount(row) { var n = 0; for (var i = 0; i < row.length; i++) if (row.charAt(i) === 'x') n++; return n; }
  // loopLift(l): the intensity the pad's and bass's filters open to, from the
  // layers the loop plays, by the arena's own thresholds (MUS_AT): never
  // below the arena's rest (1). A loop with the arena peak's layers gets the
  // peak's brightness; an arena preset gets exactly its level.
  function loopLift(l) {
    var d = l.drums, k = loopCount(d.kick), I = 1;
    function at(x) { if (x > I) I = x; }
    if (k >= 4) at(MUS_AT.kick4); else if (k >= 2) at(MUS_AT.kick3); else if (k >= 1) at(MUS_AT.kick1);
    if (l.arp === 16) at(MUS_AT.arp16); else if (l.arp === 8) at(MUS_AT.arp);
    if (l.bass === 'drive') at(MUS_AT.drive);
    if (loopCount(d.hat)) at(MUS_AT.hats);
    if (loopCount(d.shaker)) at(MUS_AT.offHats);
    if (loopCount(d.snare) || loopCount(d.clap)) at(MUS_AT.snare);
    return I > MUS_I_MAX ? MUS_I_MAX : I;
  }
  // loopDrum(row, s, ch, v, rand) -> the voices of one hit of a drum row.
  // s: the sixteenth in seconds; ch: the bar's chord; v: the faction voice
  // (sfxVoiceOf) for Perc. Kick, Snare, Hat and Shaker are musStep's own
  // (copied, not re-tuned); Clap and Perc are new, in the same style.
  function loopDrum(row, s, ch, v, rand) {
    var out = [];
    function T(x) { x.k = 'tone'; out.push(x); }
    function N(x) { x.k = 'noise'; out.push(x); }
    if (row === 'kick') T({ type: 'sine', f: 150, f1: 44, glide: 0.11, dur: 0.32, att: 0.002, g: 0.42 });
    else if (row === 'snare') { N({ type: 'bandpass', f: 1900, q: 0.8, dur: 0.17, g: 0.16 }); T({ type: 'triangle', f: 190, f1: 150, dur: 0.08, g: 0.06 }); }
    else if (row === 'hat') N({ type: 'highpass', f: 7500, dur: 0.05, g: 0.045, pan: 0.25 });
    else if (row === 'shaker') N({ type: 'highpass', f: 9000, dur: 0.03, g: 0.022, pan: -0.25 });
    else if (row === 'clap') {
      // Three short band-passed bursts 10 ms apart, then a tail: hands, not a drum.
      [0, 0.01, 0.02].forEach(function (a) { N({ type: 'bandpass', f: 1200, q: 1.4, dur: 0.016, g: 0.3, at: a }); });
      N({ type: 'bandpass', f: 1200, q: 1, dur: 0.12, g: 0.2, at: 0.03 });
    } else if (row === 'perc') {
      // A 60 ms blip on the chord's root, two octaves up, in the faction's voice.
      var n = ch[0] + 24, f = musFreq(n);
      if (v === 'cortex') T({ type: 'square', f: f, dur: 0.06, att: 0.002, g: 0.035, ff: 3200 });
      else if (v === 'aegis') T({ type: 'sawtooth', f: musFreq(n - 12), dur: 0.06, att: 0.002, g: 0.06, ff: 1500, ff1: 600 });
      else if (v === 'swarm') T({ type: 'triangle', f: f, dur: 0.06, att: 0.002, g: 0.08, det: -14 + 28 * rand() });
      else if (v === 'null') T({ type: 'square', f: f, f1: f * 0.5, glide: 0.06, dur: 0.06, att: 0.002, g: 0.032, ff: 2600 });
      else { T({ type: 'sine', f: f, dur: 0.06, att: 0.002, g: 0.07 }); T({ type: 'sine', f: f * SFX_BELL[1], dur: 0.04, att: 0.002, g: 0.012 }); }
    }
    return out;
  }
  // loopStep(l, step, rand) -> the voices that start on this sixteenth, in
  // musStep's shape and order (pad, bass, drums, arpeggio, bells), so an
  // arena preset's list equals musStep's exactly.
  function loopStep(l, step, rand) {
    var bar = (step >> 4) % 4, pos = step % 16, prog = LOOP_PROGS[l.prog] || LOOP_PROGS.arena, ch = prog[bar];
    var s = loopS16(l), I = loopLift(l), v = sfxVoiceOf(l.voice), out = [];
    function T(x) { x.k = 'tone'; out.push(x); }
    // The pad: the chord an octave down, two detuned saws a note, held for the bar.
    if (l.pad && pos === 0) ch.forEach(function (n, i) {
      [-9, 9].forEach(function (det) { T({ type: 'sawtooth', f: musFreq(n - 12), dur: s * 16 + 0.35, att: 0.6, rel: 0.45, pad: true, g: 0.03, det: det, ff: 520 + I * 450, pan: (i - 1) * 0.35 }); });
    });
    // The bass: pulse (two long notes a bar) or drive (eighths, the octave on the "and" of 2 and 4).
    var root = ch[0] - 24;
    if (l.bass === 'pulse') { if (pos === 0 || pos === 8) T({ type: 'sawtooth', f: musFreq(root), dur: s * 7.5, att: 0.02, g: 0.15, ff: 240 + I * 120, ff1: 160 }); }
    else if (l.bass === 'drive' && pos % 2 === 0) T({ type: 'sawtooth', f: musFreq(root + ((pos === 6 || pos === 14) ? 12 : 0)), dur: s * 1.8, att: 0.006, g: 0.13, ff: 300 + I * 200, ff1: 140 });
    // The drums, in musStep's order (kick, hat, shaker, snare), then the two new rows.
    ['kick', 'hat', 'shaker', 'snare', 'clap', 'perc'].forEach(function (r) {
      if (l.drums[r].charAt(pos) === 'x') { var d = loopDrum(r, s, ch, v, rand); for (var i = 0; i < d.length; i++) out.push(d[i]); }
    });
    // The arpeggio: eighths or sixteenths over the chord, in the loop's voice (musStep's own lines).
    if (l.arp && pos % (l.arp === 16 ? 1 : 2) === 0) {
      var a = MUS_ARP[pos % 8], n = (a === 3 ? ch[0] + 12 : ch[a]) + 12, pan = pos % 4 < 2 ? -0.3 : 0.3;
      if (v === 'cortex') T({ type: 'square', f: musFreq(n), dur: s * 0.9, g: 0.026, ff: 3200, pan: pan, send: true });
      else if (v === 'aegis') T({ type: 'sawtooth', f: musFreq(n - 12), dur: s * 1.3, g: 0.04, ff: 1500, ff1: 600, pan: pan, send: true });
      else if (v === 'swarm') { if (rand() > 0.22) T({ type: 'triangle', f: musFreq(n), dur: s * 1.1, g: 0.06, det: -14 + 28 * rand(), pan: pan, send: true }); }
      else if (v === 'null') {
        if (rand() > 0.15) {
          if (rand() < 0.3) n += rand() < 0.5 ? 12 : -12;
          var x = { type: 'square', f: musFreq(n), dur: s * 0.8, g: 0.024, ff: 2600, pan: pan, send: true };
          if (rand() < 0.15) x.f1 = musFreq(n) * 0.5;
          T(x);
        }
      } else {
        T({ type: 'sine', f: musFreq(n + 12), dur: s * 3, g: 0.045, pan: pan, send: true });
        T({ type: 'sine', f: musFreq(n + 12) * SFX_BELL[1], dur: s * 1.5, g: 0.006, pan: pan, send: true });
      }
    }
    // The bells: the Mythic motif every other bar.
    if (l.bells && pos === 0 && bar % 2 === 0) {
      var b = ch[2] + 24;
      T({ type: 'sine', f: musFreq(b), dur: 2.6, g: 0.03, send: true });
      T({ type: 'sine', f: musFreq(b) * SFX_BELL[1], dur: 1.4, g: 0.007, send: true });
      T({ type: 'triangle', f: musFreq(b - 12), at: s * 4, dur: 2, g: 0.015, send: true });
    }
    // The groove: the off sixteenths land late.
    var sw = LOOP_SWING[l.swing] || 0;
    if (sw && pos % 2 === 1) for (var j = 0; j < out.length; j++) out[j].at = (out[j].at || 0) + sw * s;
    return out;
  }
  // loopTail(l): how long the last voices ring after a loop's last step, so
  // a render or a stop waits for them (the pad's release and the echo).
  function loopTail(l) { return l.bells ? 2.8 : l.pad ? 0.9 : 0.7; }
`;

export const LOOP_RUNTIME_SOURCE = String.raw`
  var LOOPS = (function () {
    // One loop at a time. Nothing is made until play() (a press): SND.core()
    // makes the shared context and limiter on first use.
    var LP = { bus: null, send: null, dl: null, loop: null, steps: 0, next: 0, step: 0, timer: null, vol: MUS_DEFAULT_VOLUME, id: null, onStep: null, onEnd: null, endT: 0 };
    // The same level as the match music's bus at full volume (musicFx's LEVEL).
    var LEVEL = 0.84 * 0.6;
    var counts = { plays: 0, steps: 0, voices: 0, stops: 0 };
    // graph(C, dest, s): the music bus with its echo, as MUS builds it:
    // send -> bus, send -> high-pass -> dotted-eighth echo -> bus.
    function graph(C, dest, s) {
      var bus = C.createGain(), send = C.createGain();
      var hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
      var dl = C.createDelay(1); dl.delayTime.value = s * 3;
      var fb = C.createGain(); fb.gain.value = 0.3;
      var wet = C.createGain(); wet.gain.value = 0.35;
      send.connect(bus); send.connect(hp); hp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(bus);
      bus.connect(dest);
      return { bus: bus, send: send, dl: dl };
    }
    // voice(C, noise, G, o, t0): one voice of loopStep, as MUS plays one.
    function voice(C, noise, G, o, t0) {
      var t = t0 + (o.at || 0), d = o.dur, e = C.createGain(), n;
      if (o.k === 'noise') {
        var src = C.createBufferSource(); src.buffer = noise;
        var f = C.createBiquadFilter(); f.type = o.type; f.frequency.value = o.f; f.Q.value = o.q || 0.7;
        e.gain.setValueAtTime(o.g, t); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
        src.connect(f); f.connect(e); n = e;
        src.start(t, Math.random() * 0.5); src.stop(t + d + 0.05);
      } else {
        var osc = C.createOscillator(); osc.type = o.type || 'sine';
        osc.frequency.setValueAtTime(o.f, t);
        if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || d));
        if (o.det) osc.detune.value = o.det;
        var a = o.att || 0.004;
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(o.g, t + a);
        if (o.pad) { var r = o.rel || 0.3; e.gain.setValueAtTime(o.g, t + Math.max(a, d - r)); e.gain.linearRampToValueAtTime(0, t + d); }
        else e.gain.exponentialRampToValueAtTime(0.0001, t + d);
        var out = osc;
        if (o.ff) { var fl = C.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(o.ff, t); if (o.ff1) fl.frequency.exponentialRampToValueAtTime(o.ff1, t + d); fl.Q.value = o.q || 0.8; osc.connect(fl); out = fl; }
        out.connect(e); n = e;
        osc.start(t); osc.stop(t + d + 0.05);
      }
      if (o.pan && C.createStereoPanner) { var p = C.createStereoPanner(); p.pan.value = o.pan; n.connect(p); n = p; }
      n.connect(o.send ? G.send : G.bus);
      counts.voices++;
    }
    function tick() {
      if (!LP.loop) return 0;
      var A = SND.core(); if (!A) return 0;
      var C = A.ctx, now = C.currentTime, q = 0, s = loopS16(LP.loop);
      if (LP.next < now) LP.next = now + 0.05;
      while (LP.next < now + MUS_LOOKAHEAD_S && (LP.steps === 0 || LP.step < LP.steps)) {
        var vs = loopStep(LP.loop, LP.step, Math.random);
        for (var i = 0; i < vs.length; i++) voice(C, A.noise, LP, vs[i], LP.next);
        if (LP.onStep) LP.onStep(LP.step, LP.next - now);
        LP.next += s; LP.step++; counts.steps++; q++;
      }
      // A loop with a length ends once its last voices have rung out.
      if (LP.steps && LP.step >= LP.steps) {
        if (!LP.endT) LP.endT = LP.next + loopTail(LP.loop);
        if (now >= LP.endT) finish();
      }
      return q;
    }
    function finish() {
      var end = LP.onEnd, id = LP.id;
      if (LP.timer) { clearInterval(LP.timer); LP.timer = null; }
      LP.loop = null; LP.id = null; LP.onStep = null; LP.onEnd = null; LP.endT = 0;
      SND.hold('loops', false);
      if (end) end(id);
    }
    // play(loop, opts): start a loop from its first step. opts.steps: how
    // many sixteenths (0 = until stop()); opts.id names it for onEnd;
    // opts.onStep(step, inSec) hears each step as it is queued; opts.onEnd(id).
    // Only ever from a press (it makes the context).
    function play(loop, opts) {
      opts = opts || {};
      if (LP.loop) stop(true);
      var A = SND.core(); if (!A) return false;
      var C = A.ctx, s = loopS16(loop);
      if (!LP.bus) { var G = graph(C, A.comp, s); LP.bus = G.bus; LP.send = G.send; LP.dl = G.dl; }
      LP.dl.delayTime.setValueAtTime(s * 3, C.currentTime);
      LP.loop = loop; LP.steps = opts.steps || 0; LP.id = opts.id || null; LP.onStep = opts.onStep || null; LP.onEnd = opts.onEnd || null; LP.endT = 0;
      LP.step = 0; LP.next = C.currentTime + 0.06;
      var g = LP.bus.gain; g.cancelScheduledValues(C.currentTime); g.setValueAtTime(LEVEL * LP.vol, C.currentTime);
      SND.hold('loops', true);
      counts.plays++;
      tick();
      if (!LP.timer) LP.timer = setInterval(tick, MUS_TICK_MS);
      return true;
    }
    // stop(quiet): fade out in about 60 ms; onEnd is still told (unless quiet,
    // when another play() takes over).
    function stop(quiet) {
      if (!LP.loop) return false;
      var C = SND.core().ctx, g = LP.bus.gain, t = C.currentTime;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(0, t, 0.02);
      counts.stops++;
      if (quiet) { LP.onEnd = null; }
      finish();
      return true;
    }
    function setVolume(v) {
      LP.vol = musClampVolume(v);
      if (LP.bus && LP.loop) { var C = SND.core().ctx; LP.bus.gain.setTargetAtTime(LEVEL * LP.vol, C.currentTime, 0.05); }
      return LP.vol;
    }
    // render(loop, steps, OfflineCtx, rate): the same graph and voices into an
    // offline context, for the browser check's measures. Resolves to the
    // rendered AudioBuffer. The limiter is SND's settings, made here.
    function render(loop, steps, OC, rate) {
      rate = rate || 44100;
      var s = loopS16(loop), len = Math.ceil((steps * s + loopTail(loop) + 0.1) * rate);
      var C = new OC(2, len, rate);
      var comp = C.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 10; comp.attack.value = 0.002; comp.release.value = 0.18;
      comp.connect(C.destination);
      var G = graph(C, comp, s); G.bus.gain.value = LEVEL * LP.vol;
      var nb = C.createBuffer(1, rate, rate), d = nb.getChannelData(0);
      for (var i = 0; i < rate; i++) d[i] = Math.random() * 2 - 1;
      for (var st = 0; st < steps; st++) {
        var vs = loopStep(loop, st, Math.random);
        for (var j = 0; j < vs.length; j++) voice(C, nb, G, vs[j], 0.05 + st * s);
      }
      return C.startRendering();
    }
    var api = { play: play, stop: stop, tick: tick, setVolume: setVolume, render: render,
      playing: function () { return LP.id; },
      stats: function () { return { playing: LP.id, step: LP.step, steps: LP.steps, plays: counts.plays, stepsQueued: counts.steps, voices: counts.voices, stops: counts.stops, volume: LP.vol, busGain: LP.bus ? LP.bus.gain.value : null }; } };
    window.__loops = api;
    return api;
  })();
`;

/** The voice list type the pure source returns (musStep's). */
export type LoopVoice = MusVoice;

const pure = new Function(
  `${SOUND_FX_PURE_SOURCE}; ${MUSIC_PURE_SOURCE}; ${LOOP_PURE_SOURCE}; return { loopStep: loopStep, loopLift: loopLift, loopDrum: loopDrum, loopS16: loopS16, loopTail: loopTail };`,
)() as {
  loopStep: (l: Loop, step: number, rand: () => number) => LoopVoice[];
  loopLift: (l: Loop) => number;
  loopDrum: (row: DrumRow, s: number, chord: number[], voice: string, rand: () => number) => LoopVoice[];
  loopS16: (l: Loop) => number;
  loopTail: (l: Loop) => number;
};

export const { loopStep, loopLift, loopDrum, loopS16, loopTail } = pure;
