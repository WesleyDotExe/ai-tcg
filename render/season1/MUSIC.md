# Season 1 music tool: the spec (design only, for the owner's approval)

Render session 110. The owner's 2026-11-22 plan, phase 1 step 6 ("the music tool spec: drum machine, loop creator, 5
save slots, S / M / L tiles"), scheduled by the owner's 2026-12-01 point 7 for approval **before 10 Dec**. Per decision
24 nothing is built until the owner approves; renders 118–119 build it only if approved.

- Drawn: `output/music-sheet.html` (Light / Dark at the top). Stills in
  `progress/render/evidence/season1-music-spec-s110/`.
- The checkable part of the spec: `src/musicSpec.ts` (what a loop is, its limits, the presets, the slots, what plays
  where), tested by `test/musicSpec.test.ts` (20 tests).
- The sheet's browser check: `ci/music-sheet-check.mjs` (66 PASS: fit, target sizes, non-text contrast from the
  pixels in both themes, keys, the phone, and that the sheet makes no sound).

**Built (approved 2026-12-01):** render 118 the loop player (`src/loopPlayer.ts`) and the listening page
(`output/music-listen.html`); render 119 the loop maker on the LM-01 layout and the top-bar Music panel, both in the
Season 1 Home (`output/home.html`; `?maker` opens the loop maker on load): `src/loopMaker.ts` (the slots and what plays
as one plain-JS source the page and the tests share; the instrument; the runtime), `checkLoop` run in the page from
the same source as the spec's (`LOOP_CHECK_SOURCE`), the slots behind the `{ read, write }` store seam (this browser
until Season 1's server); checked by `ci/loop-maker-check.mjs` (`progress/render/evidence/season1-loop-maker-s119/`).
Render 120 built the optional Home tile (S / M / L) in the same Home: `src/musicTile.ts` (its insides one plain-JS
source, `MUSIC_TILE_SOURCE`, drawn by the music runtime from its own state), added and removed with Edit board, checked
by `ci/music-tile-check.mjs` (`progress/render/evidence/season1-music-tile-s120/`). Its L tries steps, tempo and groove
on what plays (`S.cur`, the page's own copy of the site loop) without saving; "Keep it in the loop maker" carries the
tries into the maker, unsaved. The same session frosted the LM-01 case more (owner 2026-12-02, render 119 call 5): the
case 34% glass over its tint (was 70%) in light, 30% (was 64%) in dark, the blur 64 px (was 34).

## What it is, in one line

Your own background music for the site: pick what plays, or make a loop on a small drum machine over the game's own
chords, in the game's own code-made sounds, and keep up to five.

## Rules it keeps (from the owner's earlier decisions)

1. **Fun and simple, not a full sequencer** (2026-10-10: "toggle drum and loop layers, change the groove, or nudge the
   tempo"). One bar of drums, six rows, repeated; four music layers with a few settings each; tempo and groove. No
   piano roll, no song arrangement, no recording, no uploads, no export.
2. **Code-made sound only** (2026-10-03, decision 6): no audio files. Every voice is built from the same parts as the
   match music (`render/src/musicFx.ts`): oscillators and filtered noise through the shared limiter.
3. **The game's own music is the starting point.** The arena music's three levels (calm, building, peak) are presets
   of this model. The tests prove it: on every sixteenth, at every intensity where a layer changes, the preset's drum
   rows equal the drums `musStep` plays, and its pad, bass and arpeggio equal `musLayers`. So the build's player can
   replace nothing the arena does, and a loop is an edit of the game's music.
4. **Nothing plays or moves by itself.** Music waits for a first click (browsers need one; as today). The level beside
   a playing source is a still picture. The loop maker's playhead moves only after you press Play, and stops on Pause.
5. **One music setting.** The existing on/off and volume (Season 0's account settings, `music` on/off + volume) stay
   the one switch; this adds only what plays.
6. **No flashing** (decision 22): nothing on it flashes; the playhead is an outline that steps once a sixteenth.

## What a loop is (`Loop` in `src/musicSpec.ts`)

| Part | Choices | Default |
|---|---|---|
| Tempo | 84–132 BPM in steps of 4 (− / +) | 104 (the arena's) |
| Groove | Straight, Light swing (15%), Heavy swing (30%) | Straight |
| Drums | six rows × 16 steps, on or off, one bar repeated | from the preset |
| Chords | Arena (Am–F–C–G, the engine's own), Low orbit (Am–Dm–F–Em), Uplink (F–G–Am–Am), Static (Am–Am–F–G); A minor, one chord a bar | Arena |
| Pad | on / off | on |
| Bass | off, pulse (two long notes a bar), drive (eighths) | pulse |
| Arpeggio | off, 8ths, 16ths | from the preset |
| Voice | Cortex, Aegis, Swarm, Null, Neutral: the arpeggio and Perc in that faction's sound (the arena's voices) | Neutral |
| Bells | on / off (the Mythic bell motif every other bar) | off |

The drum rows: **Kick, Snare, Hat, Shaker** are the arena's own voices (copied, not re-tuned); **Clap** (three noise
bursts and a tail) and **Perc** (a short blip in the loop's faction voice on the chord's root) are new, in the same
style. Their recipes are in `DRUM_VOICE`.

A loop saves as about 300 bytes of JSON (512 at most; the fullest possible loop fits). One check (`checkLoop`) is run
before a loop is saved or played, on the page and later on the server, with plain reasons ("Tempo must be 84 to 132
in steps of 4."). It refuses anything it doesn't know, including any URL or sample, so a slot can never load outside
sound.

**Presets** (every new loop starts from one): Lobby (the site's own music; this answers the owner's 2026-10-10 "menu
music" with the same engine), Arena calm, Arena building, Arena peak, Half-time, Broken beat, and Blank.

## The five save slots

- Five per account, kept on the account (the server holds them; see "Server" below). A slot holds a name (1–24
  characters, one line) and a loop.
- In the loop maker each slot shows its number, name, a small picture of its drums, tempo and chords. A full slot
  has Load (or Save, for the one open), and ⋯ for Rename, Clear and "Play on the site". An empty slot has Save here.
- Saving over a full slot asks once ("Replace Victory lap?"). Clear takes effect at once with Undo for 5 seconds,
  not a dialog.
- A slot that is empty, or Shuffle with no loops saved, falls back to Lobby: never silence, never an error
  (`playable`).

## What plays where

| Where | What plays | Who chooses |
|---|---|---|
| Home, Agent, Results, Cards & Store | The site music: Lobby by default; or the arena theme, one of the five loops, or the loops shuffled | The owner, in the Music panel |
| Watch and Full screen | The match music, as today: it follows the match | Nobody: everyone watching hears the same score |
| Watch live on Home | Silent (owner 2026-11-12) | — |
| Pack opening | The site music, dipped under the opening's sounds | — |
| The loop maker | The loop being edited, from Play; the site music pauses and returns after | The owner |

## The sizes

Music has been a **top-bar button** on every page since layout C (owner 2026-11-29, point 4), so the S / M / L of the
original ask become: the button, its panel, an optional Home tile at S / M / L, and the loop maker.

| Size | Shows |
|---|---|
| Top-bar button | The note; a slash when off; an accent ring when ready; a still level when playing. Its accessible name says what is playing. |
| Panel (from the button) | What is playing and where from; Play / Pause; the volume; "Plays on the site": Lobby, Arena theme, Shuffle my loops and the five slots, as one choice; Open the loop maker; "Matches on Watch always play the match music." A new owner sees a line on how to make a loop. |
| Tile S (optional) | What is playing; Play / Pause. |
| Tile M | S, plus the choices (Lobby and the five slots). |
| Tile L | M, plus the drum grid of what is playing (six rows, 20 px steps 24 px apart), the tempo nudge, the groove, Open the loop maker. Steps tapped here are tried, not saved. |
| Loop maker | A large panel over the page (no new menu item): the transport (Play, the one filled button; tempo; groove; Presets), the drums, the music layers, the five slots, "Play this loop on the site". On a phone the grid shows half a bar at a time (Steps 1–8 / 9–16) so every step is 34 px; the slots become one row each. |

The tile's buttons are secondary: the Home's one filled button still follows the loop (start, claim, open, tune).

**Access:** every step is a toggle button (`aria-pressed`, named "Kick, step 5"); the grid is one tab stop's worth of
arrow keys (left / right / up / down), Space or Enter toggles; the choices are radio groups; the switches are
switches. Targets are 24 px apart or more everywhere (WCAG 2.5.8), the phone's 34 px. An off step's outline is 3:1 or
more on its glass and an on step 3:1 or more against an off one (WCAG 1.4.11), measured from the pixels in both
themes.

## The loop maker's look: a glass instrument (owner, 2026-12-02)

The owner's direction for the build (renders 118–119): the loop maker looks like **one hardware instrument**,
inspired by hardware synths and drum machines and by Teenage Engineering's designs, in **our Liquid Glass style**.
**Inspired by, never copied:** the shared language (a screen, a few chunky controls, a grille, a model name, one
accent) is ours to use; no real product's layout, shapes, proportions, logo or name is recreated. This changes the
look of the controls the spec already has; it adds no control, and the spec above is unchanged.

**The object**
- **The case is frosted glass:** the tiles' blur, edge and shadow, a little thicker so it reads as one object on the
  page, with rounded corners and a slightly deeper inner highlight. Light and dark themes both.
- **A backlit screen in the top of the case** holds the readouts (the slot and the loop's name, tempo, groove, the
  chords), a 16-step position bar with the playhead lit, and a line naming the layers that are on. It is a pale tinted
  panel, one colour, lit from behind (a soft inner glow, no animation), so the glass has something to glow through.
  Dark theme: the same screen, dimmer, never pure black. **The step grid is not on the screen:** the drum keys sit on
  the case under it (owner, 2026-12-02, after the mockup).
- **A model name, printed small in a corner** like a badge on a device: working name **"LM-01 Loop Machine"** (the
  owner can rename it). Readable size (below).
- **A speaker-grille strip** (evenly spaced lines) along one edge, as the case's one decoration. Static.

**The controls**
- **The six drum rows are chunky square keys on the case**, under the screen, each row named on its left, not thin
  checkboxes: an off key is a raised glass square with a clear outline (the beat keys 1, 5, 9, 13 a little brighter);
  an on key is lit with the accent and sits pressed in. The playhead's column is outlined on the keys and lit on the
  screen's position bar; the keys themselves don't move.
- **The layout** (the owner-approved mockup, "LM-01 Loop Machine" on the design canvas): the model name and the two
  knobs in a narrow column on the left; the screen across the top; the layer switches on the right of the screen;
  the key rows under the screen; Play, the five slots, "Play this loop on the site" and Presets in a column on the
  right of the keys; the grille strip along the bottom edge. On a phone the same pieces stack in that order, with the
  keys in the half-bar view.
- **Tempo and groove look like knobs but work like sliders:** a round knob face with a pointer; dragging up or right
  raises it, the arrow keys step it, Page Up / Down jump it, and the value shows on the screen beside it. Each is a
  real `role="slider"` with its name and value spoken. On a phone a tap opens a plain slider under it.
- **The music layers' on / off are small switches** styled as hardware toggles (a lit dot when on), still real switches.
- **Play is the one lit button** (the spec's one filled button), in the accent.

**Colour**
- **One accent for the instrument: a warm orange,** used only for Play, an on key, the playhead and a knob's pointer.
  Everything else on the case is neutral glass and the screen's one tint. Text on the orange is the dark ink, so it
  stays 4.5:1 or more; measured from the pixels in both themes.
- The orange belongs to the instrument only. The site's own accent (blue) stays for everything outside the loop maker;
  the top-bar music panel and the Home tile keep the normal glass look (at most a small screen detail echoing the
  instrument).

**Rules it keeps**
- **No tiny labels:** hardware's 7–8 px print becomes our 11 px minimum, short sentence-case labels, 4.5:1 text contrast
  (3:1 for 24 px and up), 3:1 for every key's and knob's outline (WCAG 1.4.11). Nothing is told by colour alone: an on
  key is lit and filled, not only orange.
- **The spec's access rules hold as written** (toggle buttons named "Kick, step 5", arrow keys across the grid, 24 px
  spacing, the phone's 34 px keys, the half-bar view on a phone).
- **Still unless asked:** nothing pulses or glows over time; only the playhead moves, and only after Play.
- The design review (`progress/render/design-review.md`) runs on it; the build attaches the instrument's stills (both
  themes, desktop and phone) for the owner.

## Server (for the build; not built, the game lane is off)

The Season 1 server (not decided yet: the owner decides its server, domain and sign-in) would need:
- `GET /api/music`: `{ source, slots: [5 × (null | { n, name, loop, savedAt })] }`;
- `PUT /api/music/slots/:n` with `{ name, loop }` (refused with the reason unless `checkName` and `checkLoop` pass),
  `DELETE /api/music/slots/:n`;
- `PATCH /api/account/settings` gains `music.source` (`lobby` | `arena` | `shuffle` | `slot:N`).
Until there is a server, the build can keep the slots in the browser behind the same `{ read, write }` store seam the
music setting already uses, and say so.

## Calls for the owner (with a recommendation each)

1. **The Home tile is optional** (added with Edit board), not on the default board. Recommended: yes (Music stays a
   top-bar button, as layout C decided; the tile is for owners who want it).
2. **The loop maker is a large panel over the page**, no new menu item. Recommended: yes (the menu stays Home · Agent ·
   Results · Cards & Store · Watch).
3. **Loops play on the site's pages only; Watch keeps the match music.** Recommended: yes (the match music follows
   the match and is the same for everyone watching).
4. **Six drum rows and one bar** (not two bars, not per-bar patterns). Recommended: yes (simple, and it fits a phone at
   half a bar).
5. **Four chord loops, all in A minor**, no key change. Recommended: yes for Season 1; keys could come later.
6. **Slots stay with the account across seasons** (they are not cards or currency). Recommended: yes.
7. **Not decided, not drawn:** sharing a loop with other owners, or an agent's "walk-on" loop in its matches. These
   go to `progress/season-1-ideas.md` unless the owner wants them.

## The design sheet (render 110)

The sheet (`output/music-sheet.html`) stays the record of the approved design: it makes no sound and stores
nothing. The built tool is above ("Built"); the server routes are still not built (the game lane is off).
