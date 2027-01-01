# low-wind-save-share-code — Idea #4036

Tokenized save-share code card for Elevation City Low Wind. Prefix token: {{PREFIX}}.
Reads/writes ONLY the player's own on-device record at localStorage key
lowsquad-low-wind-session-note-v1 (zones / broke / retest — the same record the
Low Wind session note on elevation-city.html saves). EXPORT encodes that record
as a LOWSQUAD-LOWWIND-1. code in the box; COPY uses the visitor's own clipboard;
IMPORT validates the code shape before writing the same key on that device;
CLEAR empties only the code box. Nothing uploaded, no account, no server, and
no leaderboard claimed — shared leaderboards stay 'next'.
Poster: assets/low-wind-save-share-poster-2026-12-24.png (Idea #4057, text-only, brand-true).
Instances: elevation-city.html (prefix lwshare-), components.html (prefix liblwshare-).
