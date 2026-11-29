# Render session 105: step (c) continues, My agent from the tile sheet, with the design review's Part A

The owner's 2026-11-29 plan, step (c): the approved tile sheet built into the Home two or three tiles at a time,
each with the design review. Render 103 built Watch live and the Ladder, render 104 Match history and Earned today;
this session builds **My agent**, the tile with the most behaviour (thirteen states, the play-style choices and their
confirm flow, Start / Stop / Tune as loop steps). Part A (`progress/render/design-review.md`) was run on the Home
before (`before/`, main's page at 81e2810) and after (`after/`), the same eleven screens each time.

## What was built

- **My agent** (`render/season1/src/tileSheet.ts` `agentBody`, in the Home's frame by `src/homePage.ts`; the sheet's
  own `agentTile` wraps the same builder, so the two cannot drift). One job: is my agent playing, and how do I steer
  it. The hero is the agent's portrait in a ring that is its state: red with "Live" on it while it plays, green when
  ready, amber when it stopped for a reason, grey when stopped or with no agent; still (owner call 5 of render 101).
  Its size is a share of the grid's unit, so it fits at 191, 218 and 231 px.
  - S: the portrait beside the name, the state pill, "Play style Calculator", Start / Stop.
  - M: the portrait as tall as the tile; beside it the name, the pill and its short reason, the play style with
    Change, the buttons.
  - L: as M with the full reason and today's W–L, then the six play styles as **six icon cards** in two rows of three.
    Each card is a link to Agent with its style ready to confirm (the flow render 90 built, unchanged); the current
    one has its icon filled, a tick, "Current" and an accent edge; the others a pointer, a hover that lifts and a
    press that sinks.
- **Play time (+15 min) and the deck moved to Agent** (`homeSpec.ts` `PAGE_FACTS`, the sheet's call 2). Their facts
  keep their words for that page (`RENDER.playTime`, `RENDER.deck`, still tested).
- **Loop steps kept:** Start is `data-step="start"` (the board's one filled button for a player whose agent is not
  playing); Tune is drawn hidden beside Stop (`data-step="tune"`) and shown only when nothing earlier waits. A hidden
  button in a sheet tile's `.foot` now stays hidden (the rule read only `footer`).
- **Old CSS removed:** 83 lines of render 88-90's agent tile out of `GRID_CSS` (and two phone rules).

## Measured (review-data.txt, before -> after)

| Screen | Weights | Families | Text under 12 px | Controls under 3:1 | Text, lowest | Filled primaries |
|---|---|---|---|---|---|---|
| Nova 1440 light | 2 -> 2 | 1 -> 1 | 20% -> 17% | 0 -> 0 | 4.83 -> 4.83 | 1 -> 1 |
| Nova phone light | 2 -> 2 | 1 -> 1 | 14% -> 11% | 0 -> 0 | 4.81 -> 4.81 | 1 -> 1 |
| Nova 1440 dark | 2 -> 2 | 1 -> 1 | 20% -> 17% | 0 -> 0 | 4.75 -> 5.17 | 1 -> 1 |
| Nova phone dark | 2 -> 2 | 1 -> 1 | 14% -> 11% | 0 -> 0 | 6.32 -> 6.32 | 1 -> 1 |
| Wren 1440 light | 2 -> 2 | 1 -> 1 | 22% -> 19% | 0 -> 0 | 5.20 -> 5.20 | 1 -> 1 |
| Wren phone light | 2 -> 2 | 1 -> 1 | 16% -> 11% | 0 -> 0 | 5.63 -> 5.63 | 1 -> 1 |
| Wren 1440 dark | 2 -> 2 | 1 -> 1 | 22% -> 19% | 0 -> 0 | 4.81 -> 5.00 | 1 -> 1 |
| Wren phone dark | 2 -> 2 | 1 -> 1 | 16% -> 11% | 0 -> 0 | 7.10 -> 7.10 | 1 -> 1 |
| Nova all-S | 2 -> 2 | 1 -> 1 | 4% -> 4% | 0 -> 0 | 4.83 -> 4.83 | 1 -> 1 |
| Nova all-M | 2 -> 2 | 1 -> 1 | 8% -> 8% | 0 -> 0 | 4.83 -> 4.83 | 1 -> 1 |
| Nova all-L | 2 -> 2 | 1 -> 1 | 21% -> 18% | 0 -> 0 | 4.96 -> 4.96 | 1 -> 1 |

Small text fell on every board with My agent at L or on a phone; the lowest text contrast rose in dark.

## Found and fixed during the session

- **S ran past its header at 191 px** (the sheet's S, portrait over the name, plus the play style's line the owner
  asked for at S): the portrait now sits beside the name; S fits at every unit.
- **L's card tags were clipped mid-line at 191 px** ("each turn" half shown): the full reason keeps to two lines (its
  whole text in the title), the cards are a little tighter; every tag whole at every unit. The states check first
  let this pass (it excused a cut when the card had a title, but the title is the summary, not the tag): tightened.
- **A long name ran sideways at S** (the name's box grew past the tile): it wraps to two lines, ellipsis after.
- **"Current" read 4.3:1 in dark**: mixed further toward the ink (now over 4.5:1 at every unit).
- **The hidden Tune showed on the states sheets** (`.btn`'s display beat `[hidden]` outside `footer`): fixed for `.foot`.
- **The grid check's spec parser** read a comment inside `sizes` as the sizes (moved above it), and its sentence-case
  count only knew `.lab` (now also the sheet tiles' `.kv` labels and the styles heading; 12 labels, none capitalised).

## Checks

- `season1-agent-tile-s105/check.txt` 156 PASS (was 104): thirteen states x three units x S / M / L, both themes;
  new: the portrait in its state's ring at every size, round and inside the tile, larger at M and L; L's six cards in
  two rows of three, one size, every tag whole; S and M draw no cards.
- `season1-play-style-s105/check.txt` 21 PASS: the confirm flow, Change, Keep, the keyboard, the other owner, a phone.
- `season1-home-grid-s105/` 182 PASS, 0 FAIL, 1 OPEN (as main); fit 128 of 128.
- `check-other-tiles/`: the other seven states sheets pass (82, 74, 52, 46, 64, 58, 59).
- `check-tile-sheet/` 37 PASS.
