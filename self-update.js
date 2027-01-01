/* =====================================================================
   LOW SQUAD — SELF-UPDATE ENGINE (built Dec 26, 2026)
   Torrion's order (Dec 25–26, 2026, repeated): "Make it to where
   everything can update without you" — the website updates ON ITS OWN.

   This is the site-wide extension of the house auto-update module
   (auto-update.js, imported Dec 22: 60s feed poll + gate-driven stage).
   auto-update.js and feed-engine.js keep their jobs (feed merge, river
   render, stage driver). This engine is the layer around them that
   runs on every covered page, entirely in the VISITOR's browser —
   no agent, no session, no cron is involved at read time:

   - Polls the house data files on sane intervals, cache-busted,
     no-store, with a fetch timeout and backoff after failures:
       live-status.json  every 30s   (watcher state, ~30s cycle)
       live.html gate    every 60s   (the public stage source of truth)
       feed-data.json    every 60s   (the house feed)
       feed.json         every 5 min (YouTube drops, GitHub Actions hourly)
       channel-registry.json every 10 min (only where a guide box exists)
   - Updates the DOM in place: latest-drops strips (feed-data), latest
     YouTube drops (feed.json — this gives the repo-scheduled leg its
     missing reader), the TV guide data line, and a status chip that
     rides every covered page.
   - Every surface shows a visible "updated HH:MM:SS" stamp.
   - LAST-GOOD LAW: a failed fetch changes nothing on the page. The
     segment is marked OFFLINE with its last-good time; polling backs
     off and the next normal cycle recovers the leg on its own.
   - STALE LAW: content past its threshold is labeled STALE — never
     LIVE. Stage LIVE is claimed ONLY when ALL of these agree:
       live-status.json mode = "live", holder names a platform, that
       platform's state = "live", the file's own "at" stamp is fresh
       (<= 15 min), AND the live.html gate is confirmed with an embed.
     Platform null = NOT LIVE, always. Unknown = NOT LIVE, always.
   - INSTAGRAM (Dec 26, 2026 — Torrion's order: catch an IG live too):
     holder "instagram" rides these same rules unchanged. Instagram
     offers no off-app live player, so the gate's embedUrl for this
     platform is the live's door URL sentinel
     (https://www.instagram.com/dequanpee/live/) — it satisfies the
     gate-agreement check above, and every stage surface (live.html,
     the homepage spotlight, embed-live.html, auto-update.js) branches
     on that exact URL and renders the honest takeover card (his real
     photo + one-tap door into the live), NEVER an iframe. The chip
     then reads "🔴 LIVE — INSTAGRAM" by the generic holder rule.
   - MUTED LAW: this engine creates no autoplaying media. Its strips
     are text/link cards only. Players stay owned by the existing
     house modules, which start muted.
   - No secrets, no write credentials, nothing but the house's own
     public data files are read.

   Inventory + class counts: SELF-UPDATE-INVENTORY.md
   ===================================================================== */
