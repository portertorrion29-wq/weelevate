# COMPONENT — cable-guide-freshness

**What:** The cable guide's own stale stamp. It fetches the house channel registry (`channel-registry.json`, same origin) and prints only what the registry itself carries: total entries, the count by the registry's own status words (playing / door / slate — anything else counted honestly as OTHER, never renamed or upgraded), and the registry's own `lastVerified` date with its age in days counted on the visitor's device. Banked Dec 24, 2026, 09:34 MST (builder-capability-expansion-2h run, queued-next Idea #4093 from the 05:34 run).

**Files:** cable-guide-freshness.html · cable-guide-freshness.css (live rules in shared style.css).

**Honest limits:** a registry entry is a banked route, not proof a remote player is alive right now; the part never claims a player is alive and never prints a live claim from a registry status; saves nothing, sends nothing off-origin; no phone numbers.

**Used by:** tv.html CABLE GUIDE FRESHNESS (prefix `cablefresh-`) + components.html LIBRARY CABLE GUIDE FRESHNESS (prefix `libcablefresh-`).

**Meter note:** no gap closes — client-side honest-state pattern over the registry already in the build. Remaining: live-domain native serving, server-side publish-from-the-board, server-side form inbox, DBMG-side built-in CDN.
