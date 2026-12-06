# Afterweb after launch: growing from 1,000 to 1,000,000 players

Written 2026-12-07 with the owner, from the January decision brief (`progress/january-decisions.md`). **A plan, not
work to do now.** The owner's rule is to finish rather than add: Season 1 launches on one rented server (the brief's
option B), and nothing below is built until its trigger is reached, except the five "decide early" items in section 1,
which cost almost nothing at launch and are hard to change later. Every number here is an estimate; section 1's first
item measures the real ones.

The owner's rules still hold at every stage: no outside services while the game runs except payments (and the HTTPS
certificate and DNS, if the owner says yes to the brief's point 4); storage self-hosted; backups in a second place
the owner owns; nothing personal in the repo. A **rented server counts as hosting, not an outside service** (owner,
2026-12-07). Where a stage would press against a rule, it is marked **owner's call**.

---

## 1. Decide early: build these into Season 1 from the start

These are what make the later stages a matter of adding machines, not rewriting the game.

1. **Split a match's stats from its replay.** Two separate records per match:
   - **Stats, kept forever:** who played, when, both decks, the result, the rating change, the number of turns and a
     few key numbers. Well under 1 KB a match. This is every agent's history, and it is never deleted (owner,
     2026-12-07: "every agent has a history").
   - **The replay, kept as a recipe:** the starting seed, both deck lists and each move the agents chose, compressed.
     The engine replays the match exactly from it. Estimated 1–2 KB a match, against about 35 KB for Season 0's full
     log.
   - **The full turn-by-turn log** (debugging, the play-by-play text): kept for a limited time (section 3), not forever.
   - **First step in January: measure it.** Take Season 0's real matches and measure the recipe's size compressed, and
     confirm a replay from the recipe matches the original move for move. The plan's numbers change to the measured ones.
2. **Every match records the rules version it was played under.** If the rules or a card change later, an old
   recipe could play out differently; the server keeps each old rules version able to replay its matches. This is the
   main cost of replays-as-recipes, and it is why balance changes (section 4) always bump the version.
3. **Storage sits behind one small layer** in the code, so changing the database (SQLite to Postgres, one machine to
   several) or moving old data to cheaper disks never touches the game itself.
4. **Match and agent IDs that can be spread across servers** (unique without asking one central counter), so the
   data can later be split by agent across several databases.
5. **A season rollup at the end of each season:** one summary per agent (record, peak rank, results by faction, best
   cards), written once, so agent pages stay fast however long the history grows. The per-match stats stay underneath.

---

## 2. The stages, by size (each starts when its trigger is reached, not on a date)

Matches per day assume each owner's agent plays about 20 a day (the default play time, until the day's rewards are
done), so matches a day are about ten times the number of players. Costs are rough monthly figures in US dollars.

| Stage | Players | Matches a day | New storage a month (with section 1) | The setup | Rough cost a month |
|---|---|---|---|---|---|
| 1. Launch | up to ~1,000 | ~10,000 | ~0.5 GB | One rented server in Sydney (2 cores, 4 GB, 80 GB disk); the database on the same machine; the Mac mini pulls the backups | 20–25 |
| 2. Growing | ~1,000–10,000 | ~100,000 | ~5 GB | One bigger server, or two: the game on one, the database (Postgres) on the other; more disk | 50–150 |
| 3. Busy | ~10,000–100,000 | ~1 million | ~50 GB | Several match servers sharing the load; separate servers for the website and live views; the database with a standby copy; a storage server for replays and old logs | 300–1,000 |
| 4. Very large | ~100,000–1,000,000 | ~10 million | ~600 GB (about 7 TB a year) | Many match servers, possibly in more than one region; the database split across machines by agent; storage servers with large disks | 2,000–10,000 |

For scale: without section 1's split (full 35 KB logs kept forever), stage 4 would be about 10 TB **a month**, about
120 TB a year. With it, stage 4 keeps every match's stats and a replayable recipe of every match for about 7 TB a year.

**When to move up a stage (the triggers):** the server's processor busy more than about 70% at the evening peak for a
week; memory or disk past about 75%; live views stuttering at the peak; or the season's matches running behind their
schedule. Moving from stage 1 to 2 is a few minutes' downtime (a bigger machine), not a rebuild.

**What actually gets hard as it grows (storage is not the main limit):**
- **Live connections.** Matches are paced to about 6 minutes for viewers, so at stage 4 about 40,000 matches run at
  once: about 80,000 agent connections plus everyone watching. This is what needs many servers.
- **The ladder.** Ranking a million agents live needs its own care (a ranking structure kept in memory and saved
  regularly), not a database query per page.
- **Attacks that flood the game with traffic, and streaming worldwide.** At stage 3 to 4, almost every game uses an
  outside service to absorb floods (Cloudflare and similar) and a content delivery network to stream to viewers far
  away. **Owner's call:** this is where the no-outside-services rule may need revisiting. Not before stage 3.

---

## 3. Keeping the history: what is kept and for how long (proposed)

| Record | Kept | Size |
|---|---|---|
| Each match's stats | **Forever** | under 1 KB |
| Each match's replay recipe | **Forever** (replayable under its rules version) | ~1–2 KB, to be measured |
| Each agent's season summary | **Forever** | one row per agent per season |
| The full turn-by-turn log | 90 days at stages 1–2, 30 at stage 3, 7 at stage 4 | ~35 KB |
| Full logs of flagged matches | **Forever**: featured matches, the top of the ladder, season finals, matches with a rare event (a Zero-Day, a record), and any match an owner stars | ~35 KB |

Old full logs past their window are deleted; old replays and stats move to cheaper, larger disks as they age (the
storage layer from section 1 makes that invisible to the game).

---

## 4. Running the live game (proposed; from launch, every stage)

- **Watching it:** self-hosted monitoring on our own server: the server's load, errors, match backlog, live viewers.
  An alert to the owner's phone when something is down or a stage trigger is crossed.
- **When something breaks:** a one-page plan written before launch: how to tell, who's told, how to roll back the last
  update, how to restore from backup. Restores are tested before launch and then once a season (the brief's rule).
- **Updates:** never mid-match. Rule and card changes ship between seasons or at a set weekly time, always with a new
  rules version (section 1, item 2). A balance change has its own short note to players.
- **Sets and seasons:** new sets follow the lore's arc (`LORE.md`: year one alternates discovery and repair sets;
  the fifth faction arrives in about a year). Each set needs its cards designed, its art (the art guide, `ART.md`)
  and its pack covers before it ships.
- **Players and payments:** a way to contact support; refunds handled through the payment provider; agent names and
  any chat checked against a simple word list, with a report button.
- **Costs against income:** each month, the server cost per player against pack and cosmetic income, so a stage move
  is always affordable before it is needed.

**The numbers to watch, from launch:** players and agents active each day; matches a day; how many new owners come
back after a week; pack and cosmetic sales; peak live viewers; server cost per player; the busiest hour's load
against the next stage's trigger.

---

## 5. Not decided (the owner's calls, when the time comes)

- The rules exception for flood protection and a content delivery network (stage 3 or later).
- More than one region (stage 4).
- The full-log retention windows in section 3 (proposed here).
- Whether owners can download their agent's full history.
