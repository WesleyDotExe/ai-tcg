# Render session 109: the Ladder's tier emblem, three steps a tier, the ladder as levels; the design review's Part A

The owner's two 2026-11-30 Ladder entries ("a tier emblem on the Ladder; three steps per tier; Mythic is the top" and
"the tier ladder graphic should feel like a ladder, not a chart"), the first item of the owner's 2026-12-01 session
order. Part A (`progress/render/design-review.md`) was run on the Home before (`before/`, main's page at a3d4e76) and
after (`after/`), the same eleven screens each time, with the owner's two asks for this tile: the contrast of the
dimmed tiers, and nothing by colour alone.

## What was built (`render/season1/`)

- **`src/tierEmblem.ts` (new).** The six emblems, drawn in code in the Home's neon-glass look: a dark core lit by the
  tier's colour, a gradient body, a glow, and a silhouette that grows with the tier, so each tier has its own shape:
  Bronze a plain shield with a chevron; Silver the shield with fins and two chevrons; Gold the shield in laurels with a
  star; Platinum a hexagonal crest with wings and a circuit node; Diamond a faceted gem with spikes and double wings;
  Mythic a crowned gem with a core on a star of rays. The steps: `tierBands`, `stepTicks`, `tierStepOf`, `stepWords`.
  Each tier below Mythic is split into thirds, numbered upwards (Silver 2, Silver 3, Gold 1); Bronze has no floor, so
  it is measured over Silver's span, as `climbOf` already measures its bar (1200 / 1250 / 1300 / 1350; anything under
  1250 is Bronze 1). Mythic is one rank with no steps.
- **Ladder L** (`src/tileSheet.ts` `ladderBody`): the tier's text label is gone. In its place is the emblem
  (`emblemBadge`), at half the grid's unit (96-116 px). Its ring is the progress through the current step, in the
  tier's colour pulled toward the ink. One to three lit pips on a dark capsule show the step. The points to the next
  step sit under it as small text ("26 to Diamond 1"), which absorbs the "Next" line. The tier's name is in the
  emblem's accessible name ("Platinum, step 3 of 3; 26 to Diamond 1, 49% of the way"), its title, and a
  screen-reader-only line. A player still placing sees the shield dashed and dimmed, with "3/5 placed" inside it.
  Mythic shows one emblem with no pips and "Top tier".
