# SELF-UPDATE INVENTORY — low-squad-website.com
*Built under Torrion's order (Dec 25–26, 2026): "Make it to where everything can update without you."
Method: ~/workspace/custom-skills/agent_independent_self_updating/SKILL.md.
Inventory taken Dec 26, 2026 (MST), before the self-update engine build.*

## How to read this
Every leg that puts fresh content on a public surface is classified by what
ACTUALLY refreshes it today:
- **source-driven** — the visitor's browser reads the source directly (official embed / public API / realtime store). No intermediary run.
- **platform-native** — the platform's own automation (native scheduling, syndication, webhooks) does the refresh.
- **repo/host-scheduled** — a schedule outside the agent (GitHub Actions / host cron) writes a small data file the surface reads.
- **local process** — a self-restarting process on the house server writes/commits the change itself.
- **agent-dependent** — an agent cron, an agent session, or a manual publish. Counts as agent-dependent even when it runs often and reliably.

## The legs (starting state, Dec 26, 2026)

| # | Leg | What refreshes it today | Class |
|---|-----|------------------------|-------|
| 1 | Homepage feed river (index.html ← feed-data.json) | Crew/agent extraction writes feed-data.json; agent roof sync publishes it. Visitor side: auto-update.js polls it every 60s and prepends new cards; feed-engine.js re-reads every 10 min. The DATA only moves when the agent moves it. | agent-dependent |
| 2 | Feed page river (feed.html ← feed-data.json) | Same file, same writer as #1. feed-engine.js renders + 10-min refresh in the browser. | agent-dependent |
| 3 | Homepage live stage (spotlight) | Gate baked into live.html; the local auto-stage watcher (auto-stage-all.py, watchdog-supervised) verifies platform signals and commits/pushes gate flips itself ("AUTO-STAGE" commits). Spotlight polls the gate every 60s in the browser. | local process |
| 4 | Live page stage (live.html gate + player) | Same watcher, same gate. The watcher has restarted itself under the watchdog pack many times in the record (guard-pack restarts, Dec 23–24) and keeps flipping the gate with no agent session involved. | local process |
| 5 | live-status.json (public copy) | The local watcher writes this state file on the server every cycle (~30s), but the PUBLIC copy only moves when an agent roof sync carries it (last public copy: Dec 24, idle/null). No page reads it today. | agent-dependent |
| 6 | feed.json (YouTube RSS → JSON) | GitHub Actions workflow .github/workflows/update-feed.yml, hourly, fetches the LOW SQUAD Entertainment YouTube RSS and commits feed.json itself. BUT: no page on the site reads feed.json today — an orphan leg. | repo/host-scheduled |
| 7 | TV guide data (tv.html ← channel-registry.json) | Registry verified/extended by agent rounds (lastVerified 2026-12-23); guide HTML baked by agent publishes. | agent-dependent |
| 8 | TV guide channel players | Official YouTube live/embed players — the visitor's browser reads YouTube directly at play time. | source-driven |
| 9 | Music page platform embeds (music.html) | Official Spotify/YouTube embed players — visitor's browser reads the platform directly. | source-driven |
| 10 | Music page feed shelf (music.html ← feed-engine.js) | Same feed-data.json as #1. | agent-dependent |
| 11 | The Wall (wall.html) | Supabase project (wall_posts / wall_comments / wall_reactions / wall_rsvps) with a realtime channel ("wall-live"). The visitor's browser reads, writes and subscribes directly — new posts appear with no intermediary run. | source-driven |
| 12 | Podcast feed (podcast.xml) | Written by agent publish rounds (agent commits in git history). Podcast platforms pull it on their own schedules once published. | agent-dependent |
| 13 | Roku channel feed (lowsquad-channel-feed.json) | Written by agent rounds. | agent-dependent |
| 14 | Mirrors (Netlify, GitHub Pages, Neocities, Codeberg Pages, StaticHost, weelevate.web.app) | Static copies refreshed by agent pushes/uploads (last refresh wave Dec 23). Codeberg + StaticHost already stale (still to flip). | agent-dependent |
| 15 | Instagram live leg (live-status.json platforms.instagram + the stage gate) | Platform-pulled: the local auto-stage watcher's Instagram leg polls the connected Instagram connector (@dequanpee live_videos insights + Live Archive veto) on a 240s cadence; the arbiter carries platform=instagram (last priority — a door, never preempting a real player) and the gate's embedUrl becomes the live's door URL sentinel. Every stage surface (live.html, homepage spotlight, embed-live.html, auto-update.js, self-update chip) recognizes it and renders the honest takeover card — Instagram offers no off-app live player. Website-side wiring PUBLISHED Dec 26, 2026; the watcher leg was APPLIED Dec 26, 2026 (~19:23–19:34 MST) after the reliability repair closed — leg-instagram runs under the guard pack (240s cadence), live-status.json now carries platforms.instagram (first applied reading: offline, insights+archive both offline), and the stage surfaces' takeover card is armed and live-capable. | local process (platform-pulled source; leg APPLIED + verified) |

