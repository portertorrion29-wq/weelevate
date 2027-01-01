# COMPONENT — feed-autoplay-gate

**What:** A card the browser refuses to start says so, honestly. The gate guards one named shell for native `<video>` elements that carry autoplay intent (the `autoplay` attribute or `data-autoplay`) but sit paused in view — the failure the stall watch cannot see (it counts them paused-by-design) and the error gate cannot see (no error fires; the browser simply refused the start). For each such video actually in the viewport, the gate makes ONE honest start attempt, muted first (the starts-MUTED law): a resolved `play()` marks it `data-autoplay-state="started"`; a rejection marks it `data-autoplay-state="tap-needed"` and the status line says a tap is needed — never looped, never left looking broken. Videos paused without autoplay intent are the feed's own design — counted as PAUSED BY DESIGN and never forced. A 4-second tick re-counts everything from the DOM. Banked Dec 26, 2026, 23:34 MST (builder-capability-expansion-2h run).

**Files:** feed-autoplay-gate.html · feed-autoplay-gate.css (live rules in shared style.css).

**Honest limits:** playback inside another platform's iframe player cannot be started or inspected from the host page — iframe players are counted and reported as NOT MONITORED. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED AUTOPLAY GATE (prefix `fagate-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED AUTOPLAY GATE (prefix `libfagate-`, shell `libfagate-shell`, a one-card demo shell carrying the house's own verified native Lexus film with autoplay intent, muted).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified" — so the filter would still filter nothing), or the next platform in the live-feed rotation after Scoopz.
