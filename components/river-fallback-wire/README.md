# COMPONENT — river-fallback-wire

**What:** The feed-fallback-swap, wired into the MAIN river. Reads feed-data.json once, maps each player entry's embedSrc to the entry, scans a named shell for facade iframes (the river ships its player cards as data-src facades the auto-feed engine activates on view) and guards every facade whose base URL (query stripped — the river adds autoplay/mute params the registry does not carry) matches a player entry carrying a verified sourceUrl; load/error listeners attach at wire time, before the engine activates the facade, so no load is missed and no already-playing player is timed (at bank time: 46 of 52 player entries, 241 registry entries total). The guard clock (12s) starts only when the iframe scrolls into view (IntersectionObserver, the live-on-arrival performance window) — load cancels it, error/timeout swaps the iframe in place for a door card linking the entry's own sourceUrl. A MutationObserver wires engine-added cards. The status line counts wired + swapped from the shell itself. Banked Dec 24, 2026, 01:34 MST (builder-capability-expansion-2h run) — the queued-next named by feed-fallback-swap.

**Files:** river-fallback-wire.html · river-fallback-wire.css (live rules in shared style.css).

**Honest limits:** a load event is wiring only, never a LIVE/playability claim; an iframe that never comes into view is never timed or swapped; never LIVE unverified; saves/sends nothing; no phone numbers. Distinct from feed-fallback-swap (standalone demo shelf) — this component guards the real river cards in place.

**Used by:** feed.html RIVER FALLBACK WIRE (prefix `frwire-`, shell `feedShell`) + components.html LIBRARY RIVER WIRE (prefix `libfrwire-`, shell `libfrwire-shell`, a one-card demo shell carrying the first verified player entry: youtube — 🌙 AFTER DARK (TEASER) — YOUTUBE SHORTS).

**Queued-next:** feed-status-filter the first run the registry carries a second status (still uniform 241/241 verified this run), or the next platform in the live-feed rotation after Scoopz.