## Starting counts
- source-driven: **3** (legs 8, 9, 11)
- platform-native: **0**
- repo/host-scheduled: **1** (leg 6 — and it has no reader)
- local process: **2** (legs 3, 4)
- agent-dependent: **8** (legs 1, 2, 5, 7, 10, 12, 13, 14)
- **Total legs: 14 — agent-free: 6, agent-dependent: 8.**

## What this build does (Dec 26, 2026)
Adds a site-wide self-update engine (self-update.js + self-update.css) to
index.html, live.html, tv.html, feed.html, music.html and wall.html that runs
entirely in the VISITOR's browser — no agent involved at read time:
- Polls live-status.json every 30s, feed-data.json every 60s, feed.json every 5 min (cache-busted, no-store, timed out, with backoff after failures).
- Updates the DOM in place: latest-drops strips from feed-data.json, latest YouTube drops from feed.json (leg 6 gains its missing reader), and a per-page status chip.
- Every surface shows a visible "updated HH:MM:SS" stamp.
- Last-good law: a failed fetch changes nothing on the page; the segment is marked OFFLINE/STALE with the last-good time.
- Stale law: content past its threshold is labeled STALE, never LIVE. Stage LIVE is claimed only when live-status.json says mode=live with a named platform in state=live, the file's own timestamp is fresh (≤15 min), AND the live.html gate agrees (confirmed + embed). Platform null = NOT LIVE, always.
- Everything the engine adds is text/link cards — no autoplaying media is created, so the starts-MUTED law is untouched. The existing auto-update.js (feed merge + stage driver) and feed-engine.js keep their jobs; the engine is the site-wide layer around them.

## What this build does NOT change (named honestly)
The engine makes every covered surface self-refreshing and honest about
freshness, but the CONTENT of feed-data.json, podcast.xml,
lowsquad-channel-feed.json and channel-registry.json still originates from
agent rounds, and the mirrors still refresh by agent push. Those legs stay
agent-dependent until each gets its own outside-the-agent writer:
- **live-status.json (leg 5):** the local auto-stage watcher already commits its own gate flips to this repo; extending that same commit to include live-status.json moves this leg to local-process class. (Watcher code change — outside the website build; named here as the mover.)
- **feed-data.json (legs 1, 2, 10):** would move to repo-scheduled if a GitHub Actions job regenerated it from public sources (YouTube RSS is already pulled hourly for feed.json; the house feed carries more sources than RSS can rebuild, so a full move needs a source-by-source generator — proposed workflow covers the search index first, see below).
- **podcast.xml (leg 12) / lowsquad-channel-feed.json (leg 13):** would move to repo-scheduled with a repo-side generator script run by Actions from the site's own media folders; the generator does not exist yet.
- **channel-registry.json (leg 7):** verification is editorial (channels are probe-verified by the crew); no honest automatic writer exists today. The guide page now labels its registry date and staleness instead of pretending otherwise.
- **Mirrors (leg 14):** each mirror needs its own deploy path (e.g. a GitHub Actions deploy per mirror host). The main site advancing proves nothing about a mirror; each is checked separately.

## Proposed repo-scheduled extension (NOT pushed)
`update-house-data.yml.proposed` (in this build folder) — a GitHub Actions
workflow that regenerates search-index.json from the repo's own pages with
the existing build-search-index.py on a schedule and commits it, the same
pattern update-feed.yml already proves. It is NOT pushed from here: the
server git credential lacks the `workflow` scope and GitHub rejects
workflow-file pushes through it. It lands when a workflow-scoped route
(the GitHub web UI) places it under .github/workflows/.

