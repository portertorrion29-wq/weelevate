# COMPONENT — feed-backup-retry

**What:** A dead card never stays dead in the river. The gate watches one named shell for media errors on native `<video>`, `<img>` and `<source>` elements. A card declaring a verified backup in `data-backup-src` gets ONE automatic swap to that backup (marked `data-retry-state="swapped"`); a card with no backup is marked `no-backup` and reported honestly; a backup that also fails is marked `backup-failed` and never looped. A MutationObserver covers cards added later. The status line counts everything from the DOM. Banked Dec 26, 2026, 19:34 MST (builder-capability-expansion-2h run).

**Files:** feed-backup-retry.html · feed-backup-retry.css (live rules in shared style.css).

**Honest limits:** errors inside another platform's iframe player cannot be seen or swapped from the host page — iframe players are counted and reported as NOT MONITORED. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED BACKUP RETRY (prefix `fretry-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED BACKUP RETRY (prefix `libfretry-`, shell `libfretry-shell`, a one-card demo shell carrying the house's own verified native Lexus film).

**Queued-next:** feed-status-filter the first run the registry carries a second status, or the next platform in the live-feed rotation after Scoopz.
