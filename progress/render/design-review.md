# Design review checklist (render lane)

The owner's standing design review (2026-11-29). Written in our own words; it names the public frameworks it draws
on: Adham Dannaway's *Practical UI*, WCAG 2.1 AA, and Nielsen Norman Group's 10 usability heuristics.

**When:** every render hardening pass (TASKS.md step 3) runs Part A on the Season 1 Home and the pack opening.
The checkpoint before a long owner absence also runs Part B. Before anything new is added, Part C applies.

**Scope by default:** the Season 1 Home (recommended board; light and dark; 1440 px and a phone), plus the pack
opening (pick row, tear, reveal, summary). Add any page the session changed.

## Part A: the UI review (Practical UI + WCAG)

Gather evidence first, then judge. For each screen keep in the PR's evidence folder:

- the screenshot;
- a **squint** still (the screenshot blurred about 6–8 px): what does the eye land on first, and does each tile
  read as one group?
- a **greyscale** still: does anything depend on colour alone?
- **measured** contrast values, from the source colours where possible (screenshot sampling reads a little low;
  treat a sampled value within 0.3 of a threshold as "confirm from source").

Then record each check as **pass**, **fail** or **not assessed** (with why).

**Structure**
1. **Grouping by space:** related things sit closer together than unrelated things; a tile's parts read as one
   group, and tiles read as separate.
2. **Hierarchy:** each tile and screen has one clear first thing (the headline answer); size, weight and contrast
   step down from there. In the squint still, the eye lands on the headline, then the main action.
3. **No styling without meaning:** no borders, shadows, gradients or colours that carry nothing; remove before
   adding.

**Consistency and affordance**

4. **Consistency:** the same kind of thing (a button, a status, a link, a tile header) looks and behaves the same
   everywhere.
5. **Look-alikes behave alike:** anything that looks tappable is tappable; anything that isn't doesn't look it
   (no button-shaped labels, no flat text that's secretly a control).
6. **Purposeful colour:** the accent marks actions and state, not decoration; one primary action per view stands
   out.

**Accessibility**

7. **Non-text contrast:** controls, focus rings, chart lines and meaningful icons are 3:1 or more against their
   background.
8. **Text contrast:** 4.5:1 or more (3:1 for large text: 24 px, or 18.66 px bold).
9. **Not colour alone:** every state, result or category shown by colour also has a word, shape or icon.

**Typography**

10. **One sans-serif family** for the interface (the arena's and cards' own lettering aside).
11. **Readable size:** body text 16 px or more on desktop (small print only for secondary metadata).
12. **Uppercase sparingly:** short labels only, never sentences or long titles.
13. **At most two weights** in use per screen (for example regular and semibold).
14. **No pure black** text or backgrounds in the light theme; use the theme's ink.
15. **Left-aligned** body text and lists; centre only short headings or single lines.
16. **Line height about 1.5** for body text (tighter only for large headings).

**Severity:** *blocker* (excludes or misleads: contrast failures on essential text or controls, meaning by colour
alone, a main action people can't find, something that looks tappable but isn't, or the reverse); *major* (slows
or confuses: competing focal points, inconsistent patterns, ungrouped content, accent on non-interactive things);
*minor* (polish: extra weights, uppercase labels, line height a little short). A minor issue that repeats across
the screen or sits on the main path counts as major.

**Each finding:** the element and where it is; the measured value or the evidence; the effect on the person; the
fix as a concrete change (a value, a token, a component). Group repeats into one finding with a count. Fix all
blockers and majors in the same pass; list the minors in `progress/render/quality-debt.md`. A fix that would
change an owner decision (a layout, a tile's content, the grid, a look the owner chose) is a call for the owner,
not a silent change.

## Part B: the usability review (NN/g's 10 heuristics)

Walk **the new player's journey**: landing on Home for the first time, understanding each tile, opening a first pack
(pick, tear, reveal, summary), and finding the Store. Then check it against the ten heuristics, in our words:

1. **Status:** the player can always tell what's happening and what just changed.
2. **Real-world match:** plain words, not internal jargon; things in a natural order.
3. **Control and freedom:** a way back, a way out and an undo where a mistake is possible.
4. **Consistency:** the same thing is named and works the same everywhere.
5. **Error prevention:** costly or final actions are confirmed; disabled things say why.
6. **Recognition over recall:** options and context are visible, not remembered.
7. **Efficiency:** frequent actions are short for experienced players, without slowing new ones.
8. **Minimalist design:** nothing on screen competes with the main task.
9. **Error recovery:** errors say what happened and what to do, in plain words.
10. **Help:** help is at hand where it's needed (the "?" on tiles, empty states that teach).

Each finding gets a severity (0 not an issue, 1 low, 2 medium, 3 high, 4 critical), a priority (P0–P3), the step in
the journey where it shows, and a concrete fix. Fix the quick ones in the same session; list the rest for the owner.

## Part C: before adding anything

Before a new screen, control, tile or line is added, ask in order: can it be **cut** (what breaks without it?),
**deferred** (needed, but not now?), **absorbed** into something that exists, made a **default** (the system decides),
or **demoted** out of the main view? Only what survives all five is added.