## Build results (Dec 26, 2026, ~18:37 MST)
- Published: commit ed6ad17 on origin/main (Cloudflare Pages deploy verified public).
- Public evidence: self-update.js 200 at exactly 15,680 B with the engine present; self-update.css 200 at exactly 2,773 B; all six covered pages 200 with the engine wired (index 359,037 B · live 186,161 B · tv 166,422 B · feed 889,648 B · music 48,154 B · wall 24,219 B — real sizes, not the SPA fallback).
- Honesty case observed live: public live-status.json said mode=live / holder=kick while the public live.html gate said confirmed:false — under the engine's rule the chip reads NOT LIVE (no false LIVE). The gate later flipped to confirmed:true (Kick) by the watcher itself.
- No-agent advance proof: between two public reads ~80 seconds apart with no agent run in between, the local auto-stage watcher flipped the public gate and landed its own commit (0dd54cc) on top of the engine commit.
- Final counts: source-driven 3 · platform-native 0 · repo/host-scheduled 1 (now with a reader) · local process 2 · agent-dependent 8 — of 14 legs. The reader layer is fully self-updating; the 8 agent-dependent legs are content-origination legs, each with its mover named above. The estate is NOT called fully self-updating while they remain.
- Known wrinkle: the public live-status.json ages from its last publish; past 15 minutes the chip treats its signal as STALE and will not claim LIVE from it, even during a real live, until the watcher-commit extension (leg 5's mover) lands. The live.html gate remains the stage's source of truth meanwhile.

---

## FOLLOW-ON BUILD — Dec 26, 2026 evening (Torrion's clarification + escalation)

*Torrion: "Make it run off the website, but make it to where you can still edit it. You are still in the loop — but I want it to run on its own without you as well, if I don't have you." + "Make sure it doesn't wait on the setup step — if it waits on it, set it up yourself." + "I want the website to automatically update off of everything — platform, social media, everything that's already connected."*

Muse's edit access is unchanged (same repo, same roof-sync pipe). Per leg:

### Leg 5 — live-status.json: ✅ MOVED to local process
The watcher patch was APPLIED (not staged): `write_status` in
`~/workspace/rtmp-server/auto-stage-all.py` now also writes the repo
copy every cycle and self-commits it via the existing `git_push`
(throttle: every 600s, or on headline change after a 120s min gap).
Backup at `auto-stage-all.py.bak-pre-livestatus-2026-12-26`;
py_compile clean. The reliability repair's step-5 heartbeat stamp
(`os.utime(STATE)` every cycle — the monitor reads mtime) was landed
in the same edit, exactly as its plan specified. The guard pack's
code-staleness dog restarted the arbiter onto the new code itself
(01:57:30 UTC, new pid 30630 — the sanctioned path, no hand restart).
Proof of agent-free cycling: watcher-authored commits `a764d4e`
(01:57:37 UTC) and `43f62f9` (02:14:59 UTC) "AUTO-STAGE: live-status
sync"; the repo copy stamps fresh every cycle (02:16:02 at check,
mode=live / holder=kick — he was live on Kick). Public freshness is
now bounded by Cloudflare Pages deploy lag on those pushes
(observed ~15 min in this window), not by agent publishes; the
engine's 15-min STALE rule covers the gap honestly.

