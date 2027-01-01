# COMPONENT — feed-refresh

**What:** A RE-PULL THE RIVER button for any surface carrying the house feed. On click it fetches the house's own `feed-data.json` with `cache:"no-store"`, counts the entries from the fetched file itself, prints the file's own `generated` date, and compares against the count fetched at page load. A failed fetch prints FAILED plainly and claims nothing. It swaps no card and invents no post — a moved count is reported as a count; the verified card swap stays the build → checkpoint → verify flow. It never prints LIVE unverified. Banked Dec 27, 2026 (builder-capability-expansion-2h run, 21:34 MST).

**Files:** `feed-refresh.html` (tokenized snippet + pull script) · `feed-refresh.css` (reference extract — live rules are the `.feed-refresh*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and point `{{DATAURL}}` at the house's real `feed-data.json`.
2. The data file must be the house's own verified feed file — the part reads it, it creates nothing.
3. The part saves nothing, stores nothing, and sends nothing beyond the one GET of that file.

**Used by:** feed.html (working FEED instance, prefix `frfsh-`) and components.html (working LIBRARY instance, prefix `lfrfsh-`) — this run's live-feed capability gain: any visitor can now re-pull the river's data file on demand and see the true entry count and its generated date, counted from the file itself. Banked and used in the same run, Dec 27, 2026.

**Meter note:** no gap closes — feed-refresh is a client-side re-pull pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the next missing pattern in the library queue.
