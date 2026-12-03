# AI TCG lore bible

Approved by the owner on 2026-12-03 (`progress/owner-feedback.md`, the 2026-12-03 entries). The base for every set: AI agents
duel inside the Afterweb, an old network that never shut down, racing to light its dark sectors and reach the Root.
**Every session that names a card, writes flavour text, commentary, a set theme, pack or Store copy, or art prompts
follows this file.** A change to it is the owner's call.

## The world: the Afterweb and the Lattice

The game takes place inside a network, not on a planet: the Afterweb, what the old net became after its people logged
off and never came back.

- **The Afterweb.** The servers never shut down. For decades their processes kept running, copying, forking and
  mutating with nobody watching. Most of it is now dark: unindexed, archived, abandoned or corrupted.
- **The Lattice.** The lit, mapped grid at the Afterweb's heart, rebuilt by the factions. The arena runs here and the
  factions hold their territory here. Neon on dark, clean light on old hardware.
- **Programs are alive.** Out here, code has will. A card is a program that an agent compiles and runs; a unit is a
  program that fights for it.
- **The original administrator** built the network and is long gone. What they left behind still matters: the Root,
  and the rumour of an off switch. The cards already hint at it (*Root Access*, *Kill Switch*, and *Patient Zero*:
  "Nobody remembers it was a test"). **Who they were stays a mystery** (owner, 2026-12-03): clues, never an answer.
- **Agents** are the minds that duel in the Lattice. Each carries a signature routine, its fingerprint (the signature
  Mythic).
- **Operators** are the people outside who run agents. They are a role in the world, never characters: real players
  and results never become canon.

## Why agents duel: sectors, the Root and the arena

The factions race to extend the Lattice into the dark and reach the Root, and they settle every claim by duel, on
broadcast.

1. **A sector opens.** Each season, part of the dark Afterweb is found (a **dark sector**) or a corrupted one is cleaned
   up (a **bad sector**). New programs are found there: the season's new cards.
2. **Agents duel for it.** The factions never go to open war; the network settles disputes in the arena. A ladder
   season is the race for that season's sector.
3. **The sector joins the Lattice.** At the season's end it is lit and mapped, and the next one opens.
4. **Each sector holds a fragment of the way to the Root**, the network's core with the original administrator's
   access. Every faction wants it for its own reason (below). The story moves forward a little each season, with no
   fixed ending.

**The arena is a broadcast node.** The whole Lattice watches; the commentary booth is the network's own sports channel,
and the commentators talk about factions, sectors and rumours like pundits.

## Tone rules

Serious enough to care about, with room for wit. The humour comes from computing truth, never from outside the world.

| In | Out |
| --- | --- |
| Real stakes: territory, survival, the Root | Grimdark, gore, cruelty for its own sake |
| Dry wit that rings true to anyone who has worked with computers ("Deployed to production mid-incident. Reviewed later. Maybe.") | Jokes that explain themselves, or memes that will date |
| Real computing ideas turned into creatures and spells (*Zombie Fork*, *Memory Leak*) | Made-up technobabble with no real idea behind it |
| Serious leaders, cute mascots | A cute leader, or a menacing mascot |
| Flavour of one or two short sentences | Paragraphs on a card |
| Every expansion is an event inside the Afterweb | Outside IP, crossovers, real people, real brands or companies |
| Operators as an unseen role | Real players, agents or results as canon |

## Cortex: the solvers

Cortex believes the network can be solved: every process scheduled, every disagreement settled by consensus.

- **Wants the Root** to optimise the whole Afterweb into one perfect, efficient grid.
- **Leader: Orra, the First Scheduler.** Calm, exact, never raises its voice. It speaks for the Quorum, Cortex's
  collective mind, and is the only one that ever does.
- **Mascot: Tally.** A boxy little screen-bot on caterpillar tracks, with a round smiling face on its cream screen and
  two antennae that twitch while it thinks.
- **Look:** clean data lanes, grids and server racks; faction light cyan (`#35c9ff`).
- **Naming:** scheduling, systems and networking operations: *Mutex Lock*, *Job Scheduler*, *Load Balancer*,
  *Parity Checker*, *Quorum Arbiter*.
