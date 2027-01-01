# COMPONENT — feed-rate-guard

**What:** Footage plays at true speed, or the guard puts it back. The guard watches one named shell for native `<video>` elements whose `playbackRate` has drifted off 1.0 — slow-motion or fast-forward, however it got set. The house law is play-through: footage plays visible and uninterrupted at its real speed — no slow-mo, no speed-up, no cutaways. On a 4-second tick (and on any `ratechange` event) a drifted video is returned to exactly 1.0, marked `data-rate-state="corrected"`, and corrections are counted from the DOM. A new drift to a new wrong rate is a new episode and is corrected again; the same wrong rate is never fought in a loop. Videos already at 1.0 are counted AT TRUE SPEED and never touched. Banked Dec 27, 2026, 01:34 MST (builder-capability-expansion-2h run).

**Files:** feed-rate-guard.html · feed-rate-guard.css (live rules in shared style.css).

**Honest limits:** `playbackRate` inside another platform's iframe player cannot be read or set from the host page — iframe players are counted and reported as NOT MONITORED. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED RATE GUARD (prefix `frate-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED RATE GUARD (prefix `libfrate-`, shell `libfrate-shell`, a one-card demo shell carrying the house's own verified native Lexus film; the demo deliberately drifts its film to half speed on load so the guard's correction is visible and counted, and the demo note says so plainly).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified" — so the filter would still filter nothing), or the next platform in the live-feed rotation after Scoopz (Kick attempted this run: its public page fetch returned 0 followers and empty broadcast sections — numbers not verifiable from that fetch, so no Kick profile card shipped on unverified figures).
