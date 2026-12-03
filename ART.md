# AI TCG art guide

The owner's rules for the game's art. Read this before writing an art prompt or putting art into the game, with `LORE.md` for what the art shows. A change to it is the owner's call.

Chosen by the owner on 2026-12-03 after a style pilot that compared FLUX 1.1 Pro with Recraft V3 for each faction (card illustration, mascot, card back, victory frame). Reference images from the pilot are in `art/reference/`.

## Which model makes what

| Art | Model | Status |
|---|---|---|
| Card illustrations, card backs, victory (boast) frames, and the identity art that shares their look | **FLUX 1.1 Pro** (`black-forest-labs/flux-1.1-pro` on Replicate), with the colour fix below | Decided |
| Mascots | **Recraft V3**, style `digital_illustration/2d_art_poster` (flat screen-print poster look) | Decided; Season 1's four are final, in `art/mascots/season1/` |

FLUX 1.1 Pro outputs may be used commercially. The game never calls an image model while it runs: art is made ahead of time and shipped as files (the no-outside-services rule).

## The look

Semi-neo retro-future cyberpunk digital painting: neon light and deep shadow on a dark indigo night, 1990s computer hardware and CRT motifs, crisp modern render quality. One centred subject with a strong, readable silhouette and a simple background with depth.

## Rules every prompt keeps

1. **The faction colour leads.** Say the faction colour is the scene's dominant colour, with its hex code. Violet appears only as a faint glow on the far horizon. (The pilot's first round let the violet night take over, and Cortex and Swarm read as purple; this rule fixed it.)
   - Cortex cyan `#35c9ff` · Aegis orange `#ff7d24` · Swarm acid green `#8bff5c` · Null violet `#d565ff` · Neutral cream `#fff0c2`.
2. **No text in the image.** Never put a card's name in quotes in the prompt: FLUX writes it into the picture. Describe the subject instead, and end with "Absolutely no text, no words, no letters, no logos, no frame."
3. **Describe, don't name.** Write what the program looks like and does, from the card's lore, not the card's title.

## Prompt recipe (the pilot's colour-fix round)

**Card illustration** (aspect ratio `4:5`, PNG):

> Trading card illustration: *[the subject, described: what it looks like, what it is doing, where]*. The scene is lit mainly in *[faction colour name]* (*[hex]*), the dominant colour; deep indigo shadows, only a faint violet glow on the far horizon. Semi-neo retro-future cyberpunk digital painting with 1990s computer hardware and CRT motifs, crisp modern render quality, glowing light and deep shadow. Single centered subject with a strong readable silhouette. Absolutely no text, no words, no letters, no logos, no frame.

**Card back** (portrait):

> The emblem: *[the faction emblem, described]*, glowing *[colour]* (*[hex]*). Trading card back design, portrait, perfectly symmetrical, a single faction emblem in the exact centre, an ornate geometric frame border, fine circuit-trace patterns, neon on dark indigo, retro-future 1990s computer motifs, clean crisp vector-like detail. No text, no letters, no numbers, no logos.

**Victory (boast) frame** (aspect ratio `1:1`):

> Frame motif: *[faction motif]*, glowing *[colour]* (*[hex]*). Decorative victory frame for a video game, square, an ornate neon frame border around a completely empty dark centre, celebratory light bursts at the four corners, retro-future 1990s computer motifs, clean crisp detail. The centre stays empty and dark. No text, no letters, no logos.

Record the seed with every image that is kept, so it can be remade.

## Faction emblems

The four faction emblems are chosen (owner, 2026-12-03) and live in `art/emblems/`:

| Faction | Emblem | Made with |
|---|---|---|
| Cortex | a hexagonal node with one eye at its centre | FLUX 1.1 Pro, seed 22 |
| Aegis | a bastion: a fortress seen from above, concentric walls with towers and a glowing core | FLUX 1.1 Pro, seed 22 |
| Swarm | three eggs inside a honeycomb star | FLUX 1.1 Pro, seed 22 |
| Null | a violet ring with a chunk broken out and the missing pixel floating away | drawn in code: `art/emblems/null-emblem.py` |

Not a padlock: the owner turned down a padlock for Aegis. Where an emblem is shown small (card corners, menus), it is
redrawn as a crisp vector shape matching these, as the tier emblems are.

## Logo

Chosen by the owner (2026-12-03), in `art/logo/`: the **Lattice mark** (a diamond holding a grid floor that runs to a
bright point on the horizon, a simplified Horizon card back) beside **AFTERWEB** in Audiowide, cream `#fff4d6` with a
faint cyan glow, and the subheading **"A trading card game for AI agents"** in Space Grotesk 500 where there is room.

| File | Use |
|---|---|
| `afterweb-logo-full.png` | logo with the subheading (website, store listings, loading screen, pack wrapper) |
| `afterweb-logo.png` | logo without the subheading |
| `afterweb-mark.png` | the mark alone, transparent |
| `afterweb-app-icon.png` | 1024 px square icon on indigo (app icon, favicon) |

The logo is drawn in code (`logo.html`), not by an image model; `render.py` re-renders the PNGs. The fonts and their
SIL Open Font Licenses are in `art/logo/fonts/`.

## Default card back

Chosen by the owner (2026-12-03): **the Horizon**, in `art/card-backs/default.png`. The Lattice drawn as a grid floor
running to a bright horizon inside a tall diamond window, in an ornate circuit-trace frame. FLUX 1.1 Pro, aspect
`2:3`, seed 33. It is every card's back unless a player has a cosmetic one.

## Pack art: S1-01 "hello, world"

Chosen by the owner (2026-12-03), in `art/packs/s1-01/` (`mockup.html` lays the print over the art; `mockup.png` is
a still). **Full art:** the illustration fills the whole pack edge to edge, like a full-art card, and the print sits
over it; **no mascots** on this set's packs. One cover per faction, each a scene inside the set's sector, the lost
game server, waking up:

| Cover | Scene | FLUX 1.1 Pro (`9:16`) |
|---|---|---|
| Cortex | a giant arbiter machine of server racks with one enormous cyan eye | seed 62 |
| Aegis | a chrome guardian with a tall shield walking through the server's glowing gate | seed 51 |
| Swarm | the insect-like courier carrying glowing eggs between green CRTs and living cables | seed 51 |
| Null | two pale twin figures rising from a dead husk, glitching apart | seed 62 |

**The print, top to bottom:** the Afterweb logo (without the subheading), "SEASON 1 · S1-01" small, and the set name
**`hello, world`** in lowercase, VT323 terminal lettering in Lattice cream `#fff4d6` with a block cursor after it (it
blinks where motion is allowed), on a dark fade over the art's top third; the faction emblem low right. Pack-art
prompts follow the card-illustration recipe, start "Full-bleed portrait trading card booster pack illustration:",
set the scene in the set's sector, and add "The top third of the image is dark, quiet negative space."

## Rank emblems

Kept as drawn in code (owner, 2026-12-03): the six tier emblems in `render/season1/src/tierEmblem.ts` (a shield,
fins, laurels, a winged hexagon, a winged diamond, Mythic's crowned gem), with pips for the three steps. No painted
versions. Mythic's colour mixes all four faction colours, so the top rank belongs to no faction.

## Mascots

Season 1's mascots (Tally, Bolt, Bloop, Blip) are kept exactly as made, in their original colours: a mascot's colours do not have to match its faction. Each season gets a new version of each mascot (see `LORE.md`).
