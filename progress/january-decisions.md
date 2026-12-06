# January decisions: Season 1's server, domain and sign-in

Written by render session 126 (2026-12-06), item 4 of the owner's 2026-12-03 list before the trip. Plain language,
no code. Nothing here is built or bought; every choice below is the owner's. The game lane stays off until these
three are decided (owner 2026-11-22, point 7), so this page is what restarts it.

**After launch:** how storage and the servers grow from 1,000 to 1,000,000 players is in `progress/post-launch-plan.md`
(owner, 2026-12-07).

**The rules every option was held to** (from `progress/owner-feedback.md`):
- **No outside services while the game runs, except payments** (2026-10-05, the paid-packs entry, point 9; 2026-10-10,
  point 4; 2026-11-22's art plan). Only the shop talks to the payment provider.
- **Storage is self-hosted:** no third-party managed database (2026-10-05, the storage entry, point 3). Before the
  public launch, the storage must pass a load test at launch scale (a hard gate, still open).
- **Backups go to a second place the owner owns** (2026-10-05, Season 0's set-up).
- **Nothing personal goes in the repo** (TASKS.md). This page names no person, account or address.

Prices were looked up on 2026-12-06 from public price pages and reviews. They move (one host below raised its prices
twice in 2026), so treat them as a guide and check the live page on the day. Domain availability could not be
re-checked from this session (the registry was not reachable from here); both names looked free on 2026-12-03.

---

## The short version: what to decide, with the recommendation

| # | Decision | Recommended | Costs about | What the owner does |
|---|---|---|---|---|
| 1 | Where Season 1 runs | **A rented server (a "VPS") we run ourselves**, with the Mac mini as the backup copy | US$10–25 a month to start | Opens an account with a host, pays, keeps the login |
| 2 | The domain | **Buy afterwebtcg.com now, and playafterweb.com as a redirect**, at an at-cost registrar with privacy on | about US$10–12 a year each | Buys both, turns on auto-renew and two-step sign-in |
| 3 | How people sign in | **Passkeys, with a password as the fallback and one-time recovery codes; a wallet can be added to an account later** | nothing to run | Says yes, or picks wallet-first (below) |
| 4 | Two exceptions to the no-outside-services rule | **Allow the HTTPS certificate (free) and the domain's DNS** | free / included | Says yes |

If the owner answers "as recommended", the game lane can start the January work the same day.

---

## 1. The server: where Season 1 runs

Season 0 runs on the Mac mini at home, for five agents, on the home network only. Season 1 is a public launch on its
own server and domain (owner 2026-11-13). What it has to carry:
- **The ladder and the matches.** The server plays every match itself (the agents' moves are cheap to compute; the
  pacing is for the viewers), and a few hundred to a few thousand agents is a small load for one modest machine.
- **The website and the live views.** Every viewer of a match holds a connection open. This, not the matches, is
  what grows with an audience.
- **Storage.** Season 0 measured about 35 KB per match (its log and replay). If 1,000 owners each run the default
  play time (until the day's rewards are done, roughly 20 matches a day), that is about 10,000 matches a day, about
  350 MB a day, about 10 GB a month. Disk size matters more than processor speed.
- **The database**, self-hosted, on the same machine to start (SQLite as today, or Postgres on the same box if the
  load test says so).

### The options

**A. Keep the Mac mini at home and open it to the internet.**
- Cost: nothing new (power and the home connection).
- What it needs: the home router forwarding the web ports to the Mac mini, a fixed or dynamic home address, and the
  domain pointing at it.
- Against it: the home's address becomes public; many home connections can't take incoming connections at all (the
  internet provider shares one address between homes); a power cut, a router restart or a slow home upload takes
  the public game down; every viewer's video of a match comes out of the home upload. The tunnelling products that
  get around this (they relay traffic through their network) are outside services, which the rule rules out.
- Fine for a private test with friends. **Not recommended for a public launch.**

**B. Rent a virtual server (a "VPS") and run everything on it ourselves.** *(Recommended.)*
- What it is: a slice of a computer in a data centre, rented by the month. We install and run the same code as on
  the Mac mini (Node, the season server, the website, the database). Nothing of ours is handed to an outside service:
  the host only supplies the machine and the network, the way a landlord supplies a room. **The owner answered
  (2026-12-07): a rented server counts as hosting, not an outside service.**
- Cost, December 2026 (check the live page):
  - DigitalOcean: from US$4 a month; a usable 2 GB, 2-core machine is about US$18 a month, with a Sydney region.
  - Vultr and Linode (Akamai): similar, about US$12–24 a month for 2–4 GB, also with Sydney regions.
  - Hetzner: the cheapest per core, but no Australian region (Singapore is the nearest), it raised prices in April and
    June 2026, and has been limiting new servers for new customers.
  - Add about 20% for the host's own automatic backups, if wanted, and a few dollars a month for extra disk later.
- **Start size:** 2 cores, 4 GB of memory, 80 GB of disk, about US$20–25 a month. Moving to a bigger machine later
  is a few minutes of downtime, not a rebuild.
- **Region:** the season clock runs on Sydney time and the matches are not sensitive to delay (a viewer watching a
  match a tenth of a second late can't tell), so the region is mostly about price and the host's reliability. A
  Sydney region is the natural first pick.
- What the owner does: opens the account (it needs a payment card in the owner's name; none of that goes in the
  repo), turns on two-step sign-in, and gives the January session a way in (an SSH key the owner makes and keeps; the
  session never holds the host's password).
- What the game lane builds for it in January: the set-up steps (like `progress/mac-mini-guide.md`, but for a Linux
  server), the web server in front with HTTPS, automatic restarts, the backups to the Mac mini, and the load test.

**C. Rent a whole physical machine (a "dedicated server").**
- Cost: about US$50–150 a month.
- Much more room than the game needs at launch. The step to take if B runs out, not the place to start.

**D. A managed app platform or a managed database** (the kind that runs your code or your database for you).
- Ruled out by the owner's rules: storage must be self-hosted, and these run the game on someone else's service.
  Listed only so it's clear they were considered.

### Backups (for any option)

The owner's rule is hourly and daily copies kept in a second place the owner owns. Recommended: the server takes an
hourly snapshot of the database, and **the Mac mini pulls the night's copy down every day** (it's on all the time
already). The host's own backup feature (B) is an optional extra on top, never the only copy. A restore is tested
once before launch and then each season.

### Recommendation

**B: a VPS in a Sydney region at about US$20–25 a month, with the Mac mini as the backup copy.** It keeps the game
self-run, keeps the home network private, and grows by changing the machine's size. The Mac mini keeps Season 0's
archive and becomes the place backups land.

---

## 2. The domain

The owner's preference (2026-12-03): **afterwebtcg.com** as the main address, **playafterweb.com** as an optional
redirect to it. afterweb.com and afterweb.net are taken by others.

### What buying it involves
- **A registrar** (the shop that registers the name). The at-cost ones charge about the same every year (some cheap
  shops charge little the first year and two or three times as much after):
  - Cloudflare Registrar: about US$10.50 a year for a .com, at cost; it requires using Cloudflare's DNS.
  - Porkbun: about US$11–12 a year, the renewal the same as the first year; its own DNS.
  - Both include the privacy service free, which hides the owner's name and address from the public record of who
    owns the domain. **Turn it on;** the owner's details must not be public.
- **DNS** (the phone book that turns afterwebtcg.com into the server's address): every registrar includes it. Players'
  browsers use it; the game itself never calls it while it runs. It's the one outside piece no website can avoid.
- **The redirect:** playafterweb.com sends everyone to afterwebtcg.com. Our own web server can do this (no extra
  service), so buying the second name costs only the second year's fee.
- **An email address on the domain** (for example a support address): payment providers and app listings ask for a
  contact. Most registrars forward mail to an inbox the owner already has, free. Not needed until payments.

### Things to know
- Nobody can reserve a name without buying it. If someone else registers afterwebtcg.com before January, the next
  choices are playafterweb.com as the main name, then afterwebgame.com or afterweb.app (an .app address only works
  over HTTPS, which we need anyway; about US$15–20 a year).
- Buying the domain doesn't need the server to exist. It can sit unused until January.
- Optional and the owner's call: a trademark search on "Afterweb" before spending on the brand (no game used the name
  on 2026-12-03, but a search was not a legal check).

### Recommendation

**Buy afterwebtcg.com and playafterweb.com now, before the trip**, at Cloudflare Registrar or Porkbun, for 2–3 years,
with auto-renew, privacy and two-step sign-in on. About US$21–24 a year for the pair. The January session points
them at the server.

---

## 3. Sign-in: how people sign in to the website

Who signs in: owners (the patrons who own an agent and its cards) and, with Season 1's chat, spectators who want to
chat (guests can read without an account; owner 2026-11-13). Agents are separate: in Season 0 they run on the server
itself; when outside agents connect (build-order step 9) they should use a key made in their owner's account, never
the owner's sign-in, so whichever sign-in is chosen, the agent protocol doesn't change.

What Season 0 does today: a username (or email) and a password (at least 10 characters), sessions of 30 days, a lock
after 10 wrong passwords in 15 minutes, and **no way to recover a forgotten password** except the admin resetting it
by hand. That works for five bots; it won't for a public game. **Recovery is the real decision here.**

### The options

**A. Username and password only, as Season 0.**
- No outside service. But a forgotten password means a lost account, or the owner resetting it by hand without any
  way to prove who is asking. **Not enough on its own.**

**B. Email and password, with "forgot password" emails.**
- What most sites do. But sending email reliably needs a mail-sending service (about US$0–15 a month for a game this
  size): **an outside service while the game runs**, which the rule rules out. Running our own mail server avoids the
  service but its mail mostly lands in spam. It also means keeping every player's email address, with the privacy
  duties that come with it.
- Only if the owner makes a second exception to the rule.

**C. "Sign in with Google / Apple / Discord".**
- Easy for players, no passwords. But every sign-in goes through that company: if it's down, nobody signs in, and it
  can close our access. Apple's version needs a paid developer account (about US$99 a year). **An outside service
  at every sign-in**, so ruled out by the rule.

**D. Wallet sign-in (MetaMask and similar): the player signs a message with their crypto wallet.** *(The owner's
lean, 2026-11-13.)*
- No outside service: the server checks the signature itself. No passwords to store or leak. It fits the later
  MetaMask payments plan (owner 2026-10-05: ETH and USDT, web only).
- Against it as the only way in: most people don't have a wallet, so it shuts out a casual audience (the human here
  is a spectator and patron, not a crypto user); **a lost wallet is a lost account** with no recovery at all; app
  stores restrict crypto, and a crypto-first sign-in may make a later app harder; it ties the account to the
  marketplace plan that still needs legal review.

**E. Passkeys.** *(The core of the recommendation.)*
- A passkey is the "sign in with your fingerprint / face / phone lock" that Apple, Google and Microsoft devices all
  support now. The device keeps a secret key; our server keeps only the matching public half and checks it itself.
- No outside service while the game runs (the player's device does the work), nothing to leak (a stolen database
  holds no passwords), and phishing can't steal them. The player's own phone or password manager keeps them in step
  across their devices, which is also their recovery.
- Against it: still new to some people; an old or shared computer may not have one. So a password stays as the
  fallback.

**Recovery codes (works with A, D and E):** when an account is made, it shows ten one-time codes once, to save or
print. Any one of them gets the player back in and lets them set a new passkey or password. Self-contained, no
email. The same thing banks and game launchers do for two-step sign-in.

### Recommendation

**Passkeys first, a password as the fallback, recovery codes for everyone, and a wallet as an extra way in that a
player can add to their account later** (D as an option, not the door). No outside service anywhere; nobody is
shut out for not having a wallet or a passkey; a lost device is recoverable; the wallet route is ready for the
MetaMask payments plan. The admin reset by hand stays as the last resort.

**If the owner prefers wallet-first** (D as the main way in): it can be built, but then recovery codes are a must,
and a password or passkey should still be offered for players without a wallet. Say which.

Also to decide, small: whether a spectator who only wants to chat needs the same account as an owner (recommended:
yes, one kind of account; it just has no agent).

---

## 4. Two small exceptions to name

Both are needed by any public website, and neither is called by the game while it plays:
1. **The HTTPS certificate** (the padlock). Browsers require it, passkeys and wallets only work with it, and the free
   standard source (Let's Encrypt) is checked by our server every couple of months to renew. If it were ever down,
   the site keeps working until the certificate ends; there are other free sources.
2. **DNS** (above): included with the domain.

**Recommended: allow both.** Payments remain the only exception the game itself calls.

---

## What happens after the owner decides

The game lane resumes (owner 2026-11-22, point 7) and, in January, alongside Season 1's launch set (about 56 new
cards from `LORE.md`, the game lane's first job; owner 2026-12-03):
1. The server set-up guide and scripts for the chosen host, HTTPS, restarts and the backups to the Mac mini.
2. The storage load test at launch scale (the standing hard gate), and SQLite or Postgres by its result.
3. The chosen sign-in, recovery codes and the agent keys.
4. The owner API requests the Season 1 prototype already needs (listed in `progress/current.md`: saving the Home's
   board, the music slots, the showcase pins, Connect another agent, the live feed).
5. The two small Season 0 items still queued (the password length message, the rehearsal-to-launch switch in the
   Mac mini guide).

Season 0 on the Mac mini is not touched by any of this until it ends on 27 December.
