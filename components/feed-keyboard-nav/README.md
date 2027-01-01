# COMPONENT — feed-keyboard-nav

**What:** Keyboard travel across one named feed shell. NEXT / PREV buttons plus ArrowDown / ArrowUp / j / k keys move the visitor card-to-card inside the shell; cards are counted from the DOM at move time and the status line prints CARD X OF Y from that count. Keys are ignored while typing in a form field or editable element; scroll is smooth, or instant under prefers-reduced-motion; at the ends it stops and says so — nothing wraps. It plays, pauses, repairs and hides nothing, and never prints LIVE unverified. Banked Dec 27, 2026 (builder-capability-expansion-2h run, 19:34 MST).

**Files:** `feed-keyboard-nav.html` (tokenized snippet + nav script) · `feed-keyboard-nav.css` (reference extract — live rules are the `.feed-keyboard-nav*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and the `{{SHELL}}` id of the shell it travels.
2. The shell must be real house content already in the DOM — the nav travels what is there, it creates nothing.
3. The part saves nothing, sends nothing, stores nothing, and never prints LIVE unverified.

**Used by:** feed.html (working FEED instance, prefix `fkbnav-`, shell `feedShell`) and components.html (working LIBRARY instance, prefix `kbnav-`, demo shell `kbnav-demo` carrying two real house cards) — this run's live-feed capability gain: THE FEED can now be travelled by keyboard alone, card to card, with the position counted in the open. Banked and used in the same run, Dec 27, 2026.

**Meter note:** no gap closes — feed-keyboard-nav is a client-side navigation pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the next missing pattern in the library queue.