### Legs 1, 2, 10 — feed-data.json: generator LANDED + PROVEN; one his-hands step remains
`scripts/gen-feed-data.py` (in the repo, commit 3ca95df) rebuilds the
auto section from connected platform sources and preserves all 241
curated entries verbatim. It was run for real three times on Dec 26:
the public file now carries **281 entries — 30 YouTube player cards
(both channels' RSS) + 5 Bluesky + 5 Mastodon door cards + 241
curated** — verified at low-squad-website.com/feed-data.json.
Failure discipline proven live: a YouTube RSS failure and a Mastodon
SSL timeout each carried their last-good cards over; the run never
writes on total failure; reruns are byte-identical (no empty
commits). The every-2-hours workflow
(`update-feed-data.yml.proposed`) is written and staged in the repo.
**Remaining step (his hands, the only one):** place the workflow file
under `.github/workflows/` — both VM write routes lack GitHub's
`workflow` scope (git push rejected Dec 23; `gh api` PUT returned 404
Dec 26 while reads succeed). Routes: GitHub web UI in a signed-in
session, or `gh auth refresh -s workflow` — full steps in
WORKFLOW-LANDING.md. Until its first bot cycle is observed, these
legs stay agent-dependent in the count.

### Legs 12, 13 — podcast.xml + Roku feed: generator LANDED + PROVEN; same one step
`scripts/gen-podcast-feeds.py` (commit 3ca95df) preserves every
existing podcast item byte-identical and adds episodes ONLY from
`podcast/feed-manifest.json` (seeded empty — the generator never
invents metadata; the 3 unmanifested cinema files were reported
skipped, not added). Proven on a scratch copy: a manifest entry
produced a correct item (real byte length, ffprobe duration 1:47),
idempotent on rerun. Roku side: preserves existing videos by id,
adds feed-data natives only with real media + thumbnail + probed
duration (one entry, card-27, honestly skipped — no thumbnail).
Real run on the live tree: no changes (correct — nothing new to
publish). Workflow `update-podcast-feeds.yml.proposed` (push-triggered
on podcast/**, feed/** + daily) is staged; same workflow-scope step
as above is its only remaining setup.

### Leg 7 — channel-registry.json: editorial (confirmed, honest threshold)
Verification stays editorial — no honest automatic writer exists.
The site-side labeling is verified in self-update.js: registry
staleMs = 7 days; tv.html prints "registry verified 2026-12-23" and
crosses to STALE on Dec 30, 2026 if no crew verification lands first.
Class unchanged: agent-dependent (editorial).

### Leg 14 — mirrors: package automated; GitHub Pages landed + verified; per-mirror states
`scripts/build-mirror-package.py` rebuilds the trimmed package from
the current build with the Dec 23 wiring re-applied and verified
(gate reads → home, baked gates neutralized, __lsFixParent transplant,
MIRROR LIVE POLLER transplant, self-update.js URLs absolutized,
intro videos repointed home, media excluded, last-good rule for
wiring files). Package: 2,603 files / 101 MB, poster sha256
4588caa1… (approved).
- **GitHub Pages — ✅ refreshed + verified public:** pushed
  71f9c24 to portertorrion29-wq/lowsquad-mirror via the
  gh-authenticated route; Pages build "built"; public
  self-update.js 200 (16,523 B) and the homepage gate serves
  neutralized (confirmed:false).
- **StaticHost — follows the same repo;** its own pipeline had not
  flipped at check time (new file 404) — no separate deploy action
  exists from this box; re-check before printing it current.
- **Netlify — package zip rebuilt** (~/workspace/expansion-mirrors/
  lowsquad-trimmed.zip, 82.6 MB) and ready; the deploy route is the
  browser Drop under the 42's Netlify session (no CLI auth on this
  box) — a signed-in-browser step for the parent lane.
- **Neocities — stage files refreshed** (~/workspace/expansion-mirrors/
  neocities-stage/: index.html + live.html from the new package);
  no API key exists on this box, so the route is the dashboard
  upload in a signed-in browser — parent lane.
- **Codeberg — untouched, on purpose:** Torrion's delete +
  re-migrate decision is still pending; that is a deletion, his call.
- **weelevate.web.app (Firebase) — blocked on ownership:** the
  project belongs to Porter 29; the 42 can only deploy after the
  recovery adds it. Named, not faked.

### Platform source table (Dec 26 added scope — "update off of everything connected")
| Source | What flows | Path | State |
|---|---|---|---|
| YouTube RSS — LOW SQUAD Entertainment | newest videos → feed player cards | gen-feed-data.py | ✅ live in public feed-data.json |
| YouTube RSS — flagship @LOWSQUAD602 | newest videos → feed player cards | gen-feed-data.py | ✅ live (last-good carry-over proven) |
| Bluesky public API — @lowsquad.bsky.social | newest own posts → river door cards | gen-feed-data.py | ✅ live (5 cards public) |
| Mastodon public API — @lowsquad@mastodon.social | newest own posts → river door cards | gen-feed-data.py | ✅ live (5 cards public) |
| Twitch / Kick / Rumble / YouTube live status | stage state → live-status.json + gate | watcher (local process) | ✅ self-publishing (leg 5) |
| Supabase wall | posts/comments/reactions, realtime | visitor browser direct | ✅ source-driven (leg 11) |
| Spotify show | player embed (music.html) | visitor browser direct | ✅ source-driven (leg 9); episode STATS have no public source — not pulled, not faked |
| Podcast RSS (podcast.xml) | episodes → every podcast platform pulls on its own schedule | platform-native syndication once published | ✅ (leg 12; generator above keeps it current) |
| TikTok / Instagram / Facebook / YouTube counts, Twitch followers | — | no honest public source without account credentials/API keys | ✋ not pulled — the site prints crew-verified numbers only, labeled with their date |

### Updated counts (Dec 26, 2026, ~19:20 MST)
- source-driven: **3** (legs 8, 9, 11)
- platform-native: **0**
- repo/host-scheduled: **1** (leg 6, with readers)
- local process: **3** (legs 3, 4, **5 — moved this build**)
- agent-dependent: **7** (legs 1, 2, 7, 10, 12, 13, 14)
- Of the 7: legs 1/2/10 and 12/13 have landed, proven generators and
  wait on exactly one his-hands step (the workflow-scope placement,
  WORKFLOW-LANDING.md); leg 7 is editorial by nature; leg 14 is
  landed for GitHub Pages, pipeline-pending for StaticHost, and
  session-pending for Netlify/Neocities, decision-pending for
  Codeberg, ownership-pending for Firebase. The estate is still NOT
  called fully self-updating while those remain.

## Instagram live leg (leg 15) — added Dec 26, 2026, ~19:01 MST
Torrion's order: "Add the Instagram live feed as well to the website, just in case if we're live on there." Findings, all probed live the same evening while he was NOT live:
- **The connected Instagram connector has no live-status route.** instagram-cli exposes no live_media check; stories-tray carries no live flag (and never lists the account itself); the profile read has no live field; the public instagram.com/<user>/live/ page refuses unauthenticated reads (HTTP 403). Any claim of an "IG live API" would be invented.
- **The honest signal that exists:** the account's own `live_videos` insights list (a broadcast appears with published_at = its start; observed rows Dec 8 + Nov 29, 2026) plus the Live Archive veto (a broadcast lands in `own-archive --type live` when it ends, when the app's save-to-archive is on). The staged watcher leg fuses exactly those two: fresh unarchived live_video = live (single strength, streak-gated), archived = ended, anything unreadable = unknown. Not-live test through the staged code returned offline (newest row Dec 8, 2026 — long past the 3h hold).
- **Stage behavior when IG holds:** Instagram offers NO off-app player for a live, so the gate carries the live's door URL (https://www.instagram.com/dequanpee/live/) as its embedUrl sentinel and every stage surface branches on it: full-size takeover card, his real photo (assets/ceo-face-poster-v2.jpg), "🔴 LIVE ON INSTAGRAM", one tap straight into the live. Never an iframe, never a fake player. IG is LAST in the arbiter's carry order — it takes the stage only when it is the only confirmed live.
- **Coverage:** @dequanpee only. @lowsquadentertainment is NOT linked in the connector (Meta Accounts Center link is Torrion's tap) — the leg cannot see that account until it is linked.
- **Watcher state:** APPLIED Dec 26, 2026 (~19:23–19:34 MST), once the reliability repair closed (~/workspace/rtmp-server/reliability-fix-2026-12-26.md). Re-diff against the then-current files showed ONLY the Instagram changes (the live-status self-commit in write_status and the os.utime HEARTBEAT STAMP restamp verified intact in the applied code — nothing clobbered); patch applied clean, py_compile OK on all three files, selftest PASS on a copy (fused probe: instagram (False, 'single')). The guard pack started leg-instagram on its normal path and restarted the arbiter onto the new code; post-restart live-status.json carries platforms.instagram = offline (insights offline, archive offline — he was not live on IG), the stage stayed exactly as the playable legs decided (kick), and the leg's probe cycles measured ~241s apart (the 240s self-throttle holding). Full application record: ~/workspace/rtmp-server/instagram-leg-staged-2026-12-26.md.
- **Stream keys:** Torrion said "grab the stream key or whatever you need" — NOT taken. No IG stream key/RTMP credential was retrieved, held, stored or used; this leg is detection + featuring only, per his standing keys-are-his-hands-only law.

## SELF-IMPROVEMENT PASS (leg 16) — built Dec 26, 2026, ~20:04 MST order
Torrion's escalation: "Make it to where the website updates itself but also CHANGES itself too at the same time — better and better." The self-updating engine refreshes content; this pass is the self-CHANGING layer on top of it.

- **Engine:** `scripts/self-improve.py` (repo, stdlib only, bot identity like the other CI generators) + `self-improve.yml.proposed` (daily 12:47 UTC + workflow_dispatch, fetch-depth 0 for sitemap history) — the FOURTH workflow file in WORKFLOW-LANDING.md, landing through the same workflow-scope step as the other three. Until its first agent-free cycle is observed, this leg's class is **built, landing with the workflow files** (not counted in the class totals above).
- **One pass, in order, each improvement its OWN commit:** (a) antenna re-pin — guide pins (the CH 15–18 pattern) are checked against each channel's /live route; a stale pin is re-pinned only when the current live video verifies (oEmbed 200 + isLive + playableInEmbed), in channel-registry.json AND the baked embed URLs on the entry's placement pages; no live on = pin left standing, verdict logged, never faked. (b) dead-card swap — every YouTube ID in feed-data.json is oEmbed-probed; a dead card swaps only to a declared backupId whose video verifies alive; dead cards without a backup are flagged in improvement-proposals.md, never dropped. (c) number true-ups — recomputed from wired public sources (YouTube RSS ×2, podcast.xml, feed-data totals); the site has NO single numbers source (counts are hard-coded per page), so true-ups + stale locations go to improvement-proposals.md, never into page rewrites. (d) housekeeping — search-index.json regenerated (existing builder), sitemap.xml lastmod refreshed from per-file git history, mirror package rebuilt when its source paths exist. (e) changelog.json at repo root — one dated entry per pass with every check's verdict. (f) proposals, not actions — copy/layout/new-page/hard-coded-number changes are filed to improvement-proposals.md for crew review only.
- **Hard guards in the script:** never deletes a file or entry; no write over 24 MiB; outputs scanned before commit (banned grey-beanie hash 47b05e7e… aborts the change; a phone-number pattern not present in the file's previous version aborts the change); every network check fails safe (last-good stands, failure logged); idempotent — no change = no commit, the per-pass changelog entry being the one intentional exception.
- **PROVEN LOCALLY (scratch copy of the repo, Dec 26 evening):** the pass found and fixed a REAL stale pin — **CH 16 LiveNOW from FOX had rolled: dFS9zcQ2Rv4 → wD1SgNMa0I4**, re-pinned in the registry + index.html + tv.html as its own commit, and independently re-verified minutes later (the channel's /live canonical was wD1SgNMa0I4, isLive true, oEmbed 200). CH 15/17/18 pins checked and current. The sitemap step then refreshed exactly the 2 pages the re-pin touched (the chain works end to end). Dead-card scan: 41 unique real video IDs, 41 alive, 0 dead (an early version false-flagged the `videoseries`/`live_stream` resolver tokens — fixed: resolver tokens are never probed as videos; flags now group one proposal per dead video). Numbers: podcast.xml 68 items, feed-data 281 (40 auto + 241 curated) computed and filed as a crew proposal with the printed-claim locations (334 on 23 pages, 67 on 18, 68 on 56, others listed); YouTube RSS probes intermittently 503 from this network — the pass states no number it could not read. Housekeeping: search index regenerated + committed; mirror package rebuilt (2,614 files, 101.2 MB, approved poster sha256 4588caa1…). **Idempotency proven:** a repeat pass over the improved tree produced exactly one commit — the changelog entry "checked, nothing to change" — with the numbers proposal correctly NOT re-filed (dedupe is stable-content based, immune to RSS probe flakiness). Proof workspace: ~/workspace/self-improve-proof/ (scratch repo + run logs final1/final2/final4).
- **What cannot self-change honestly (named, filed as proposals or standing notes):** copy, layout and new pages (judgment — proposals only); number rewrites inside hard-coded pages (proposals only — no single numbers source exists for the engine to update); Spotify episode stats, YouTube subscriber counts, TikTok/Instagram/Facebook counts (no public source — crew-verified numbers only); channel-registry verification beyond the four antenna pins (editorial, leg 7); the mirror-package rebuild inside GitHub Actions (build-mirror-package.py starts from the previous package in ~/workspace/expansion-mirrors/, outside the repo — the Actions run logs the skip and files it once as a proposal; on the house box the step runs); Codeberg (Torrion's delete + re-migrate decision).
- **Minutes:** self-improve ≈ 4 min/day ≈ 120 min/mo → combined workflow set ≈ 1,970 of 2,000 free min/mo by the landing doc's accounting, with the update-house-data billing-floor flag and headroom levers recorded in WORKFLOW-LANDING.md.

## BRAND / DESIGN RULE (Torrion, 2026-12-26)
Brand is PERMANENT — never change: neon lime #9AFF2B, black/white/charcoal, LOW white + SQUAD lime wordmark, Top Dog, LOW SQUAD name/identity. DESIGN is the moving part: the site keeps updating its design to get better and better — layout, polish, detail refinement inside the brand, continuously. Any design pass that would alter brand elements is out of bounds; propose it to Torrion instead.


## PLAYER FAILOVER (leg 17) — built Dec 26, 2026, live same night
Torrion's order: "Make it to where our player connects it bro — make it to where we are connected no matter what." The stage player now SELF-HEALS in the visitor's browser; no agent, session, or cron is in the loop at read time.

- **Layer:** `player-failover.js` (25,006 B) riding live.html, index.html (homepage spotlight), embed-live.html, feed-embed.html — published Dec 26, 2026 as commit 42c4dec and verified serving on www.low-squad-website.com (script 200 at exact byte size; all four pages carry the reference).
- **Data:** on engine pages (live.html, index.html) it adds NO poller — it reads the self-update engine's shared snapshot (`LowSquadSelfUpdate.snapshot()`) and reacts to the `ls:selfupdate` event after every engine poll. On embed surfaces (no engine) it is the first and only live-status poller (30s, last-good on failure).
- **Chain:** confirmed live → the gate's verified embed first, then the other Big Four platforms live-status.json reports LIVE, in house order YouTube → Kick → Twitch → Rumble (embed URLs = the watcher's own PLAYERS map). An embed that errors or does not load within ~8s falls through to the next candidate on its own.
- **Fallback:** if no live source connects, the stage plays the newest iframe entry from feed-data.json, muted — the screen is never a dead/black player. The fallback retries the live chain every 2 minutes and the moment the live event changes, and swaps back to the live player automatically, no refresh.
- **Honest gating (leg 15's rules, unchanged):** LIVE is claimed only when live-status mode = "live", the holder's platform state = "live", the stamp is fresh (≤15 min), and the house gate agrees where gate data exists. While the fallback plays, the badge reads NOT LIVE and names what is actually playing. Instagram holds are never touched (no off-app player exists; the honest door card owns that stage).
- **Muted law:** every player this layer sets starts muted; sound only when the visitor unmutes inside the player.
- **Self-improve note:** the failover layer needs no generator or workflow — it is a static script whose inputs are the already-self-updating live-status.json and feed-data.json. If either file's schema changes, this layer's readers (confirmedLive / newestFeedEntry) must change in the same commit.

## LEG — GLOBAL FEED (added Dec 26, 2026, Torrion's blueprint)
- **What:** global-feed.json at site root — newest ~40 items across free public RSS, aggregated by OUR generator (no rss2json/Juicer/Elfsight/IFTTT/Zapier accounts — the generator + Actions cron is the house equivalent of those paid middlemen).
- **Generator:** scripts/gen_global_feed.py, invoked at the end of scripts/gen-feed-data.py on the update-feed-data.yml schedule (every 2 hours, cron '17 */2 * * *') + workflow_dispatch. Fault-tolerant per feed; last-good file stands if every feed fails.
- **Sources (verified live Dec 26, 2026):** BBC World News · Al Jazeera · NPR News · The Guardian World · NIDA (recovery science, .gov) · Utah DHHS News · Music Business Worldwide · Rolling Stone Music News · YouTube RSS — LOW SQUAD Entertainment (UCF9m8RDIhX7H3_TkrJj5FrA) · YouTube RSS — @LOWSQUAD602 (UCZ7SgzmMfkpfF0VJcV3oPxA). Excluded after verification attempts: SAMHSA RSS (403), Reddit subreddit RSS (blocked from our network), Midwest Safety (no channel ID in registry/site files).
- **Signal rules:** mute list drops spam patterns (crypto giveaway, airdrop, make money fast, celebrity-gossip bait…); include-bias keywords (recovery, peer support, addiction, housing, homelessness, music industry, Salt Lake City, Utah, LOW SQUAD…) guarantee signal items a seat before the cap fills; muted count printed every run and stored as mutedDropped.
- **Client:** unified-stream.js — LIVE WATCHER panel polls global-feed.json every 60s, newest 10, STALE tag when the file is >30 min old, keeps last good render on fetch failure; unified stream polls feed-data.json every 10 min and live-status.json every 30s.
- **Known gap:** the workflow's commit step still adds only feed-data.json from this box's token (no workflow scope) — the global-feed.json add-line is saved as workflow-global-feed.patch in home-base-build for the web-UI landing; until it lands, global-feed.json refreshes in-repo whenever a run commits (manual pushes carry it).

---

## WEBSITE-DOES-IT-ALL PASS — Dec 26, 2026, ~22:25 MST (Torrion's order: "everything I ask you to do every day, make sure the website can do it as well")

Full record: ~/workspace/low-squad-business/WEBSITE-DOES-IT-ALL-2026-12-26.md.

- **Counts:** original 14-leg basis — agent-free 6/14 → **12/14** (repo/host-scheduled 1→6: feed river ×2 + music shelf + podcast + Roku + feed.json; local process 2→3: live-status moved). Extended 23-leg basis (adds legs 15–23): source-driven 4 · platform-native 0 · repo/host-scheduled 8 · local process 4 · agent-dependent 7.
- **The four Dec-26 workflows are LIVE with schedules** (update-feed-data 2h · update-podcast-feeds 6h · update-house-data hourly · self-improve daily 12:47 UTC) — legs 1/2/10/12/13 moved to repo/host-scheduled; leg 16's first scheduled fire falls Dec 27 12:47 UTC (dispatch-proven).
- **Leg 18 — global feed:** gen_global_feed.py folded into the feed-data CI path (commit 2866b34); panel + unified stream committed (19cf752). Public proof PENDING at pass close: Cloudflare deploy queue lagging ~30+ min (global-feed.json still SPA-fallback at 05:18Z; /feed pre-panel). Repo-side writer cycles; panel last-good/STALE discipline covers the gap.
- **Watcher (legs 3/4/5/15):** now systemd (lowsquad-watcher, Restart=always, MemoryMax=600M verified loaded, in lowsquad-restore.sh). Its own AUTO-STAGE commits landed 05:14–05:15Z with no agent authoring; public live-status advanced live/kick → idle/null on its commits. Caveats: its git path was agent-repaired earlier tonight (stage-truth repair); NRestarts=0 — post-systemd self-restart armed, not yet observed.
- **Built this pass (commit 8a13201):** scripts/daily-post.py + state (website-first daily post to Bluesky + Mastodon; idempotent, state written only on API-confirmed posts; no-credential = logged skip, proven) with daily-post.yml.proposed staged; scripts/channel-health.py (repo twin) + first full sweep committed (185 probed · OK 58 · DEAD 86 · SKIP 41 — flaky-window caveat in the deliverable) with channel-health.yml.proposed staged (Mon/Thu). Both workflows await the web-UI landing lane + (for daily-post) two repo secrets — ONE bundled list in the deliverable §5.
- **Still agent-dependent (7):** registry verification (editorial, by design) · mirrors (per-mirror movers named) · daily posts beyond Bluesky/Mastodon (Meta token doesn't exist in hand) · channel-health until its workflow lands · live fan-out · Linktree · builder doors · plus numbers true-ups (no public source — proposals only). The estate is NOT called fully self-updating while these remain.
