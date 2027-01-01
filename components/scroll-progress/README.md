# COMPONENT — scroll-progress

**What:** A branded progress bar that measures how far the reader has scrolled the page it runs on. The fill width and the status percentage come only from that page's own scroll geometry (`scrollY / (scrollHeight - innerHeight)`), measured live — never typed in, never estimated, never a house count. A BACK TO TOP button returns the reader to the top of the same page. Banked Dec 27, 2026 (website-upgrade-check-2h run, 15:34 MST).

**Files:** `scroll-progress.html` (tokenized snippet + measure script) · `scroll-progress.css` (reference extract — live rules are the `.scroll-progress*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}`.
2. The bar and status measure the host page itself; put it on long pages (THE FEED, long boards) where a reader benefits from knowing how far through the page they are.
3. The part saves nothing, sends nothing, stores nothing, and never prints LIVE unverified.
4. Bar transition stops under `prefers-reduced-motion: reduce`.

**Honest scope (printed on the part):** a reading-progress measure only. The percentage is the reader's own position on one page — not a completion claim about any shelf, catalog, or count.

**Used by:** components.html (working LIBRARY instance, prefix `scprog-`) and feed.html (working FEED instance, prefix `fscprog-`) — banked and used in the same run, Dec 27, 2026. This run's production piece under the never-idle law, and the scout-study port for the cycle: YouTube's December 2026 Creator Roundup (official YouTube Creators channel, Dec 11, 2026) pushed long-form watch completion and channel-page loops — a reader-side progress measure is the house's original, on-brand answer for its own long pages.

**Meter note:** no gap closes — scroll-progress is a client-side reading pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the last-updated stamp component (not yet banked at this run's check).
