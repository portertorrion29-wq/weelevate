# COMPONENT — feed-pip-dock

**What:** Dock a playing house video in Picture-in-Picture. The component watches one named shell; its button docks the shell's currently playing native `<video>` (or the first house video if none is playing yet) into the browser's Picture-in-Picture window via the documented `requestPictureInPicture` route, so the visitor keeps watching while they scroll the rest of the house. A second tap while docked exits Picture-in-Picture. Platform players inside iframes are counted and reported NOT DOCKABLE — cross-origin players are never claimed dockable. Counts come from the DOM. Banked Dec 27, 2026, 09:34 MST (builder-capability-expansion-2h run).

**Files:** feed-pip-dock.html · feed-pip-dock.css (live rules in shared style.css).

**Honest limits:** No Picture-in-Picture support (or a video with PiP disabled) prints DOCK UNAVAILABLE and claims nothing; a rejected dock request is printed as failed, never as docked. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html FEED PIP DOCK (prefix `fpip-`, shell `feedShell` — the whole river) + components.html LIBRARY FEED PIP DOCK (prefix `libfpip-`, shell `libfpip-shell`, a demo shell carrying the house's own verified native Lexus film; play it, tap DOCK, and it follows you in Picture-in-Picture).

**Queued-next:** feed-status-filter the first run the registry carries a second status (checked this run: feed-data.json still uniform — 284 entries, all "verified" — so the filter would still filter nothing), or the next platform in the live-feed rotation after Scoopz.
