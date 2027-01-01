/* =====================================================================
   LOW SQUAD — PLAYER FAILOVER (built Dec 26, 2026)
   Torrion's order (Dec 26, 2026): "Make it to where our player
   connects it bro — make it to where we are connected no matter what."

   The house live player must never sit dead. This layer rides the
   stage surfaces (live.html, the homepage spotlight in index.html,
   embed-live.html, feed-embed.html) and self-heals in the VISITOR's
   browser — no agent, no session, no cron at read time:

   - DATA: on pages that run the self-update engine (live.html,
     index.html) this layer adds NO network poller of its own — it
     reads the engine's shared snapshot (window.LowSquadSelfUpdate
     .snapshot()) and reacts to the engine's "ls:selfupdate" event,
     fired after every engine poll (live-status.json every 30s).
     On the embed surfaces (embed-live.html, feed-embed.html) the
     engine does not run, so this layer is the FIRST and only
     live-status poller there (30s, same fetch style as the engine).
   - CHAIN: when a live is confirmed, the stage tries the gate's
     verified embed first, then the other Big Four platforms that
     live-status.json reports LIVE, in house order
     YouTube → Kick → Twitch → Rumble (embed URLs are the watcher's
     own PLAYERS map). If an embed errors or does not load within
     ~8 seconds, the stage falls through to the next candidate on
     its own.
   - FALLBACK: if no live source connects, the stage plays the
     newest video from feed-data.json (muted autoplay) — the screen
     is never a dead/black player. The fallback RETRIES the live
     chain every 2 minutes and the moment the live event changes,
     and swaps back to the live player automatically, no refresh.
   - HONESTY (the self-update engine's gating rules, unchanged):
     LIVE is claimed only when live-status.json mode = "live", the
     holder's platform state = "live", the file's "at" stamp is
     fresh (<= 15 min), and — where gate data exists — the house
     gate agrees with an embed. While the fallback video plays, the
     stage badge reads NOT LIVE and names what is actually playing.
     Instagram holds are never touched: Instagram has no off-app
     player, the honest door card owns that stage.
   - MUTED LAW: every player this layer sets starts muted; sound
     only when the visitor unmutes inside the player itself.
   - NOT-LIVE stays the house intro slate's job: when nobody is
     live, this layer stands down and the intro keeps the stage,
     exactly as shipped.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__LSPlayerFailover) { return; }
  window.__LSPlayerFailover = 1;

  var ORDER = ['youtube', 'kick', 'twitch', 'rumble'];
  var IG_URL = 'https://www.instagram.com/dequanpee/live/';
  var LOAD_TIMEOUT_MS = 8 * 1000;
  var FALLBACK_RETRY_MS = 120 * 1000;
  var STALE_MS = 15 * 60 * 1000;
  /* The watcher's own player map (auto-stage-all.py PLAYERS) — the
     same URLs the house gate is baked from. Rumble has no template:
     its embed exists only as the gate's verified URL. */
  var EMBED = {
    youtube: 'https://www.youtube.com/embed/live_stream?channel=UCZ7SgzmMfkpfF0VJcV3oPxA',
    kick: 'https://player.kick.com/torrion29',
    twitch: 'https://player.twitch.tv/?channel=lowhancho&parent=www.low-squad-website.com&parent=low-squad-website.com&parent=lowsquad.netlify.app&parent=portertorrion29-wq.github.io&parent=lowsquad.statichost.page&parent=lowsquad.neocities.org&muted=true',
    rumble: null
  };

  /* ---------------- utilities (house style, cf. self-update.js) ---------------- */
  function qs(s) { return s ? document.querySelector(s) : null; }
  function busted(rawUrl) {
    var url = new URL(rawUrl, window.location.href);
    url.searchParams.set('_fo', String(Date.now()));
    return url.toString();
  }
  function fetchJson(rawUrl) {
    var controller = (typeof AbortController === 'function') ? new AbortController() : null;
    var tid = controller ? window.setTimeout(function () { controller.abort(); }, 12000) : null;
    return fetch(busted(rawUrl), { method: 'GET', cache: 'no-store', headers: { Accept: 'application/json' }, signal: controller ? controller.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (v) { if (tid !== null) window.clearTimeout(tid); return v; },
            function (e) { if (tid !== null) window.clearTimeout(tid); throw e; });
  }
  function parseStamp(at) {
    if (!at || typeof at !== 'string') return null;
    var d = new Date(at.replace(' ', 'T'));
    return isNaN(d.getTime()) ? null : d;
  }
  function platKey(url) {
    var u = String(url || '').toLowerCase();
    if (u.indexOf('instagram') !== -1) return 'instagram';
    if (u.indexOf('youtube') !== -1 || u.indexOf('youtu.be') !== -1) return 'youtube';
    if (u.indexOf('kick') !== -1) return 'kick';
    if (u.indexOf('twitch') !== -1) return 'twitch';
    if (u.indexOf('rumble') !== -1) return 'rumble';
    return '';
  }
  function withAuto(url, key) {
    if (!url) return url;
    var out = url, sep = out.indexOf('?') === -1 ? '?' : '&';
    function add(pair, probe) { if (out.indexOf(probe) === -1) { out += sep + pair; sep = '&'; } }
    if (key === 'kick') { add('autoplay=true', 'autoplay'); add('muted=true', 'muted'); }
    else if (key === 'twitch') {
      add('autoplay=true', 'autoplay'); add('muted=true', 'muted');
      var host = ''; try { host = window.location.hostname; } catch (e) {}
      if (host && out.indexOf('parent=' + host) === -1) add('parent=' + encodeURIComponent(host), '__never__');
    }
    else if (key === 'youtube') { add('autoplay=1', 'autoplay'); add('mute=1', 'mute='); add('playsinline=1', 'playsinline'); add('rel=0', 'rel='); }
    return out;
  }

  /* ---------------- shared data: engine snapshot or standalone polls ---------------- */
  var ownStatus = null, ownFeed = null;   /* standalone mode only */
  var standalone = false;
  function engine() {
    return (window.LowSquadSelfUpdate && typeof window.LowSquadSelfUpdate.snapshot === 'function')
      ? window.LowSquadSelfUpdate : null;
  }
  function statusNow() {
    var e = engine();
    if (e) { var s = e.snapshot(); return s ? s.status : null; }
    return ownStatus;
  }
  function gateNow() {
    var e = engine();
    if (e) { var s = e.snapshot(); if (s && s.gate) return s.gate; }
    if (window.LOW_SQUAD_LIVE) return { confirmed: !!window.LOW_SQUAD_LIVE.confirmed, embedUrl: window.LOW_SQUAD_LIVE.embedUrl || '' };
    return null;
  }
  function feedNow() {
    var e = engine();
    if (e) { var s = e.snapshot(); if (s && s.feed) return s.feed; }
    return ownFeed;
  }
  function newestFeedEntry() {
    var f = feedNow();
    if (!f || !Array.isArray(f.entries)) return null;
    for (var i = 0; i < f.entries.length; i++) {
      var en = f.entries[i];
      if (en && en.kind === 'iframe' && en.embedSrc) return en;
    }
    return null;
  }
  function confirmedLive(st) {
    if (!st) return { live: false, fresh: false, holder: null };
    var stamp = parseStamp(st.at);
    var age = stamp ? (Date.now() - stamp.getTime()) : null;
    var fresh = age !== null && age <= STALE_MS && age >= -STALE_MS;
    var holder = (typeof st.holder === 'string' && st.holder) ? st.holder : null;
    var plat = holder && st.platforms ? st.platforms[holder] : null;
    var live = !!(fresh && st.mode === 'live' && holder && plat && plat.state === 'live');
    if (live) {
      var g = gateNow();
      if (g && !(g.confirmed && g.embedUrl)) live = false; /* gate data exists and disagrees — claim nothing */
    }
    return { live: live, fresh: fresh, holder: holder };
  }

  /* ---------------- candidate chain ---------------- */
  function buildChain(firstUrl) {
    var list = [], seen = {};
    function add(url, key) {
      if (!url || url === IG_URL) return;
      var base = url.split('?')[0];
      if (seen[base]) return;
      seen[base] = 1;
      list.push({ url: withAuto(url, key || platKey(url)), key: key || platKey(url) });
    }
    if (firstUrl) add(firstUrl);
    var g = gateNow();
    if (g && g.confirmed && g.embedUrl) add(g.embedUrl);
    var st = statusNow();
    if (st && st.platforms) {
      var holder = (typeof st.holder === 'string') ? st.holder : null;
      if (holder && EMBED[holder] && st.platforms[holder] && st.platforms[holder].state === 'live') add(EMBED[holder], holder);
      for (var i = 0; i < ORDER.length; i++) {
        var p = ORDER[i];
        if (EMBED[p] && st.platforms[p] && st.platforms[p].state === 'live') add(EMBED[p], p);
      }
      /* mode says live but per-platform states lag: the holder's own
         player is a house source — try it ahead of the fallback. */
      if (holder && EMBED[holder] && st.mode === 'live') add(EMBED[holder], holder);
    }
    return list;
  }

  /* ---------------- ribbon + styles ---------------- */
  var styleDone = false;
  function injectStyle() {
    if (styleDone) return; styleDone = true;
    var st = document.createElement('style');
    st.textContent = '.ls-fo-ribbon{box-sizing:border-box;background:#050505;color:#9AFF2B;border:2px solid #9AFF2B;border-radius:10px;padding:8px 12px;margin:0 0 10px;font:700 12px/1.5 Arial,Helvetica,sans-serif;letter-spacing:.4px;text-align:center}';
    document.head.appendChild(st);
  }
  function makeRibbon(anchorEl) {
    injectStyle();
    var r = document.createElement('div');
    r.className = 'ls-fo-ribbon'; r.setAttribute('role', 'status'); r.hidden = true;
    if (anchorEl && anchorEl.parentNode) anchorEl.parentNode.insertBefore(r, anchorEl);
    return r;
  }

  /* =====================================================================
     SURFACE A — iframe stage pages: live.html, embed-live.html,
     feed-embed.html. The page's own gate sets the player; this layer
     watches it, falls through the chain in the SAME player, and
     releases the stage back to the page when the live ends.
     ===================================================================== */
  function startIframeSurface(S) {
    var player = qs(S.player), statusEl = qs(S.status), noteEl = qs(S.note);
    if (!player) return;
    var introVideo = qs(S.introVideo), introBox = qs(S.introBox), liveBox = qs(S.liveBox), igBox = qs(S.igBox);
    var noteInit = noteEl ? noteEl.textContent : null;
    var ribbon = makeRibbon(liveBox || player);

    var mode = 'idle';            /* idle | trying | liveok | fallback */
    var chain = [], idx = 0, ownSrc = '', armedUrl = '', loadTimer = null;
    var eventKey = '', lastChainAt = 0, notLiveEvals = 0, guardTimer = null;

    function setStatus(text, isLive) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.classList.toggle('live', !!isLive);
    }
    function setNote(t) { if (noteEl && t !== null) noteEl.textContent = t; }
    function showRibbon(t) { ribbon.textContent = t; ribbon.hidden = false; }
    function hideRibbon() { ribbon.hidden = true; }
    function showPlayer() {
      if (igBox) igBox.hidden = true;
      if (introBox) introBox.hidden = true;
      if (introVideo) { introVideo.hidden = true; try { introVideo.pause(); } catch (e) {} }
      if (liveBox) liveBox.hidden = false;
      player.hidden = false;
    }
    function showIntro() {
      player.hidden = true; player.removeAttribute('src');
      if (liveBox) liveBox.hidden = true;
      if (introBox) introBox.hidden = false;
      if (introVideo) { introVideo.hidden = false; try { introVideo.play(); } catch (e) {} }
    }
    function clearWatch() { if (loadTimer !== null) { window.clearTimeout(loadTimer); loadTimer = null; } armedUrl = ''; }
    function armWatch(url) {
      clearWatch(); armedUrl = url;
      loadTimer = window.setTimeout(function () { failCurrent(); }, LOAD_TIMEOUT_MS);
    }
    function setPlayer(url) {
      ownSrc = url;
      showPlayer();
      player.src = url;
      armWatch(url);
    }
    function startChain(key, firstUrl) {
      chain = buildChain(firstUrl || null);
      idx = 0; eventKey = key || eventKey; lastChainAt = Date.now();
      if (!chain.length) { enterFallback(); return; }
      mode = 'trying';
      setPlayer(chain[0].url);
    }
    function failCurrent() {
      clearWatch();
      idx++;
      if (idx < chain.length) { mode = 'trying'; setPlayer(chain[idx].url); }
      else enterFallback();
    }
    function enterFallback() {
      mode = 'fallback'; lastChainAt = Date.now();
      var en = newestFeedEntry();
      if (!en) {
        /* feed not in hand yet — fetch it on demand once, and hold
           the intro (a playing slate, never a dead screen) meanwhile */
        fetchJson('feed-data.json').then(function (d) {
          if (d && Array.isArray(d.entries)) { ownFeed = d; if (mode === 'fallback') enterFallback(); }
        }, function () {});
        showIntro(); setStatus(S.offText, false);
        return;
      }
      var url = withAuto(en.embedSrc, platKey(en.embedSrc) || 'youtube');
      ownSrc = url; showPlayer(); player.src = url;
      setStatus('▶ NOT LIVE — PLAYING THE LATEST DROP', false);
      setNote('The live could not connect in this window, so the newest LOW SQUAD drop is playing instead — muted, on its own. This stage keeps retrying the live and swaps back the moment it connects. Night Owl Sessions — live nightly, 9 PM CT.');
      showRibbon('⚡ STAGE AUTO-RECOVERY — THE LIVE COULD NOT CONNECT, SO THE NEWEST DROP IS PLAYING. THE STAGE NEVER SITS DEAD — IT KEEPS RETRYING THE LIVE.');
    }
    function onLoad() {
      if (mode !== 'trying' && mode !== 'liveok') return;
      var src = player.getAttribute('src') || '';
      if (!src || src !== armedUrl && src !== ownSrc) return;
      clearWatch();
      var wasFallback = (mode === 'fallback');
      mode = 'liveok';
      var key = platKey(src);
      var g = gateNow();
      var gateUrl = g && g.embedUrl ? g.embedUrl.split('?')[0] : null;
      if (!wasFallback && gateUrl && src.split('?')[0] === gateUrl) {
        hideRibbon(); /* the gate's own pick connected — page labels stand */
      } else if (!wasFallback) {
        setStatus('🔴 LIVE NOW — ON ' + (key ? key.toUpperCase() : 'THE HOUSE STAGE') + ' — STAGE AUTO-RECOVERED', true);
        showRibbon('⚡ STAGE AUTO-RECOVERY — THE FIRST DOOR DID NOT CONNECT, SO THE STAGE MOVED TO ' + (key ? key.toUpperCase() : 'ANOTHER DOOR') + '. SAME LIVE — STILL CONNECTED.');
      }
    }
    player.addEventListener('load', onLoad);
    player.addEventListener('error', function () { if (mode === 'trying') failCurrent(); });
    if (window.MutationObserver) {
      new MutationObserver(function () {
        var src = player.getAttribute('src') || '';
        if (src && platKey(src) === 'instagram') { clearWatch(); mode = 'idle'; return; }
        if (src && src !== ownSrc && /^https?:/i.test(src)) {
          /* the page's own gate set a (new) live player — watch it */
          chain = buildChain(src); idx = 0; mode = 'trying'; lastChainAt = Date.now();
          armWatch(src);
        } else if (!src) { clearWatch(); }
      }).observe(player, { attributes: true, attributeFilter: ['src'] });
    }
    function release(forIg) {
      mode = 'idle'; chain = []; idx = 0; ownSrc = ''; notLiveEvals = 0;
      clearWatch(); hideRibbon();
      if (forIg && igBox) {
        player.hidden = true; player.removeAttribute('src');
        if (liveBox) liveBox.hidden = true;
        if (introBox) introBox.hidden = true;
        if (introVideo) { introVideo.hidden = true; try { introVideo.pause(); } catch (e) {} }
        igBox.hidden = false;
      } else {
        showIntro(); setStatus(S.offText, false); setNote(noteInit);
      }
    }
    function evaluate() {
      var st = statusNow(); if (!st) return;
      var conf = confirmedLive(st);
      if (conf.holder === 'instagram' && conf.live) { if (mode !== 'idle') release(true); return; }
      if (conf.live) {
        notLiveEvals = 0;
        var key = conf.holder + '@' + (st.at || '');
        if (mode === 'idle') startChain(key);
        else if (mode === 'fallback' && (key !== eventKey || Date.now() - lastChainAt >= FALLBACK_RETRY_MS)) startChain(key);
        else if ((mode === 'trying' || mode === 'liveok') && eventKey && key !== eventKey) startChain(key);
        if (!eventKey) eventKey = key;
      } else if (conf.fresh) {
        if (mode === 'liveok') { notLiveEvals++; if (notLiveEvals >= 2) release(false); }
        else if (mode === 'trying' || mode === 'fallback') release(false);
      }
      /* stale/unreadable status: hold the current state, claim nothing new */
    }
    /* label guard: embed surfaces' own pollers repaint their LIVE
       label every cycle even while this layer owns the stage — while
       we own it, re-assert the honest label so a fallback or a
       recovered door is never mislabeled. */
    guardTimer = window.setInterval(function () {
      if (mode === 'fallback') setStatus('▶ NOT LIVE — PLAYING THE LATEST DROP', false);
      evaluate();
    }, 5000);
    evaluate();
    return { evaluate: evaluate };
  }

  /* =====================================================================
     SURFACE B — the homepage spotlight (index.html). The page's own
     script builds the spotlight iframe from the gate and re-polls the
     gate every 60s; this layer watches that iframe, falls through
     the chain inside the same frame box, and stands down when the
     page hides the spotlight.
     ===================================================================== */
  function startSpotlight() {
    var section = qs('#spotlight'), frame = qs('#spotlight-frame'), headline = qs('#spotlight-headline');
    if (!section || !frame || !headline) return;
    var ribbon = makeRibbon(frame);
    ribbon.style.margin = '0 0 10px';
    var mode = 'idle';
    var chain = [], idx = 0, ownFrame = null, armedUrl = '', loadTimer = null;
    var eventKey = '', lastChainAt = 0, notLiveEvals = 0;

    function clearWatch() { if (loadTimer !== null) { window.clearTimeout(loadTimer); loadTimer = null; } armedUrl = ''; }
    function armWatch(url, ifr) {
      clearWatch(); armedUrl = url;
      loadTimer = window.setTimeout(function () { failCurrent(); }, LOAD_TIMEOUT_MS);
    }
    function frameHtml(url) {
      return '<iframe src="' + url + '" style="position:absolute;inset:0;width:100%;height:100%;border:0" allow="autoplay; fullscreen" allowfullscreen title="LOW SQUAD LIVE — THE SPOTLIGHT"></iframe>';
    }
    function setFrame(url) {
      frame.innerHTML = frameHtml(url);
      ownFrame = frame.querySelector('iframe');
      if (ownFrame) {
        ownFrame.addEventListener('load', onLoad);
        ownFrame.addEventListener('error', function () { if (mode === 'trying') failCurrent(); });
      }
      armWatch(url, ownFrame);
    }
    function startChain(key, firstUrl) {
      chain = buildChain(firstUrl || null);
      idx = 0; eventKey = key || eventKey; lastChainAt = Date.now();
      if (!chain.length) { enterFallback(); return; }
      mode = 'trying';
      setFrame(chain[0].url);
    }
    function failCurrent() {
      clearWatch(); idx++;
      if (idx < chain.length) { mode = 'trying'; setFrame(chain[idx].url); }
      else enterFallback();
    }
    function enterFallback() {
      mode = 'fallback'; lastChainAt = Date.now();
      var en = newestFeedEntry();
      if (!en) {
        fetchJson('feed-data.json').then(function (d) {
          if (d && Array.isArray(d.entries)) { ownFeed = d; if (mode === 'fallback') enterFallback(); }
        }, function () {});
        return;
      }
      var url = withAuto(en.embedSrc, platKey(en.embedSrc) || 'youtube');
      frame.innerHTML = frameHtml(url);
      ownFrame = frame.querySelector('iframe');
      headline.textContent = '▶ NOT LIVE — PLAYING THE LATEST DROP — THE STAGE NEVER SITS DEAD';
      ribbon.textContent = '⚡ STAGE AUTO-RECOVERY — THE LIVE COULD NOT CONNECT, SO THE NEWEST DROP IS PLAYING. THE STAGE KEEPS RETRYING THE LIVE AND SWAPS BACK ON ITS OWN.';
      ribbon.hidden = false;
    }
    function onLoad() {
      if (mode !== 'trying') return;
      clearWatch(); mode = 'liveok';
      var src = armedUrl, key = platKey(src);
      var g = gateNow();
      var gateUrl = g && g.embedUrl ? g.embedUrl.split('?')[0] : null;
      if (gateUrl && src.split('?')[0] === gateUrl) { ribbon.hidden = true; }
      else {
        headline.textContent = '🔴 LIVE NOW — ON ' + (key ? key.toUpperCase() : 'THE HOUSE STAGE') + ' — THE SPOTLIGHT IS ON THE CEO';
        ribbon.textContent = '⚡ STAGE AUTO-RECOVERY — THE FIRST DOOR DID NOT CONNECT, SO THE STAGE MOVED TO ' + (key ? key.toUpperCase() : 'ANOTHER DOOR') + '. SAME LIVE — STILL CONNECTED.';
        ribbon.hidden = false;
      }
    }
    if (window.MutationObserver) {
      new MutationObserver(function () {
        var ifr = frame.querySelector('iframe');
        if (section.style.display === 'none') { mode = 'idle'; clearWatch(); return; }
        if (ifr && ifr !== ownFrame) {
          var src = ifr.getAttribute('src') || '';
          if (/^https?:/i.test(src) && src !== IG_URL) {
            ownFrame = ifr;
            ifr.addEventListener('load', onLoad);
            ifr.addEventListener('error', function () { if (mode === 'trying') failCurrent(); });
            chain = buildChain(src); idx = 0; mode = 'trying'; lastChainAt = Date.now();
            armWatch(src, ifr);
          }
        }
      }).observe(frame, { childList: true });
    }
    function evaluate() {
      var st = statusNow(); if (!st) return;
      var conf = confirmedLive(st);
      if (section.style.display === 'none') { mode = 'idle'; return; }
      if (conf.holder === 'instagram' && conf.live) { mode = 'idle'; clearWatch(); return; }
      if (conf.live) {
        notLiveEvals = 0;
        var key = conf.holder + '@' + (st.at || '');
        if (mode === 'fallback' && (key !== eventKey || Date.now() - lastChainAt >= FALLBACK_RETRY_MS)) startChain(key);
        else if (mode === 'idle') startChain(key);
        if (!eventKey) eventKey = key;
      } else if (conf.fresh && mode === 'fallback') {
        /* live ended while the fallback played — the page's own gate
           poll hides the spotlight within the minute; stand down */
        mode = 'idle'; clearWatch(); ribbon.hidden = true;
      }
    }
    window.setInterval(function () {
      if (mode === 'fallback') headline.textContent = '▶ NOT LIVE — PLAYING THE LATEST DROP — THE STAGE NEVER SITS DEAD';
      evaluate();
    }, 5000);
    evaluate();
    return { evaluate: evaluate };
  }

  /* ---------------- boot + data wiring ---------------- */
  function boot() {
    var api = null;
    if (qs('#live-player')) {
      api = startIframeSurface({ player: '#live-player', liveBox: '#live-stage', introBox: '#intro-stage', introVideo: '#intro-video', igBox: '#ig-stage', status: '#stage-status', note: null, offText: 'INTRO CARD UP — NOT LIVE RIGHT NOW' });
    } else if (qs('#lx-player')) {
      api = startIframeSurface({ player: '#lx-player', liveBox: null, introBox: null, introVideo: '#lx-intro', igBox: '#lx-ig', status: '#lx-status', note: '#lx-note', offText: 'INTRO PLAYING — NOT LIVE RIGHT NOW' });
    } else if (qs('#fx-stage-player')) {
      api = startIframeSurface({ player: '#fx-stage-player', liveBox: null, introBox: null, introVideo: '#fx-stage-intro', igBox: null, status: '#fx-stage-status', note: '#fx-stage-note', offText: 'INTRO PLAYING — NOT LIVE RIGHT NOW' });
    } else if (qs('#spotlight-frame')) {
      api = startSpotlight();
    }
    if (!api) return;
    window.LowSquadPlayerFailover = api;

    if (engine()) {
      /* engine pages: zero new network pollers — react to the
         engine's per-poll event, plus a slow local snapshot re-read */
      document.addEventListener('ls:selfupdate', function () { api.evaluate(); });
      window.setInterval(function () { api.evaluate(); }, 15000);
    } else {
      /* embed surfaces: the engine is absent, so this layer is the
         first and only live-status poller here (30s / 60s cadence,
         last-good on failure — the engine's own pattern) */
      standalone = true;
      var pollStatus = function () { fetchJson('live-status.json').then(function (d) { if (d && typeof d === 'object') { ownStatus = d; api.evaluate(); } }, function () {}); };
      var pollFeed = function () { fetchJson('feed-data.json').then(function (d) { if (d && Array.isArray(d.entries)) ownFeed = d; }, function () {}); };
      pollStatus(); pollFeed();
      window.setInterval(pollStatus, 30000);
      window.setInterval(pollFeed, 60000);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
