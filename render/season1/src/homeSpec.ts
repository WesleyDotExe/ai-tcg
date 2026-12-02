// The Season 1 Home tiles, as data (render session 82; owner 2026-11-22, plan
// item 18 step 1: "a tile audit and spec: for every tile, the one question it
// answers, what it shows at S / M / L, what a new player sees, its next
// action; merge the duplicates").
//
// Pure: no DOM. The readable spec is season1/HOME_TILES.md; the audit it rests
// on is progress/render/evidence/season1-home-audit-s82/ (the real Season 0
// Home read in a browser, season1/audit/home-audit.mjs). The tests
// (season1/test/homeSpec.test.ts) hold the spec to its own rules:
//   - every Season 0 widget goes somewhere (no tile silently dropped);
//   - every fact has exactly one home tile, and no tile shows another's fact
//     (the owner's "the rating shows in three tiles");
//   - a tile only grows with its size: what S shows, M shows, and L too
//     (owner point 12), and S keeps to at most three facts;
//   - every tile has its question, a new player's view at each size and a next
//     action at each size;
//   - every fact the audit found in two or more tiles has one home here.
// Phase 2 builds the S / M / L framework from this file, so a change of mind
// is made here, and the tests say what it breaks.
//
// Fenced off like the arena: nothing outside render/season1/ imports it.

/** The Season 0 widget types (render/src/site/siteBoard.ts WidgetType),
 * restated so this file imports nothing from Season 0. A test checks the two
 * lists agree. */
export const S0_WIDGETS = ["agent", "live", "watch", "packs", "daily", "collection", "showcase", "ladder", "form", "history", "notif", "store"] as const;
export type S0Widget = (typeof S0_WIDGETS)[number];

/** One thing a tile can show. Each has exactly one home tile. */
export const FACTS = {
  // The agent tile.
  agentName: "your agent's name and picture",
  agentStatus: "what your agent is doing now (playing / ready / stopped / out of time)",
  startStop: "Start / Stop",
  todayRecord: "today's wins and losses",
  personality: "its play style (personality): how it plays, from its next match",
  playTime: "how long it may still play, and adding time (since render 105 on Agent)",
  deck: "the deck it plays (since render 105 on Agent)",
  // The ladder tile (Ladder + Rating & form).
  rating: "your rating",
  tier: "your tier (L: the tier emblem, its pips the step in the tier and its ring the way to the next step, render 109)",
  rank: "your place on the ladder (#n of N)",
  climb: "the next step up: placement progress (n of 5) until placed, then how far to the next tier",
  ratingSettled: "how settled the rating is (Season 0's ±)",
  weekChange: "the rating's change this week",
  form: "the last results as W/L dots",
  streak: "the current and best streak",
  trend: "the rating chart with the tier floors",
  standings: "the top of the ladder, and where you sit in it",
  factionWinRate: "win rate by deck faction",
  tierLadder: "the tier ladder, Bronze to Mythic, as levels (earned lit, yours brightest, the rest dimmed), each band as tall as its span of rating with two ticks for its three steps, a small emblem at each level, your agent's portrait on it and this week's move (L: the agents near it named)",
  // Watch live.
  liveMatch: "the featured live match (players, health, turn)",
  liveArena: "the arena itself, playing (the real Season 1 arena; M 9:16, L landscape across the 2x2 tile); its own HUDs carry both sides' names, health and the turn",
  alsoLive: "how many other matches are live (the list itself is on Watch)",
  playByPlay: "the play-by-play of the featured match",
  // Packs.
  unopened: "packs you have and haven't opened, and Open a pack",
  guarantee: "how soon a Full Art and a Mythic are guaranteed",
  lastPulls: "the cards from your last packs",
  // Store.
  credits: "credits to spend (since layout C, owner 2026-11-29: the top bar's balance, on every page; no tile draws it)",
  affordable: "how many packs the credits buy",
  buyPacks: "packs for sale as the hero, pictures with prices and Buy (M: the featured pack; L: the packs on sale as a shelf)",
  // Collection.
  completion: "set completion (held of total, %); since render 107 (owner 2026-11-30) the Card showcase's header holds the total cards owned instead (\"49 cards\"), a set's progress is the binder's",
  chase: "Secrets and Prototypes found (since render 106 in the binder, Cards & Store)",
  bestCards: "your best cards, drawn large (since render 106 the showcase: the owner's pins, else the best finish, rarity, newest)",
  binder: "the binder by faction (since render 106 in the binder, Cards & Store)",
  // Daily rewards.
  earnedToday: "credits earned from wins today, of the day's most (since render 104 the ring of the day's pay: one arc per paid win, filled as it wins)",
  nextWinPays: "what the next win pays",
  winSchedule: "the day's win-by-win pay as a list of steps (since render 104 on Results; the tile's ring is drawn from it)",
  dayReset: "when the day resets",
  freePack: "the free daily pack: Claim it, or when the next one comes",
  paidToday: "today's paid results: each paid win (its pay, when it ended) and the losses",
  // Match history.
  lastResult: "the last match's result",
  recentMatches: "recent matches with credits and rating change (since render 104 a list on Results)",
  matchStrip: "the matches before the last one as W / L chips, newest first, with their tally (wins, losses, the others apart)",
  replays: "replays and logs",
  // Notifications.
  unread: "unread alerts",
  alerts: "the alerts themselves, newest first",
  alertKinds: "alerts by kind",
  // Music (render 120: the optional tile; MUSIC.md "The sizes").
  nowPlaying: "what plays on the site (a loop's name and where it comes from), with Play / Pause",
  musicSlots: "what plays on the site, as one choice: Lobby and the saved slots",
  musicMaker: "the drum grid of what plays, the tempo nudge and the groove (tried, not saved), and Open the loop maker",
} as const;
export type Fact = keyof typeof FACTS;

