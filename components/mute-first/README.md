# COMPONENT — mute-first

**What:** The Dec 23, 2026 site-wide live-mirror law as a reusable part — EVERYTHING STARTS MUTED; SOUND ONLY WHEN THE VISITOR PRESSES UNMUTE. The gate scans one named shell for native `<video>` elements and forces every one muted (property + attribute, playsinline set). Its single SOUND button unmutes ONLY the video most in view (IntersectionObserver, 0.5 threshold); all others stay muted, and as the visitor scrolls with sound on, the sound follows the in-view card. Pressing again re-mutes everything. A MutationObserver gates videos the feed engine adds later. The status line counts videos muted/unmuted and iframe players from the shell itself. Banked Dec 24, 2026, 03:34 MST (builder-capability-expansion-2h run).

**Files:** mute-first.html · mute-first.css (live rules in shared style.css).

**Honest limits:** the gate cannot reach inside another platform's iframe player — iframe players are counted and reported as NOT CONTROLLED; they arrive muted through their own documented autoplay parameters (e.g. YouTube `mute=1`) and the gate never claims otherwise. Never prints LIVE unverified; saves nothing, sends nothing; no phone numbers.

**Used by:** feed.html MUTE-FIRST SOUND GATE (prefix `mf-`, shell `feedShell` — the whole river) + components.html LIBRARY MUTE-FIRST (prefix `libmf-`, shell `libmf-shell`, a one-card demo shell carrying the house's own verified native Lexus film, feed/lexus-for-my-wife-2026-12-22.mp4).

**Queued-next:** feed-status-filter the first run the registry carries a second status (still uniform 241/241 verified this run), or Idea #4035/#4036 from the 03:21 builder-update queue.
