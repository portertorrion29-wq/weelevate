# COMPONENT — feed-in-view-ledger

**What:** An honest ledger of what actually entered view in the river. The ledger watches one named shell with an `IntersectionObserver` (threshold 0.25) over every monitored element inside it — native `<video>` players, `<iframe>` platform players, and any element carrying `data-feed-card`. The first time an element enters view it is marked `data-in-view="seen"` and counted SEEN from the DOM; elements never yet in view count UNSEEN. The status line prints MONITORED / SEEN / UNSEEN counted live from the DOM. Re-scan runs on load and whenever the shell's children change, so new cards join the ledger. Banked Dec 27, 2026, 07:34 MST (builder-capability-expansion-2h run).

**Files:** feed-in-view-ledger.html · feed-in-view-ledger.css (live rules in shared style.css).

**Honest limits:** SEEN means entered the screen only — never watched, played through, or finished, and the ledger never claims otherwise. No IntersectionObserver in the visitor's browser means the ledger prints LEDGER UNAVAILABLE and claims nothing. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED IN-VIEW LEDGER (prefix `fview-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED IN-VIEW LEDGER (prefix `libfview-`, shell `libfview-shell`, a two-card demo shell carrying the house's own verified native Lexus film twice; scroll the demo cards into view and the SEEN count rises in the open).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified" — so the filter would still filter nothing), or the next platform in the live-feed rotation after Scoopz (Kick retry — its last fetch returned unverifiable figures).