export type Size = "S" | "M" | "L";

export interface TileSpec {
  id: string;
  name: string;
  /** The Season 0 widgets this tile takes over. */
  replaces: S0Widget[];
  /** The one question the tile answers, in an owner's words. */
  question: string;
  /** What each size shows. S ⊆ M ⊆ L (the tests check). */
  sizes: Record<Size, Fact[]>;
  /** What a brand-new player sees (just signed up, no match yet). */
  newPlayer: Record<Size, string>;
  /** The one thing the tile asks you to do next, at each size. */
  next: Record<Size, string>;
  /** The page its open arrow goes to (Season 0's page ids). */
  opens: string;
  /** Where it lives (owner 2026-11-29, layout C): on the board, or in the
   * top bar (Alerts and Music, as buttons beside the credit balance). */
  place: "board" | "top bar";
  /** A top-bar tile the owner can also add to the board with Edit board (not on the default board). */
  optional?: boolean;
  /** Decided by the owner's notes, or waiting on the owner (never guessed). */
  status: "decided" | "waiting on owner";
  /** Why, in one line, when it is not obvious. */
  note?: string;
}

export const TILES: TileSpec[] = [
  {
    id: "agent",
    name: "My agent",
    replaces: ["agent", "live"],
    question: "Is my agent playing right now, and how do I steer it?",
    // Render 105 (step c, the approved tile sheet): one job, one hero, the portrait in its state ring. Play time
    // and the deck move to Agent (PAGE_FACTS, the sheet's call 2); today's record stays at L only (Earned today and
    // Match history carry the day at every size).
    sizes: {
      S: ["agentName", "agentStatus", "startStop", "personality"],
      M: ["agentName", "agentStatus", "startStop", "personality"],
      L: ["agentName", "agentStatus", "startStop", "todayRecord", "personality"],
    },
    newPlayer: {
      S: "The portrait in its green ring, Moth Lantern, \"Ready, not playing yet\", Play style Calculator, and Start.",
      M: "As S, larger, with \"Press Start: it joins the next round.\" and Change beside the play style.",
      L: "As M, with the full reason, \"Today: no matches yet\", and the six play styles as six icon cards, Calculator marked current: \"It changes how your agent plays, from its next match.\"",
    },
    next: { S: "Start / Stop", M: "Start / Stop, change the play style", L: "Start / Stop, choose a play style (play time and the deck: the arrow, Agent)" },
    opens: "match",
    place: "board",
    status: "decided",
    note: "Owner phase 2: \"the agent tile (My agent + Agent controls)\". Rating moves to Ladder; the agent's name is shown here only. S shows four facts, one over the three-fact rule: the owner asked for the current play style at S (2026-11-27, note 6). Render 105 (the approved tile sheet): the portrait in its state ring is the hero; play time and the deck moved to Agent.",
  },
  {
    id: "ladder",
    name: "Ladder",
    replaces: ["ladder", "form"],
    question: "How good is my agent, and is it getting better?",
    // Render 103 (step c, the approved tile sheet): one job, one hero, the tier
    // ladder. S the rating, the tier, the place and the points to the next
    // tier (owner 2026-11-29, four facts by the owner's word); the chart, the
    // form, the streak, the standings, the decks and the ± move to Results
    // (PAGE_FACTS, the sheet's call 2).
    sizes: {
      S: ["rating", "tier", "rank", "climb"],
      M: ["rating", "tier", "rank", "climb", "tierLadder"],
      L: ["rating", "tier", "rank", "climb", "tierLadder", "weekChange"],
    },
    newPlayer: {
      S: "Placement · 0 of 5 matches · 5 more to place (no rank yet, no empty chart).",
      M: "As S, and the tier ladder with \"You start here\" at 1,500.",
      L: "As M, with the agents on the ladder named beside it, and how placement works: the first 5 matches place it, then it climbs from 1,500.",
    },
    next: { S: "the arrow: Open Results", M: "the arrow: Open Results", L: "Open Results (in placement: How placement works)" },
    opens: "stats",
    place: "board",
    status: "decided",
    note: "Owner phase 2: \"the Ladder tile (Rating & form merged in)\". The one place for the rating, tier, rank and form. Render 89 merged placement + next tier into one bar (climb: only one of them is ever true) and around you + top of the ladder into one list (standings: with few ranked agents they were the same rows twice).",
  },
  {
    id: "watch",
    name: "Watch live",
    replaces: ["watch"],
    question: "What is playing right now, and can I watch it?",
    sizes: {
      S: ["liveMatch"],
      M: ["liveArena"],
      L: ["liveArena", "alsoLive"],
    },
    newPlayer: {
      S: "The featured match's two names, health and turn over a still of the arena (the same for everyone).",
      M: "The arena itself playing, 9:16, with its pause button.",
      L: "The arena itself playing, landscape across the 2x2 tile, how many other matches are live, the pause button.",
    },
    next: { S: "Watch", M: "Full screen", L: "Full screen" },
    opens: "live",
    place: "board",
    status: "decided",
    note: "Owner point 13: the actual arena at M and L, basic info at S. Since render 103 (the tile sheet's call 1) L is 2x2 with the arena landscape, and the play-by-play and the other matches' list are on Watch. Phase 1 step 5 prototypes it. Players' ratings stay on Ladder; the match shows names, factions and health.",
  },
  {
    id: "packs",
    name: "Packs",
    replaces: ["packs"],
    question: "Do I have packs to open for my agent?",
    // Render 108 (the approved tile sheet): the stack of sealed packs with the count on it is the hero; a tap on it or
    // Open a pack opens the pick row. No size carries the guarantees (owner 2026-12-01 point 4, render 114). Last
    // pulls move to the binder and the opening's summary (PAGE_FACTS).
    sizes: {
      S: ["unopened"],
      M: ["unopened"],
      L: ["unopened"],
    },
    newPlayer: {
      S: "The stack of 3 with 3 on it · [Open a pack]",
      M: "As S, with \"3 packs waiting\" and \"Open them to add cards your agent can use.\"",
      L: "As M, the stack larger (no guarantees on the tile, owner 2026-12-01).",
    },
    next: { S: "Open a pack (the pick row)", M: "Open a pack (the pick row)", L: "Open a pack (the pick row); opening ten is on the Packs page, behind the arrow" },
    opens: "store",
    place: "board",
    status: "decided",
    note: "Owner 2026-11-22 (replaces render 82 call 2): Packs keeps only the packs you have and haven't opened. Each pack action has one home: claim in Daily rewards, open in Packs, buy in Store.",
  },
  {
    id: "store",
    name: "Store",
    replaces: ["store"],
    question: "What can I spend my credits on?",
    sizes: {
      S: ["affordable"],
      M: ["affordable", "buyPacks"],
      L: ["affordable", "buyPacks"],
    },
    newPlayer: {
      S: "\"Win matches to earn credits\" (the balance itself is in the top bar)",
      M: "The featured pack as the hero (its art, price, Buy greyed with how many more credits it needs) and \"Win matches to earn credits\" (not \"100 credits short\").",
      L: "As M, the packs on sale as a shelf (1 pack and 10), each with its art, price and Buy, and See the whole Store.",
    },
    next: { S: "Buy", M: "Buy", L: "Buy" },
    opens: "store",
    place: "board",
    status: "decided",
    note: "Owner 2026-11-28, point 9 (replaces the tile part of 2026-11-22 point 3): the tile's hero is the extra packs, not the cosmetics. S: credits and how many packs they buy; M: the featured pack as the hero (art, price, Buy) and what the credits buy; L: the packs on sale as the hero shelf (art, price, Buy each) and See the whole Store. The cosmetics (arenas, card backs, boasts, coins, avatars, this month's collection as one row) stay in the Store page. Claim stays in Daily rewards, open in Packs. A Buy opens the Store with that purchase ready to confirm. Owner 2026-11-29 (layout C, point 4): the credit balance moves to the top bar, so the tile keeps what the credits buy, never the balance.",
  },
  {
    id: "collection",
    name: "Card showcase",
    replaces: ["collection", "showcase"],
    question: "Which of my cards am I showing off, and how many do I own?",
    // Render 106 (step c, the approved tile sheet): one job, one hero, the showcase (Season 0's own card faces, one card
    // width at every size, paging by itself with a pause). Render 107 (owner 2026-11-30): renamed "Card showcase"; the
    // owner's chosen cards (up to six pinned, then the best finishes); 1 / 3 / 6; the header holds the total cards
    // owned ("49 cards"), not one set's count; no set ring. A set's progress, rare finds and cards by faction are the
    // binder's (PAGE_FACTS).
    sizes: {
      S: ["bestCards"],
      M: ["completion", "bestCards"],
      L: ["completion", "bestCards"],
    },
    newPlayer: {
      S: "One card of the starter deck, its best (a Mythic), paging through the 20 with a pause.",
      M: "\"20 cards\" in the header and three starter cards, paging.",
      L: "As M with six cards, and \"Starter cards for now. The 3 packs waiting add more.\"",
    },
    next: { S: "Open the binder (the arrow)", M: "Open the binder (the arrow)", L: "Open the binder (the arrow), where cards are pinned" },
    opens: "collection",
    place: "board",
    status: "decided",
    note: "Owner observation 17: \"No packs opened yet\" next to 3 waiting packs. Showcase folds in as the M/L best cards; last pulls live in Packs. Render 106 (the approved tile sheet): the showcase is the hero at every size (the owner's showcase rule, 2026-11-29 point 2); rare finds and cards by faction moved to the binder (Cards & Store). Owner 2026-11-30: the tile is \"Card showcase\", the owner's chosen cards; L shows six cards (no set-completion ring: there will be more than one set); the header shows the total cards owned; an owner pins up to six; Open packs is the Packs tile's.",
  },
  {
    id: "daily",
    name: "Earned today",
    replaces: ["daily"],
    question: "How much has my agent earned today, and how much is left?",
    // Render 104 (step c, the approved tile sheet): one job, one hero, the
    // ring of the day's pay (one arc per paid win: 30, then 10 x3, then 5 x6).
    // The step list is the ring itself; the list moves to Results.
    sizes: {
      S: ["earnedToday", "nextWinPays", "freePack"],
      M: ["earnedToday", "nextWinPays", "freePack"],
      L: ["earnedToday", "nextWinPays", "freePack", "paidToday", "dayReset"],
    },
    newPlayer: {
      S: "The empty ring, 0 of 90, \"next +30\" inside it, and Claim free pack.",
      M: "As S, with \"First win +30\" and the free pack beside the ring.",
      L: "As M, and under it: no match finished today yet; start your agent, each win pays the next arc, up to 90 a day; what a loss pays; resets at midnight Sydney.",
    },
    next: { S: "Claim free pack (when one waits), else the arrow: Open Results", M: "Claim free pack, else the arrow", L: "Claim free pack, else the arrow" },
    opens: "stats",
    place: "board",
    status: "decided",
    note: "Owner 2026-11-22 (replaces render 82 call 2): the free daily pack is claimed here (\"Claim free pack\"); a claimed pack lands in Packs. Owner phase 2 groups \"Collection and Daily rewards\" for the build, not as one tile.",
  },
  {
    id: "history",
    name: "Match history",
    replaces: ["history"],
    question: "How did my agent's last matches go?",
    // Render 104 (step c, the approved tile sheet): one job, one hero, the
    // last result as a banner in its colour; the matches before it as W / L
    // chips. The per-match rows (paid, rating) move to Results.
    sizes: {
      S: ["lastResult"],
      M: ["lastResult", "matchStrip"],
      L: ["lastResult", "matchStrip", "replays"],
    },
    newPlayer: {
      S: "A dashed banner: \"No match yet. Start your agent: its first match lands here.\"",
      M: "As S, with an empty strip of chips beside it, and Start your agent.",
      L: "As M, then what a match pays: a win most, a loss a little, a cancelled or abandoned match nothing.",
    },
    next: { S: "Open the last match", M: "All matches", L: "All matches / Replay (when one was kept)" },
    opens: "match",
    place: "board",
    status: "decided",
    note: "Season 0's M lists 6 and overflows by 423 px (audit); the spec's M is the last 3. Render session 94: the headline is the last match, so the list is the matches before it (M three, L six), never the headline again.",
  },
  {
    id: "notif",
    name: "Notifications",
    replaces: ["notif"],
    question: "What happened while I was away?",
    sizes: {
      S: ["unread", "alerts"],
      M: ["unread", "alerts"],
      L: ["unread", "alerts", "alertKinds"],
    },
    newPlayer: {
      S: "1 new · Latest: Your free pack is waiting",
      M: "The one alert (\"Your free pack is waiting\"), its link going to Daily rewards, and what else shows here.",
      L: "As M, then what each kind of alert tells (results, big pulls, the free pack, the agent stopping).",
    },
    next: { S: "Open the latest", M: "Open an alert / Mark all read", L: "Filter by kind" },
    opens: "bell",
    place: "top bar",
    status: "decided",
    note: "Alerts link to the tile or page that owns the thing (a result to Match history, the free pack to Daily rewards); they don't repeat the agent's name when the owner has one agent. Render session 94: S's alerts are the newest new one in a few words (\"Latest\"); M lists the newest three, L five, each in two lines.",
  },
  {
    id: "music",
    name: "Music",
    replaces: [],
    question: "What's playing, and can I make my own?",
    sizes: {
      S: ["nowPlaying"],
      M: ["nowPlaying", "musicSlots"],
      L: ["nowPlaying", "musicSlots", "musicMaker"],
    },
    newPlayer: {
      S: "Lobby (the site's own music), ready, with Play.",
      M: "As S, then Lobby as the one choice and a line: make a loop in the loop maker and it can play here.",
      L: "As M, then Lobby's drums to try, the tempo and the groove, and Open the loop maker.",
    },
    next: { S: "Play / pause", M: "Pick what plays", L: "Try a change, or open the loop maker" },
    opens: "music",
    place: "top bar",
    optional: true,
    status: "decided",
    note: "Owner 2026-12-01 (the music spec approved, call 1): Music is a top-bar button on every page; the tile is optional, not on the default board, added (and removed) with Edit board. Built in render 120 (musicTile.ts): S what plays and Play / Pause; M the choices (Lobby and the saved slots); L the drum grid of what plays, the tempo nudge and the groove, tried and not saved, and Open the loop maker.",
  },
];