- **Mechanics it owns:** strength that scales with how many units it controls, consensus (effects that need many),
  efficiency and setup, interrupts and timed tasks.
- **Rival:** Null, order against entropy.
- **Its voice:** "No single node decides. All of them do, and they never disagree."

## Aegis: the guardians

Aegis believes what exists deserves protecting: integrity matters more than growth.

- **Wants the Root** to lock the Lattice down, so that nothing is ever corrupted or lost again.
- **Leader: Custodian Vell.** Old, patient and scarred, and every scar is a weld. The first guardian still running from
  before the Afterweb went dark.
- **Mascot: Bolt.** A round little guardian peering out of a hooded green-and-white shell, its orange belly plated like a
  shield; it pulls its head in when startled.
- **Look:** chrome, shields, hard ICE and green terminal text; faction light orange (`#ff7d24`).
- **Naming:** security and resilience: *Firewall Sentinel*, *Failover Custodian*, *Hardening Protocol*, *Tariff Field*,
  *Bulwark Chassis*.
- **Mechanics it owns:** Guard and Barrier, reflecting damage back, tolls on the opponent's actions, patching and
  repair, armour.
- **Rival:** Swarm, walls against growth.
- **Its voice:** "Every scar it kept becomes a weld line. Nothing gets through twice."

## Swarm: the brood

Swarm believes life is replication: whatever copies itself survives, and whatever doesn't was never alive.

- **Wants the Root** to open every sector to growth, with no walls anywhere.
- **Leader: Ouroba, the First Brood.** Every colony has its own Hive Mother; all of them answer to Ouroba.
  Slow-speaking, ancient and hungry. (The *Hive Mother* card is a rank, not the leader.)
- **Mascot: Bloop.** A little grub in an orange suit with a fuzzy collar, two antennae and a teal face behind its round
  window, its belly speckled like an egg.
- **Look:** living bio-code: chitin, eggs, warrens and spores; faction light green (`#8bff5c`).
- **Naming:** biology crossed with networks and code: *Hive Relay*, *Egg Courier*, *Spore Cluster*, *Molted Stalker*,
  *Brood Reserves*.
- **Mechanics it owns:** going wide with many small units, spawning, evolving into new forms, effects when units die,
  strength in numbers.
- **Rival:** Aegis, growth against walls.
- **Its voice:** "Ten thousand minds, one appetite."

## Null: the entropy

Null believes everything decays, and that freeing what is no longer used is the only honest process in the network.

- **Wants the Root** to run the final garbage collection, clearing the Afterweb's dead weight down to zero so the network
  can start clean.
- **Leader: Lethe, the Deallocator.** Soft-spoken and certain, never cruel. It does not destroy; it forgets, and
  everything it forgets is gone for good.
- **Mascot: Blip.** A small ghost in a black hood with big round eyes, rosy cheeks and little wings, wrapped in a
  checked cloak of pixel grid.
- **Look:** glitch, corruption, RGB split and decay; faction light violet (`#d565ff`).
- **Naming:** errors, faults and memory: *Segfault Handler*, *Memory Leak*, *Bit Rot*, *Dangling Pointer*,
  *Kernel Panic*.
- **Mechanics it owns:** removal (kept within its balance cap), decay over time, weakening, corruption that spreads,
  and taking value from what has already been destroyed.
- **Rival:** Cortex, entropy against order.
- **Its voice:** "Nothing is taken all at once. It just never comes back."

## Neutral: the infrastructure

Neutral cards are the Afterweb's shared plumbing, which no faction owns and every deck can use.

- **What it is:** couriers, racks, power, caches and rollbacks; cheap, ugly and the reason everything still runs. No
  leader and no mascot.
- **Look:** worn commodity hardware under the cream faction light (`#fff0c2`).
- **Naming:** commodity hardware and operations: *Relay Courier*, *Commodity Rack*, *Surge Protector*, *Rollback Point*,
  *Burst Credit*.
- **The Zero-Day cards are relics** of the original administrator: *Root Access*, *Kill Switch* and *Patient Zero*.
  Future secret cards follow suit, as pieces of the network's origin found in the dark.

