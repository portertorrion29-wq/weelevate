# COMPONENT — feed-health-pulse

**What:** An honest health count over one named feed shell. It counts — from the DOM itself, at check time — the cards, native videos, iframe players and images inside the shell, flags images that finished loading broken, and prints the counts plainly, with a RE-CHECK button. It repairs nothing, hides nothing, and upgrades nothing: a broken thing is reported, never dressed up, and no count is ever presented as a view, a play, or a live. Banked Dec 27, 2026 (builder-capability-expansion-2h run, 17:34 MST).

**Files:** `feed-health-pulse.html` (tokenized snippet + pulse script) · `feed-health-pulse.css` (reference extract — live rules are the `.feed-health-pulse*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and the `{{SHELL}}` id of the shell it watches.
2. The shell must be real house content already in the DOM — the pulse counts what is there, it creates nothing.
3. The part saves nothing, sends nothing, stores nothing, and never prints LIVE unverified.

**Used by:** feed.html (working FEED instance, prefix `fhpulse-`, shell `feedShell`) and components.html (working LIBRARY instance, prefix `hpulse-`, demo shell `hpulse-demo` carrying two real house cards) — this run's live-feed capability gain: THE FEED now carries its own visible health pulse, counted from the river itself, instead of a dead or broken card passing silently. Banked and used in the same run, Dec 27, 2026.

**Meter note:** no gap closes — feed-health-pulse is a client-side reporting pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the next missing pattern in the library queue.
