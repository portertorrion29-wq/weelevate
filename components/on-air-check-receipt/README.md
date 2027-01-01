# COMPONENT — on-air-check-receipt

**What:** A runtime receipt of the auto-stage watcher's on-air check. The card fetches the watcher's own `live-status.json` (same-origin) and prints one row per Big Four platform (YouTube / Kick / Twitch / Rumble) exactly as the file states it — state, signal strength, signal count — plus the watcher's own "why" line and check time quoted from the file. Banked as Idea #3906; built builder-capability-expansion-2h round Dec 23, 2026 23:34 MST.

**Files:** on-air-check-receipt.html · on-air-check-receipt.css (live rules in shared style.css).

**Honest limits:** staging only — nothing to the live domain this round. The word LIVE prints for a platform ONLY when its state in the status file is exactly "live"; "offline" prints OFFLINE and anything else prints NOT CONFIRMED. If the status file cannot be read, the card prints CHECK UNAVAILABLE and claims nothing. Page-local; saves nothing; the only network read is the one status file. No phone numbers; poster is text-only brand art — no face image, banned grey-beanie asset not used.

**Used by:** live.html ON-AIR CHECK (prefix `onair-`) + components.html LIBRARY ON-AIR CHECK (prefix `libonair-`), poster atop both — staging instances only.

**Queued-next:** Idea #3926 Roof Sync True-Up Receipt Card, feed-status-filter on a second registry status, or the next platform in the live-feed rotation after Scoopz.