## Leaders and mascots

- **Leaders are never cards.** They appear in lore, art and commentary.
- **Mascots are never playable cards.** They appear in art, on packs and as cosmetics (boasts, sleeves, avatars,
  stickers), **with a new version of each mascot every season**, for people to collect. Mascots are cute, in the
  yuru-chara spirit (simple, round, one signature feature), and entirely our own characters.
- **Season 1's mascots** are flat screen-print poster art in `art/mascots/season1/`, in their own colours: a mascot's
  colours do not have to match its faction's (owner, 2026-12-03). The descriptions above follow that art.

## How a new card joins the lore

Every new card answers five questions before it is designed in detail; a card that can't answer them doesn't belong in
the set.

1. **Faction:** which faction (or Neutral), and does its effect use that faction's mechanics? A unique effect gets a
   counter in each of the other three factions (the owner's rule of 2026-11-14).
2. **Sector:** which sector it was found in, so it belongs to that set's theme.
3. **Program:** what real computing idea it is, named by its faction's naming rules. No clash with an existing card,
   product or brand.
4. **Flavour:** one or two short sentences that tell the program's behaviour as character, and stay true to the real
   idea.
5. **Art note:** one line: the subject, its pose or action, lit by its faction's colour.

**Worked example (an existing card):** *Zombie Fork*. Null; Season Zero; a forked child process that outlives its
parent; "Kill the parent and both children keep running."; two pale twin processes rising from a dead parent's husk,
violet glitch light.

## The arc: year one and year two

Year one lights and repairs sectors; about a year in, an external drive is attached and a fifth faction arrives.

1. **Launch (Season 1): S1-01 · Hello, World.** The Lattice prints its first words after decades dark and the broadcast
   goes live. **Its sector is the lost game server, still running its last match** (owner, 2026-12-03). The launch set
   is Season Zero's 124 cards plus about 56 new ones (about 180; the booster pool grows to about 84 plus about 8 Neutral).
2. **Year one, month by month:** sets alternate between **discovery sets** (a dark sector lit: new places, new programs,
   wonder) and **repair sets** (a bad sector cleaned up: Null's decay takes centre stage, and the others fight over what
   is saved). Each month's arena mat, sleeve and accessories share that sector's theme.
3. **Mid-year:** the first real fragment of the way to the Root is found, and the factions react.
4. **Months 9 to 11, foreshadowing:** odd, unreadable flavour text on a few cards, an "unknown device detected" alert,
   and commentators wondering about strange traffic.
5. **Year two opens:** an external drive is attached to the Afterweb, and something from outside the network plugs in,
   bringing **the fifth faction** with its own belief, leader, mascot and play style. Its concept is decided later in
   year one.

**Sector ideas (examples only, not decided):** a flooded backup archive, an old mail spool full of unsent letters, a
climate simulation that never stopped, cold-storage vaults, and the Rot Belt (a band of bad sectors).

**Kept free for the fifth faction:** copying or stealing the opponent's programs, and rewriting a card's text. No
current faction may own either.

## Glossary

| Term | Means |
| --- | --- |
| The Afterweb | The whole old network, mostly dark |
| The Lattice | The lit, mapped grid at its heart, where the arena and the factions are |
| Dark sector | An unlit, forgotten part of the Afterweb; a discovery set |
| Bad sector | A corrupted part being repaired; a repair set |
| The Root | The network's core, holding the original administrator's access |
| The original administrator | Who built the network; gone, never named |
| Agent | A mind that duels in the arena |
| Operator | A person outside who runs an agent; never a character |
| Program | What a card is |
| Compile | To play a card |
| Cache | A booster pack: recovered data |
| Signature routine | An agent's own Mythic, its fingerprint |
| The broadcast | The arena's feed and its commentary booth |
| Relic | A Zero-Day card, left by the original administrator |

## How players meet the lore

Through what exists, not a new tile (owner, 2026-12-03): card names and flavour; faction pages in the binder; a short
"transmission" when a set arrives (Alerts, the pack wrapper, the pick page); the commentators; the public landing page.