- **The ladder as levels, M and L** (`ladderSvg`):
  - Tiers below the agent's are solid and lit. The agent's own tier is brightest, with a glow. Tiers above are dimmed
    glass with an outline. In placement every tier is still to climb.
  - Thin gaps between the tiers read as rungs. Two ticks in each tier below Mythic mark the steps, matching the pips.
  - A small emblem sits at each level in place of the text labels. The names are in the ladder's accessible name, in
    order from the bottom.
  - The agent is its small portrait in a ring, the same avatar as on My agent, labelled "You · 1,774". Other agents
    stay small dots with their names. A long name is shortened with an ellipsis so its rating stays inside the ladder
    (before this, "Quantum Lattice Overseer · 1,902" was cut at the SVG's edge).
  - This week's move: a dashed ghost where the agent was a week ago and an arrow to where it is now, green up and red
    down. The arrowhead has a halo so it reads on any tier's colour. The direction also shows in the arrow's shape, in
    L's "This week" number, and in the ladder's accessible name ("this week down 68 from 1,842"). A move too short to
    clear the portrait draws the arrowhead alone, on the portrait's edge.
- S is unchanged (the owner's plain numbers). M keeps its tier label and the points to the next tier.

## Measured (review-data.txt, before -> after)

| Screen | <12 px text | <14 px | weights | controls < 3:1 | text min | primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 19% -> 16% | 80% -> 80% | 2 | 0 | 4.83 -> 4.83 | 1 |
| Nova 1440 dark | 19% -> 16% | 80% -> 80% | 2 | 0 | 5.17 -> 5.17 | 1 |
| Wren 1440 light | 18% -> 15% | 81% -> 80% | 2 | 0 | 5.20 -> 5.20 | 1 |
| Wren 1440 dark | 18% -> 15% | 81% -> 80% | 2 | 0 | 5.00 -> 5.19 | 1 |
| Nova all-M | 10% -> 4% | 66% -> 65% | 2 | 0 | 4.83 -> 4.83 | 1 |
| Nova all-L | 21% -> 19% | 83% -> 83% | 2 | 0 | 4.96 -> 5.15 | 1 |
| Phones (4) | unchanged | unchanged | 2 | 0 | unchanged | 1 |

The share of text under 12 px fell 2-6 points: the ladder's 11 px tier labels became emblems. The phones are unchanged
because they show the S faces (the owner's rule), and S is unchanged.

**The dimmed tiers' outline** (the owner's ask; new measure `ci/ladder-levels-contrast.mjs`, `../season1-ladder-tile-s109/levels-contrast.txt`):
162 outlines in each theme, every state at M and L on the three units, measured from the pixels against the glass
beside the rail:
- light: lowest 3.48:1 (Platinum, a placing M at 231 px);
- dark: lowest 7.66:1.

The first build had the outline at 70% opacity. Worked from the source colours, Silver and Gold came to about 2.4:1 in
light, so the outline is now opaque (1.2 px). The arrow's colours are the theme's `--ok` / `--live` (3.9 / 4.1:1 on
the light glass), each with a halo.

## The checks (Part A, 1-16)

1. **Grouping:** pass. The ladder and the emblem column read as one picture: the emblem is what was earned, the
   ladder is where it sits (see the all-L still).
2. **Hierarchy:** pass. In the squint still, the rating and the emblem are the first things on L, then the agent's
   portrait on the ladder. On M, the rating, then the lit run of tiers.
3. **No styling without meaning:** pass. The glow marks only the agent's tier; lit and dim mark earned and still to
   climb; the ticks are the steps.
4. **Consistency:** pass. The portrait on the ladder is My agent's avatar in a ring. The emblems are one family. The
   pips and the ticks say the same three steps.
5. **Look-alikes:** pass. Neither the emblem nor the ladder looks like a button (no edge or shadow of a control).
   Open Results is unchanged.
6. **Purposeful colour:** pass. Tier colours mark tiers, green and red mark the week's direction, and the accent
   stays on actions.
7. **Non-text contrast:** pass. The dimmed outlines are 3.48:1 or more (above). The ring's track is a faint guide;
   its progress arc is in the tier's colour pulled 38% toward the ink. Every control is still 3:1 or more (0 under).
8. **Text contrast:** pass. Lowest 4.83:1 on the Home, unchanged. The Ladder states sheet's text is 4.5:1 or more in
   light and dark at every unit (`check.txt`).
9. **Not colour alone:** pass. Greyscale stills (`after/*-grey.jpg`):
   - lit vs dimmed reads as solid vs outlined;
   - each tier's emblem is its own shape;
   - the step is the count of lit pips and is said in words;
   - the move is the arrow's direction plus the number and the accessible name.
10. **One family:** pass.
11. **Readable size:** not changed. "26 to Diamond 1" is 12.5 px bold (the tile's small-print size, as before).
12. **Uppercase:** pass (none added).
13. **Two weights:** pass (400 and 700; the placement emblem's caption moved from 600 to 700).
14. **No pure black:** pass (the emblem's core is #0b0e26, artwork).
15. **Left-aligned:** pass.
16. **Line height:** not changed.

**Findings fixed in this pass:**
- *Major, fixed:* the dimmed outline was about 2.4:1 in light. It is now opaque, measured at 3.48:1 or more.
- *Major, fixed:* a short week's move hid its arrowhead under the portrait. The arrowhead now sits on the portrait's
  edge.
- *Minor, fixed:* green on Platinum's teal was hard to tell apart. The arrowhead now has a halo.
- *Minor, fixed:* in light, the lit pips read as hollow on the glass. They now sit on a dark capsule.
- *Minor, fixed:* long names were cut at the ladder's edge (this predates the session). They now end in an ellipsis
  with the rating kept.

**Not fixed (listed in the render quality debt):** the emblems are code-drawn placeholders (the January art plan may
replace them); a week's move under about 20 rating points draws no ghost.
