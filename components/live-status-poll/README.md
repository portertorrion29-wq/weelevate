# COMPONENT — live-status-poll

**What:** Poll a house live-status file and paint a guarded live pill. The component fetches one status URL (supplied by the page) every 30 seconds and prints LIVE only when the file itself is fresh (10 minutes or younger), its mode is `live`, the stage holder's platform state is `live`, and that live is dual-confirmed (strength `dual` or at least 2 live signals). A stale file, a failed read, or a single-signal live prints STATUS UNVERIFIED and claims no live; a current file with no dual-confirmed live prints NOT LIVE. Banked Dec 27, 2026, 11:34 MST (builder-capability-expansion-2h run).

**Files:** live-status-poll.html · live-status-poll.css (live rules in shared style.css).

**Honest limits:** This component reads a status file; it does not probe any platform itself and never upgrades an unknown to a live. Saves nothing; its only network read is the status file the page named. Never prints LIVE unverified; no phone numbers.

**Used by:** feed.html LIVE STATUS POLL (prefix `flive-`, URL `live-status.json`, door `live.html`) + components.html LIBRARY LIVE STATUS POLL (prefix `libflive-`, URL `live-status.json`, door `live.html`).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified"), or the next platform in the live-feed rotation after Scoopz.
