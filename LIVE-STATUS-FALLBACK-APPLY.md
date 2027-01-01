# Live-status Cloudflare fallback — staged patch (DO NOT APPLY YET)

Staged Jan 1, 2027, with Torrion's Cloudflare residency build. The
Worker (`lowsquad-watcher`) is not deployed yet, so its URL does not
exist. When it lands, apply this patch — full steps live in
`~/workspace/rtmp-server/cloudflare-watcher/APPLY.md`.

## Files staged here (`.proposed` = patched copy, originals untouched)

| Staged file | Replaces | What changes |
|---|---|---|
| `self-update.js.proposed` | `self-update.js` | `pollStatus()` falls back to the Worker when the local `live-status.json` is >3 min old or fails to load. This one file covers **live.html and index.html** — neither page fetches the status file itself; both read it through this engine (plus player-failover). |
| `player-failover.js.proposed` | `player-failover.js` | The standalone (embed-surface) status poller uses the same fallback via a new `fetchStatus()`. Covers embed-live / feed-embed / portal surfaces. |
| `unified-stream.js.proposed` | `unified-stream.js` | `pullStatus()` falls back the same way. Covers feed / unified-stream surfaces. |
| `components/live-status-poll/live-status-poll.html.proposed` | `components/live-status-poll/live-status-poll.html` | The component's `check()` falls back to the Worker when the local file is >3 min old or unreadable, before judging. **The copy inlined inside `feed.html` needs the identical swap at apply time.** |

## Apply (once the Worker URL exists)

1. In each `.proposed` file, replace `__WATCHER_WORKER_URL__` with the
   real Worker base URL (e.g. `https://lowsquad-watcher.<subdomain>.workers.dev`
   or the custom domain `https://status.low-squad-website.com`) — no
   trailing slash.
2. Rename each `.proposed` over its original (never delete the
   originals' history — this is a rename in the same commit).
3. Apply the same `check()` swap to the inlined component in `feed.html`.
4. Publish through the normal repo sync, then re-publish the mirrors
   (Netlify / GitHub Pages / Neocities) so every surface runs the same
   patched readers. weelevate.web.app is frozen — it picks the patch up
   only when a Firebase session redeploys it.
5. Verify at the public door: pause nothing — just load live.html with
   the network panel open and confirm a stale local file triggers one
   Worker read and the chip/failover follow the fresher record.
