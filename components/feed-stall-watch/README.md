# COMPONENT — feed-stall-watch

**What:** A frozen card never stays frozen in the river. The watch guards one named shell for stalls on native `<video>` elements — the failure the error gate cannot see, because no error fires and the picture just stops. A video that is not paused, not ended, and whose `currentTime` has not advanced for over 8 seconds gets ONE honest recovery (position kept, `load()` + `play()` called once, marked `data-stall-state="recovered"`). A second stall is marked `stalled-unrecovered` and never looped. Paused videos are the feed's own design — off-screen cards pause on purpose — so they are counted as PAUSED BY DESIGN and never touched. A 4-second tick re-counts everything from the DOM. Banked Dec 26, 2026, 21:34 MST (builder-capability-expansion-2h run).

**Files:** feed-stall-watch.html · feed-stall-watch.css (live rules in shared style.css).

**Honest limits:** playback inside another platform's iframe player cannot be seen or recovered from the host page — iframe players are counted and reported as NOT MONITORED. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED STALL WATCH (prefix `fstall-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED STALL WATCH (prefix `libfstall-`, shell `libfstall-shell`, a one-card demo shell carrying the house's own verified native Lexus film).

**Queued-next:** feed-status-filter the first run the registry carries a second status, or the next platform in the live-feed rotation after Scoopz.
