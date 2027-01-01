# COMPONENT — connection-status

**What:** An honest online/offline pill for feed surfaces. It reads the browser's own connection signal (`navigator.onLine` plus the `online`/`offline` events), paints ONLINE or OFFLINE from that signal only, and counts connection changes this visit from the events themselves — never typed in ahead of the build. Offline copy says plainly that new feed pulls pause while cards already on the page stay readable. Banked Dec 27, 2026 (builder-capability-expansion-2h run, 13:34 MST).

**Files:** `connection-status.html` (tokenized snippet + signal script) · `connection-status.css` (reference extract — live rules are the `.connection-status*` section in shared `style.css`).

**Usage:**
1. Paste the snippet, replace every `{{TOKEN}}`; give the instance its own `{{PREFIX}}` and a real house `{{DOOR_HREF}}`.
2. Copy may only state what the browser signal reports on the visitor's own device. Never write that the house server, a platform, or any live was reached or verified by this part.
3. The pill is a plain span, the status line is a `role="status"` live region, and the door is a real house link — no framework, no polling, no fetch.
4. The part saves nothing, sends nothing, stores nothing, and never prints LIVE unverified.

**Honest scope (printed on the part):** the browser connection signal only. `navigator.onLine` can report a connection that reaches nothing useful — this part never upgrades that into a server or live claim.

**Used by:** components.html (working LIBRARY instance, prefix `conn-`, door to feed.html) and feed.html (working FEED instance, prefix `fconn-`, door to live.html) — this run's live-feed capability gain: THE FEED now tells visitors honestly when their own connection drops and feed pulls pause, instead of leaving a stale river unexplained. Banked and used in the same run, Dec 27, 2026.

**Meter note:** no gap closes — connection-status is a client-side signal pattern. Remaining meter unchanged: (1) live-domain native serving, (2b) server-side publish-from-the-board, (3b) server-side form inbox, (4b) DBMG-side built-in CDN. Queued-next: the skeleton-loader component (branded placeholder cards that hold a shelf's shape while its real cards arrive, replaced — never left standing as fake content).
