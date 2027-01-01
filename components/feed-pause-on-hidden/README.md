# COMPONENT — feed-pause-on-hidden

**What:** The river rests when the tab hides. The gate listens for `visibilitychange` on one named shell: when the tab/window hides it pauses every playing native `<video>` in the shell and remembers exactly which ones were playing; when the visitor returns it resumes ONLY those remembered videos — a video the visitor paused themselves is never restarted. A MutationObserver keeps the status count true as the feed engine adds cards. The status line counts playing videos and iframe players from the shell itself. Banked Dec 24, 2026, 07:34 MST (builder-capability-expansion-2h run).

**Files:** feed-pause-on-hidden.html · feed-pause-on-hidden.css (live rules in shared style.css).

**Honest limits:** the gate cannot reach inside another platform's iframe player — iframe players are counted and reported as NOT CONTROLLED, never claimed paused/resumed. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED PAUSE GATE (prefix `fpause-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED PAUSE GATE (prefix `libfpause-`, shell `libfpause-shell`, a one-card demo shell carrying the house's own verified native Lexus film, feed/lexus-for-my-wife-2026-12-22.mp4).

**Queued-next:** feed-status-filter the first run the registry carries a second status (still uniform verified this run), or the next platform in the live-feed rotation after Scoopz.
