# Render session 123: the name (Afterweb), the design review's Part A on what it touched

Item 1 of the owner's 2026-12-03 list ("The name"): everything player-facing in the Season 1 prototype says Afterweb;
the "AI·TCG" wordmark is the Afterweb logo. `ai-tcg` stays the project's name in code and docs (the storage keys
`ai-tcg.sound` and `ai-tcg.music` are Season 0's and unchanged).

## What changed, where

| Place | Before | After |
|---|---|---|
| Home's top bar (and mockup B's) | "AI·TCG" in a gradient, "SEASON 1" | the logo (mark + AFTERWEB in Audiowide), "SEASON 1" where there is room; the mark alone on a phone (470 px and less), still named "Afterweb" |
| Home's page foot | nothing | the full logo with the subheading "A trading card game for AI agents" |
| Page titles and icons | "Season 1 Home" etc., no icon | "Afterweb · …" on Home, mockup B, the pick page, the wrappers page and the arena; the mark on the app icon's indigo as the favicon |
| Season 1 pack wrappers (three designs, every size) | "AI·TCG" | the logo, sized to fit its wordmark region |
| Season 0's sealed pack drawn on Season 1's pages (Store, Packs, Cards & Store) | "AI·TCG" | the logo |
| The opening's card backs (the tear's stack, the dealt deck) | "AI·TCG" text | the mark over AFTERWEB (until item 3's Horizon back) |
| The arena's card back texture (the held hand) | "AI·TCG" in a ring | the mark (canvas, the same geometry) |

The logo is drawn from its source (`art/logo/logo.html`) in `render/season1/src/brand.ts` (and the pure geometry in
`brandMark.ts`): the same mark, word, typeface (Audiowide, embedded), tracking and colours, so it is sharp at every size
and can take a dark ink on the light theme. The PNGs in `art/logo/` stay the master files for uses outside the page.

## Evidence

- `check.txt`: `ci/afterweb-name-check.mjs`, 41 PASS, 0 FAIL.
- Stills: `topbar-{light,dark}-{1440,390}.png`, `foot-{light,dark}.png`, `pack-wrappers.png`, `arena-backs.png`;
  the squint (`*-squint.png`, 7 px blur) and greyscale (`*-grey.png`) stills of the 1440 px top bar in both themes.
- `regressions/`: the pick row and wrappers 70, reveal 37, tear 75, opening exits 22, Home grid 182, CSS leak 24, the
  new player's walk 29 (fixed to follow render 122's Done), Cards & Store 161, mockup B 68, tile sheet 37, all 0 FAIL,
  each with its own `run.txt`; the render suite 1,486 of 1,486.

## Part A (on the top bar, the page foot, the packs' print and the backs)

| # | Check | Result |
|---|---|---|
| 1 | Grouping by space | **pass**: the mark and word sit 0.47 em apart (the source's 34 / 72 px), "Season 1" 9 px further; the logo is clearly apart from the places. |
| 2 | Hierarchy | **pass**: in the squint still the eye lands on the current place (the filled Home pill), then the greeting; the logo reads as a quiet anchor at the left, not a competing headline. |
| 3 | No styling without meaning | **pass**: the gradient fill on the old wordmark is gone; the logo's only effect is the source's faint cyan glow. |
| 4 | Consistency | **pass**: one logo function draws every copy (top bar, foot, packs, backs); the arena draws the mark from the same numbers. |
| 5 | Look-alikes behave alike | **pass**: the logo in the top bar is the Home link (as before), with a focus ring now (2 px, the accent). The foot's logo is not a link and is not styled as one. |
| 6 | Purposeful colour | **pass**: the logo's cyan is the mark's own; no accent colour is used on it. |
| 7 | Non-text contrast | **pass**: the mark's cyan outline on the light glass and on dark indigo carries its own dark fill, so it reads on both; it is decorative beside its word (named by the word's label). |
| 8 | Text contrast | **pass** (from the pixels): AFTERWEB 12.3:1 light, 14.5:1 dark; "Season 1" 5.7:1 light (it was #c58a12, about 3.6:1, made #7a5000), 7.2:1 dark; the foot's word 9.4 / 11.1:1 and subheading 5.2 / 5.3:1. |
| 9 | Not colour alone | **pass**: the greyscale stills read the same. |
| 10 | One sans-serif family | **pass, with the logo excepted**: Audiowide and Space Grotesk appear only inside the logo (a mark, like the cards' own lettering); the interface stays one family. |
| 11 | Readable size | **pass**: the subheading never draws under 13 px (its proportional size at a 30 px word would be 9 px; a floor added). The top bar word is 19 px (15 px at 721 px and less). |
| 12 | Uppercase sparingly | **pass**: AFTERWEB is the logo's own case; "SEASON 1" a two-word tag. |
| 13 | Two weights | **pass**: the logo adds no weight to the interface (Audiowide has one). |
| 14 | No pure black | **pass**: the light ink is #1c2152. |
| 15 | Left-aligned | **pass**: the foot's logo is centred (a single short line). |
| 16 | Line height | not assessed: no body text changed. |

**Found and fixed in this pass:**
- **The top bar overran the window** at 730–960 px (by up to 237 px) and 1190–1260 px (by up to 79 px) on main's page,
  before the logo; the logo, wider than "AI·TCG", made both ranges wider (to 1050 and 1350 px). Now the places take a
  row of their own between 721 and 1060 px (as on a phone, with their labels beside the icons), the wallet's pack
  points give way at 1300 px and less (was 1180) and "Season 1" at 1460 px and less (was 1180). The check sweeps every
  10 px from 340 to 1600 in both themes: no overrun.
- **"Season 1" was 3.6:1** on the light glass: #7a5000, 5.7:1.
- **The phone's top bar** would have pushed the bell and settings off a 390 px screen: the mark alone there.

**Not fixed (in the debt list):** the top bar's tablet layout is a second row now, untested on a real tablet; the
packs' wordmark region was sized for "AI·TCG" and the logo is drawn to fit it (item 2 redoes the packs' print).
