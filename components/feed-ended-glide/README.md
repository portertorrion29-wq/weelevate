# COMPONENT — feed-ended-glide

**What:** When a house film ends, the river glides on. The glide watches one named shell for native `<video>` elements. When a non-looping video reaches its natural end (the `ended` event — never a mid-footage cut), it marks it `data-ended-state="ended"`, counts it from the DOM, and glides the next card in the shell into view once (smooth scroll, instant for reduced-motion visitors). Looping videos are counted LOOPING BY DESIGN and never glide — a loop never fires `ended`. At the last card the status says END OF THIS SHELL plainly; nothing wraps silently. Banked Dec 27, 2026, 03:34 MST (builder-capability-expansion-2h run).

**Files:** feed-ended-glide.html · feed-ended-glide.css (live rules in shared style.css).

**Honest limits:** an iframe platform player's ended state cannot be read from the host page — iframe players are counted and reported as NOT MONITORED; their own documented end-glides stay theirs. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED ENDED GLIDE (prefix `fglide-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED ENDED GLIDE (prefix `libfglide-`, shell `libfglide-shell`, a one-card demo shell carrying the house's own verified native Lexus film without loop, so a full play-through ends and is counted in the open).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified" — so the filter would still filter nothing), or the next platform in the live-feed rotation after Scoopz (Kick retry — its last fetch returned unverifiable figures).
