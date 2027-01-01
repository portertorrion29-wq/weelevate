# COMPONENT — feed-position

**What:** River position meter for one named feed shell. An IntersectionObserver watches the shell's cards (`[data-feed-card], section, article, .card`); as a card enters view the meter prints CARD X OF Y and the percent through the river — both counted from the cards themselves at move time — and a bar fills to the same percent. BACK TO THE TOP OF THE RIVER scrolls the first card back into view. No IntersectionObserver prints POSITION UNAVAILABLE and claims nothing. It plays, pauses, and repairs nothing, and never prints LIVE unverified. Banked Dec 28, 2026 (builder-capability-expansion-2h run, 01:34 MST).

**Files:** `feed-position.html` (tokenized snippet + observer script) · `feed-position.css` (reference extract — live rules are the `.feed-position*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and the `{{SHELL}}` id of the shell it measures.
2. The shell must be real house content already in the DOM — the meter measures what is there, it creates nothing.
3. The part saves nothing, sends nothing, stores nothing; a reload re-measures from the top.

**Used by:** feed.html (working FEED instance, prefix `fpos-`, shell `feedShell`) and components.html (working LIBRARY instance, prefix `lfpos-`, demo shell `fpos-demo` carrying two real house cards) — this run's live-feed capability gain: a visitor in THE FEED can now always see exactly how deep in the river they are, counted honestly from the cards on the page. Banked and used in the same run, Dec 28, 2026.

**Meter note:** no gap closes — feed-position is a client-side position pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the next missing pattern in the library queue.