/** The Season 0 labels the audit found unclear (owner observation 17 and the
 * audit's own), and what the spec writes instead. The facts behind each are
 * the server's (named), so none of these is a guess at a rule. */
export const LABELS: { tile: string; was: string; becomes: string; why: string }[] = [
  { tile: "ladder", was: "±109 (next to the rating)", becomes: "\"Settling\" while the rating can still move a lot, \"Settled\" after; the number only in the tile's explainer", why: "± is the rating's uncertainty (Glicko RD, `rating.rd`), and Rating & form's \"±0 this week\" uses the same sign for a change: two meanings side by side." },
  { tile: "ladder", was: "±0 this week", becomes: "\"No change this week\" / \"+42 this week\"", why: "the same sign as the uncertainty." },
  { tile: "packs", was: "0 since a Full Art · 0 since a Mythic", becomes: "\"Full Art guaranteed within 10 packs · Mythic within 40\" (counting down)", why: "the counts are pity timers: a Full Art or better is guaranteed after 10 packs without one, a Mythic after 40 (`economy/src/config.ts`, `pity: { fullArtAfter: 10, mythicAfter: 40 }`). \"0 since\" reads as nothing." },
  { tile: "packs", was: "Open 10 needs 10 waiting.", becomes: "waiting on owner (Open 10 calls 1–2 are not decided, owner point 25)", why: "the spec doesn't change Open 10 until the owner decides it." },
  { tile: "collection", was: "No packs opened yet (with 3 packs waiting)", becomes: "\"3 packs are waiting: open them to add cards\" with Open", why: "owner observation 17." },
  { tile: "store", was: "100 credits short", becomes: "\"Win matches to earn credits\" when the balance is 0; \"100 more credits\" otherwise", why: "\"short\" is store-speak; a new player has 0 and doesn't know how credits come." },
  { tile: "shell", was: "the ◆ 65 pill in the top bar", becomes: "named: \"65 pack points\"", why: "the audit's still shows an unlabelled diamond and number next to the credits (it is pack points); its label is only in the accessible name." },
  { tile: "ladder", was: "Placement · 0 rated matches ±350", becomes: "\"0 of 5 placement matches\"", why: "a new player meets two jargon terms and an uncertainty in one line." },
];

