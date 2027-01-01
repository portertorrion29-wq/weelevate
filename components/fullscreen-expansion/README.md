# Fullscreen Expansion (Dec 27, 2026)

Torrion's order: "Expand all the videos on the cable videos, all the live feed
videos — make everything full screen. Full screen everything."

**What it does**
- Every player/embed renders EXPANDED: full container width, 16:9 cinematic
  (vertical shorts keep their native 9:16, sized up), instead of small cards.
- Every `<iframe>` on the site carries `allowfullscreen` + `fullscreen` in its
  `allow` list — the true fullscreen button works on every embed.
- Native feed videos without controls get a visible **⛶ FULL SCREEN** button
  (`fullscreen-expansion.js`); stage/broadcast videos keep their native
  controls, whose fullscreen button is built in.

**Files**
- `fullscreen-expansion.css` — reference extract. The LIVE rules are the
  "FULLSCREEN EXPANSION" block at the end of shared `style.css` — extend
  there, never fork per page.
- `fullscreen-expansion.js` — also copied to the build root and loaded by
  `feed.html` / `feed-embed.html`.

**Laws kept**
- Autoplay stays MUTED until the visitor unmutes. Footage plays visible and
  uninterrupted. No live-state logic touched — sizing/presentation only.
  Brand unchanged (#9AFF2B on black).
