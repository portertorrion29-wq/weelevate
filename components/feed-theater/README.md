# COMPONENT — feed-theater

**What:** Theater mode for one named feed shell. One button toggles the `feed-theater-on` class on the shell: the shell widens to the full page width and its cards grow; a second tap removes the class and restores the shipped layout exactly — nothing is deleted, moved, or reloaded. The status line prints THEATER ON / OFF from the class itself at tap time. It plays, pauses, and repairs nothing, and never prints LIVE unverified. Banked Dec 27, 2026 (builder-capability-expansion-2h run, 23:34 MST).

**Files:** `feed-theater.html` (tokenized snippet + toggle script) · `feed-theater.css` (reference extract — live rules are the `.feed-theater*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and the `{{SHELL}}` id of the shell it widens.
2. The shell must be real house content already in the DOM — theater widens what is there, it creates nothing.
3. The part saves nothing, sends nothing, stores nothing; a reload returns the shipped layout.

**Used by:** feed.html (working FEED instance, prefix `ftheater-`, shell `feedShell`) and components.html (working LIBRARY instance, prefix `lftheater-`, demo shell `ftheater-demo` carrying two real house cards) — this run's live-feed capability gain: THE FEED can now be widened to a full-width theater view in one tap, and restored in one tap. Banked and used in the same run, Dec 27, 2026.

**Meter note:** no gap closes — feed-theater is a client-side layout pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the next missing pattern in the library queue.