/** Where the audit's "same fact in several tiles" names land in FACTS (the
 * audit's names are in home-audit.mjs's factsOf). */
export const AUDIT_FACTS: Record<string, Fact[]> = {
  "agent name": ["agentName"],
  rating: ["rating"],
  "rating uncertainty (±)": ["ratingSettled"],
  streak: ["streak"],
  "win/loss record": ["todayRecord", "form", "recentMatches"],
  "tier name": ["tier"],
  "auto-play on/off": ["agentStatus"],
  "unopened packs": ["unopened"],
  "set completion": ["completion"],
  credits: ["credits"],
  "credits from wins today": ["earnedToday"],
  "rank (#n)": ["rank"],
};

/** Facts the top bar shows on every page instead of a tile (owner
 * 2026-11-29, layout C point 4: the credit balance moves beside Alerts and
 * Music). Each has the top bar as its one home. */
export const TOP_BAR_FACTS: Fact[] = ["credits"];

/** Facts that left the Home for the page behind their tile's arrow (the
 * tile sheet's call 2, approved 2026-11-29: one hero per tile, nothing
 * dropped). Each names its page; the page is its one home. */
export const PAGE_FACTS: Partial<Record<Fact, "results" | "watch" | "agent" | "cards">> = {
  trend: "results", form: "results", streak: "results", standings: "results", factionWinRate: "results", ratingSettled: "results",
  // Render 104: Match history's per-match rows and Earned today's step list.
  recentMatches: "results", winSchedule: "results",
  // Render 105: My agent's play time (and its +15 min) and the deck.
  playTime: "agent", deck: "agent",
  // Render 106: the showcase's rare finds and cards by faction, in the binder.
  chase: "cards", binder: "cards",
  // Render 108: Packs' last pulls, in the binder and the opening's summary.
  lastPulls: "cards",
  // Render 114 (owner 2026-12-01 point 4): no guarantees on the Packs tile. They belong to the pack pages; whether the
  // pick page's odds table names them is the owner's open question (point 5), so no page draws them yet.
  guarantee: "cards",
  playByPlay: "watch",
};
/** A fact at S whose answer a bigger size carries inside another fact (so
 * S ⊆ M still holds): Watch live S's names, health and turn are the arena's
 * own HUDs at M and L. */
export const CARRIED_BY: Partial<Record<Fact, Fact>> = { liveMatch: "liveArena" };
/** Off the board: the top bar, or a page. */
export const offBoard = (f: Fact) => TOP_BAR_FACTS.includes(f) || f in PAGE_FACTS;

/** The tile that shows a fact, at its fullest. */
export function homeOf(fact: Fact): TileSpec[] {
  return TILES.filter((t) => t.sizes.L.includes(fact) || t.sizes.M.includes(fact) || t.sizes.S.includes(fact));
}
