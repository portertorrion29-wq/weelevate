# COMPONENT — feed-mute-sync

**What:** One sound on in the river, everything else muted. The sync watches one named shell for native `<video>` elements and enforces the house mute-first law (site-wide live-mirror + mute, Dec 23, 2026): the river starts MUTED, and at most ONE house video in the shell may carry sound at a time. When a video is unmuted (`volumechange` with `muted=false`), every OTHER video in the shell is muted at once; each enforced mute is marked `data-mute-sync="muted-by-sync"` and counted from the DOM. A video the visitor unmutes keeps its sound — the sync never fights the visitor's own tap, it only keeps the rest of the river quiet. Banked Dec 27, 2026, 05:34 MST (builder-capability-expansion-2h run).

**Files:** feed-mute-sync.html · feed-mute-sync.css (live rules in shared style.css).

**Honest limits:** an iframe platform player's mute state cannot be read or set from the host page — iframe players are counted and reported as NOT MONITORED; their own chrome owns their sound. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED MUTE SYNC (prefix `fmsync-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED MUTE SYNC (prefix `libfmsync-`, shell `libfmsync-shell`, a two-film demo shell carrying the house's own verified native Lexus film twice; a labeled test unmutes BOTH films on load and the sync keeps the first one's sound and mutes the second, counting the enforced mute in the open).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified" — so the filter would still filter nothing), or the next platform in the live-feed rotation after Scoopz (Kick retry — its last fetch returned unverifiable figures).