(function () {
  'use strict';
  if (window.__LSSelfUpdate) { return; }
  window.__LSSelfUpdate = 1;

  var MIN = 60 * 1000;
  var CFG = {
    status:   { url: 'live-status.json',      interval: 30 * 1000, staleMs: 15 * MIN },
    gate:     { url: 'live.html',             interval: 60 * 1000, staleMs: 5 * MIN },
    feed:     { url: 'feed-data.json',        interval: 60 * 1000, staleMs: 15 * MIN },
    yt:       { url: 'feed.json',             interval: 5 * MIN,   staleMs: 30 * MIN },
    registry: { url: 'channel-registry.json', interval: 10 * MIN,  staleMs: 7 * 24 * 60 * MIN }
  };
  var FETCH_TIMEOUT_MS = 12 * 1000;

  /* ---------------- utilities ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function busted(rawUrl) {
    var url = new URL(rawUrl, window.location.href);
    url.searchParams.set('_su', String(Date.now()));
    return url.toString();
  }
  function fetchIt(rawUrl, asText) {
    var controller = (typeof AbortController === 'function') ? new AbortController() : null;
    var tid = controller ? window.setTimeout(function () { controller.abort(); }, FETCH_TIMEOUT_MS) : null;
    return fetch(busted(rawUrl), {
      method: 'GET', cache: 'no-store',
      headers: { Accept: asText ? 'text/html' : 'application/json' },
      signal: controller ? controller.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return asText ? r.text() : r.json();
    }).then(function (v) {
      if (tid !== null) window.clearTimeout(tid);
      return v;
    }, function (e) {
      if (tid !== null) window.clearTimeout(tid);
      throw e;
    });
  }
  function fmtTime(d) {
    try { return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }); }
    catch (e) { return d.toTimeString().slice(0, 8); }
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || '');
    try { return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }); }
    catch (e) { return d.toDateString(); }
  }
  /* live-status.json "at" looks like "2026-12-27 01:27:33" (server clock).
     Parse it as a plain timestamp; freshness is judged with a wide,
     skew-tolerant window so a clock difference can never manufacture
     or erase a LIVE claim on its own — the gate must also agree. */
  function parseStamp(at) {
    if (!at || typeof at !== 'string') return null;
    var d = new Date(at.replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
  }

  /* ---------------- per-source state ---------------- */
  function newState() { return { lastOk: null, fails: 0, timer: null, busy: false }; }
  var S = { status: newState(), gate: newState(), feed: newState(), yt: newState(), registry: newState() };
  var lastStatus = null;   /* last good live-status.json payload */
  var lastGate = null;     /* last good parsed gate {confirmed, embedUrl} */
  var lastFeed = null;     /* last good feed-data.json payload */
  var lastYt = null;       /* last good feed.json payload */
  var lastRegistry = null; /* last good channel-registry.json payload */
  var anyOkAt = null;      /* last successful poll of any source */

  /* ---------------- status chip ---------------- */
  var chip = null, chipStage = null, chipFeed = null, chipYt = null, chipStamp = null;
  function buildChip() {
    chip = document.createElement('div');
    chip.id = 'ls-su-chip';
    chip.setAttribute('role', 'status');
    chip.innerHTML =
      '<span class="ls-su-brand">⟳ SELF-UPDATE</span>' +
      '<span class="ls-su-seg" data-seg="stage">STAGE: CHECKING…</span>' +
      '<span class="ls-su-seg" data-seg="feed">FEED: CHECKING…</span>' +
      '<span class="ls-su-seg" data-seg="yt">YOUTUBE: CHECKING…</span>' +
      '<span class="ls-su-stamp" data-seg="stamp">updated —</span>';
    document.body.appendChild(chip);
    chipStage = chip.querySelector('[data-seg="stage"]');
    chipFeed = chip.querySelector('[data-seg="feed"]');
    chipYt = chip.querySelector('[data-seg="yt"]');
    chipStamp = chip.querySelector('[data-seg="stamp"]');
  }
  function setSeg(el, text, cls) {
    if (!el) return;
    el.textContent = text;
    el.className = 'ls-su-seg ' + (cls || '');
  }
  function paintChip() {
    if (!chip) return;
    /* --- stage segment: the honesty rules live here --- */
    var stageText = 'STAGE: NOT LIVE', stageCls = '';
    if (!lastStatus) {
      stageText = S.status.lastOk ? 'STAGE: NOT LIVE' : 'STAGE: CHECKING…';
    } else {
      var holder = (typeof lastStatus.holder === 'string' && lastStatus.holder) ? lastStatus.holder : null;
      var plat = holder && lastStatus.platforms ? lastStatus.platforms[holder] : null;
      var stamp = parseStamp(lastStatus.at);
      var age = stamp ? (Date.now() - stamp.getTime()) : null;
      var stampFresh = age !== null && age <= CFG.status.staleMs && age >= -15 * MIN;
      var gateLive = !!(lastGate && lastGate.confirmed && lastGate.embedUrl);
      var sigLive = lastStatus.mode === 'live' && !!holder && !!plat && plat.state === 'live';
      if (sigLive && stampFresh && gateLive) {
        stageText = '🔴 LIVE — ' + holder.toUpperCase();
        stageCls = 'is-live';
      } else if (sigLive && !stampFresh) {
        stageText = 'STAGE: LAST SIGNAL STALE — NOT LIVE';
        stageCls = 'is-stale';
      } else if (sigLive && !gateLive) {
        stageText = 'STAGE: NOT LIVE';
      } else {
        stageText = 'STAGE: NOT LIVE';
      }
      if (S.status.fails > 0) { stageText += ' · FEED OFFLINE'; stageCls = 'is-stale'; }
    }
    setSeg(chipStage, stageText, stageCls);
    /* --- feed segment --- */
    if (lastFeed) {
      var n = (lastFeed.entries || []).length;
      if (S.feed.fails > 0) setSeg(chipFeed, 'FEED: LAST GOOD ' + fmtTime(S.feed.lastOk) + ' — OFFLINE', 'is-stale');
      else setSeg(chipFeed, 'FEED ✓ ' + n + ' DROPS', '');
    } else setSeg(chipFeed, 'FEED: CHECKING…', '');
    /* --- youtube segment --- */
    if (lastYt) {
      if (S.yt.fails > 0) setSeg(chipYt, 'YOUTUBE: LAST GOOD ' + fmtTime(S.yt.lastOk) + ' — OFFLINE', 'is-stale');
      else setSeg(chipYt, 'YOUTUBE ✓ HOURLY DROPS', '');
    } else setSeg(chipYt, 'YOUTUBE: CHECKING…', '');
    /* --- master stamp --- */
    if (anyOkAt) chipStamp.textContent = 'updated ' + fmtTime(anyOkAt);
    /* PLAYER FAILOVER (Dec 26, 2026): after every poll paints, hand
       the shared state to the failover layer — it reads snapshot()
       below and reacts to this event, so it needs no poller of its
       own on engine pages. */
    try { document.dispatchEvent(new CustomEvent('ls:selfupdate')); } catch (e) {}
  }

  /* ---------------- strips ---------------- */
  function stripShell(el, title, note) {
    el.classList.add('ls-su-strip');
    el.innerHTML = '<h2 class="ls-su-h">' + esc(title) + '</h2>' +
      '<p class="ls-su-note">' + esc(note) + '</p>' +
      '<div class="ls-su-list"></div>' +
      '<p class="ls-su-stamp">Waiting for first update…</p>';
    return { list: el.querySelector('.ls-su-list'), stamp: el.querySelector('.ls-su-stamp') };
  }
  var feedStrips = [], ytStrips = [], regBoxes = [];
  function collectStrips() {
    var f = document.querySelectorAll('[data-su-feed]');
    for (var i = 0; i < f.length; i++) feedStrips.push({ el: f[i], parts: stripShell(f[i], '⚡ LATEST DROPS — UPDATES ON ITS OWN', 'Pulled from the house feed by your browser — no reload, nothing waits on anybody.'), sig: '' });
    var y = document.querySelectorAll('[data-su-yt]');
    for (var j = 0; j < y.length; j++) ytStrips.push({ el: y[j], parts: stripShell(y[j], '📺 LATEST ON YOUTUBE — LOW SQUAD ENTERTAINMENT', 'Pulled hourly by GitHub Actions from the channel RSS, read straight by your browser.'), sig: '' });
    var r = document.querySelectorAll('[data-su-registry]');
    for (var k = 0; k < r.length; k++) {
      r[k].classList.add('ls-su-reg');
      r[k].innerHTML = '<p class="ls-su-regline">GUIDE DATA: CHECKING…</p>';
      regBoxes.push(r[k]);
    }
  }
  function paintFeedStrips() {
    if (!lastFeed || !feedStrips.length) return;
    var entries = (lastFeed.entries || []).slice(0, 5);
    var sig = entries.map(function (e) { return e.id; }).join('|');
    for (var i = 0; i < feedStrips.length; i++) {
      var st = feedStrips[i];
      if (st.sig !== sig) {
        st.sig = sig;
        st.parts.list.innerHTML = entries.map(function (e) {
          return '<a class="ls-su-card" href="feed.html#' + esc(e.id) + '">' +
            (e.badge ? '<span class="ls-su-badge">' + esc(e.badge) + '</span>' : '') +
            '<span class="ls-su-title">' + esc(e.title) + '</span>' +
            (e.sub ? '<span class="ls-su-sub">' + esc(e.sub) + '</span>' : '') + '</a>';
        }).join('');
      }
      st.parts.stamp.textContent = S.feed.fails > 0
        ? 'Last good ' + fmtTime(S.feed.lastOk) + ' — feed offline, showing last good.'
        : 'Updated ' + fmtTime(S.feed.lastOk) + ' · refreshes every 60 seconds on its own.';
      st.parts.stamp.className = 'ls-su-stamp' + (S.feed.fails > 0 ? ' is-stale' : '');
    }
  }
  function paintYtStrips() {
    if (!lastYt || !ytStrips.length) return;
    var entries = (lastYt.entries || []).slice(0, 4);
    var sig = entries.map(function (e) { return e.id; }).join('|');
    for (var i = 0; i < ytStrips.length; i++) {
      var st = ytStrips[i];
      if (st.sig !== sig) {
        st.sig = sig;
        st.parts.list.innerHTML = entries.map(function (e) {
          return '<a class="ls-su-card" href="' + esc(e.link || 'https://www.youtube.com/@lowsquadentertainment') + '" target="_blank" rel="noopener">' +
            '<span class="ls-su-title">' + esc(e.title) + '</span>' +
            (e.published ? '<span class="ls-su-sub">' + esc(fmtDate(e.published)) + '</span>' : '') + '</a>';
        }).join('');
      }
      st.parts.stamp.textContent = S.yt.fails > 0
        ? 'Last good ' + fmtTime(S.yt.lastOk) + ' — offline, showing last good.'
        : 'Updated ' + fmtTime(S.yt.lastOk) + ' · new videos land here within the hour, on their own.';
      st.parts.stamp.className = 'ls-su-stamp' + (S.yt.fails > 0 ? ' is-stale' : '');
    }
  }
  function paintRegistry() {
    if (!lastRegistry || !regBoxes.length) return;
    var lv = lastRegistry.lastVerified || '';
    var d = lv ? new Date(lv + 'T00:00:00') : null;
    var stale = !d || isNaN(d.getTime()) || (Date.now() - d.getTime() > CFG.registry.staleMs);
    var n = (lastRegistry.channels || []).length;
    var line = 'GUIDE DATA: ' + n + ' channels · registry verified ' + (lv || 'unknown') +
      (stale ? ' · STALE — reverification owed, players still official' : ' · current');
    for (var i = 0; i < regBoxes.length; i++) {
      regBoxes[i].innerHTML = '<p class="ls-su-regline' + (stale ? ' is-stale' : '') + '">' + esc(line) + '</p>';
    }
  }

  /* ---------------- poll machinery (backoff, last-good) ---------------- */
  function schedule(key, fn) {
    var st = S[key];
    if (st.timer !== null) window.clearTimeout(st.timer);
    var delay = CFG[key].interval * Math.min(Math.pow(2, st.fails), 4);
    st.timer = window.setTimeout(function () { run(key, fn); }, delay);
  }
  function run(key, fn) {
    var st = S[key];
    if (st.busy) { schedule(key, fn); return; }
    if (document.hidden) { st.timer = window.setTimeout(function () { run(key, fn); }, 5000); return; }
    st.busy = true;
    fn().then(function () {
      st.busy = false; st.fails = 0; st.lastOk = new Date();
      if (!anyOkAt || st.lastOk > anyOkAt) anyOkAt = st.lastOk;
      schedule(key, fn); paintChip();
    }, function () {
      st.busy = false; st.fails++;
      schedule(key, fn); paintChip();
    });
  }

  var GATE_RE = /var LOW_SQUAD_LIVE = \{\s*confirmed:\s*(true|false)\s*,\s*embedUrl:\s*"([^"]*)"\s*\};/;
  function pollStatus() {
    return fetchIt(CFG.status.url, false).then(function (d) { if (d && typeof d === 'object') lastStatus = d; });
  }
  function pollGate() {
    /* On live.html itself the baked gate is already in this document —
       but the published file is what changes, so read the file. */
    return fetchIt(CFG.gate.url, true).then(function (text) {
      var m = text && text.match(GATE_RE);
      if (m) lastGate = { confirmed: m[1] === 'true', embedUrl: m[2] || '' };
    });
  }
  function pollFeed() {
    return fetchIt(CFG.feed.url, false).then(function (d) {
      if (d && Array.isArray(d.entries)) { lastFeed = d; S.feed.lastOk = new Date(); paintFeedStrips(); }
    });
  }
  function pollYt() {
    return fetchIt(CFG.yt.url, false).then(function (d) {
      if (d && Array.isArray(d.entries)) { lastYt = d; S.yt.lastOk = new Date(); paintYtStrips(); }
    });
  }
  function pollRegistry() {
    return fetchIt(CFG.registry.url, false).then(function (d) {
      if (d && typeof d === 'object') { lastRegistry = d; S.registry.lastOk = new Date(); paintRegistry(); }
    });
  }

  function start() {
    buildChip();
    collectStrips();
    run('status', pollStatus);
    run('gate', pollGate);
    run('feed', pollFeed);
    run('yt', pollYt);
    if (regBoxes.length) run('registry', pollRegistry);
    paintChip();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.LowSquadSelfUpdate = { sources: CFG, state: S,
    /* Last-good payloads, shared read-only with the player failover
       layer (player-failover.js) so it reuses this engine's polls
       instead of running a second poller. */
    snapshot: function () { return { status: lastStatus, gate: lastGate, feed: lastFeed }; } };
})();
