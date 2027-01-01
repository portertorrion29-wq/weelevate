# COMPONENT — skeleton-loader

**What:** Branded placeholder cards that hold a shelf's shape while its real cards arrive. The placeholders are clearly labelled PLACEHOLDER, carry no titles, counts, posters or doors, are `aria-hidden`, and are **removed from the DOM** when the shelf reveals — never left standing as fake content. The status line counts the real cards from the DOM itself after the reveal. Banked Dec 27, 2026 (builder-capability-expansion-2h run, 15:34 MST).

**Files:** `skeleton-loader.html` (tokenized snippet + reveal script) · `skeleton-loader.css` (reference extract — live rules are the `.skeleton-loader*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and a small `{{COUNT}}` of placeholder cards.
2. Put the shelf's REAL cards inside the `{{PREFIX}}real` div — real house doors/cards only, in the DOM from the start; the reveal hides nothing that was not already real.
3. Shimmer stops under `prefers-reduced-motion: reduce`.
4. The part saves nothing, sends nothing, stores nothing, and never prints LIVE unverified.

**Honest scope (printed on the part):** a loading shape only. A placeholder is not a post, a player, or a count, and this part never upgrades one into any of those.

**Used by:** components.html (working LIBRARY instance, prefix `skel-`) and feed.html (working FEED instance, prefix `fskel-`) — this run's live-feed capability gain: THE FEED's lead shelf now holds its shape with honest placeholders while its real cards arrive, instead of jumping or showing a dead card. Banked and used in the same run, Dec 27, 2026.

**Meter note:** no gap closes — skeleton-loader is a client-side loading pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the toast-note / back-to-top audit — if both already banked, the next missing pattern in the library README queue (check components/README.md first).
