/* LOW SQUAD — UNIFIED STREAM + LIVE WATCHER (built Dec 26, 2026)
   One stream, every source: the house river (feed-data.json) and the
   global watcher feed (global-feed.json) merge into a single scroll
   with visitor-owned filters and sorting — no opaque algorithm.
   The LIVE WATCHER panel rides the same script: newest global items,
   re-polled every 60 seconds, with the house STALE law — a feed older
   than 30 minutes says STALE, a failed fetch keeps the last good
   render, and LIVE is printed only when live-status.json verifies it.
   Feedback is the visitor's own: react/bookmark state lives in their
   browser (localStorage) — no accounts, no invented counts, ever. */
(function(){
  'use strict';
  var GLOBAL_URL = 'global-feed.json', HOUSE_URL = 'feed-data.json', STATUS_URL = 'live-status.json';
  var GLOBAL_POLL_MS = 60 * 1000, HOUSE_POLL_MS = 10 * 60 * 1000;
  var STALE_MS = 30 * 60 * 1000, PAGE = 30;
  var REACT_KEY = 'ls-stream-react-v1', SAVE_KEY = 'ls-stream-save-v1';
  var IS_EMBED = /feed-embed/.test(location.pathname);

  function esc(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function loadSet(k){ try{ return new Set(JSON.parse(localStorage.getItem(k) || '[]')); }catch(e){ return new Set(); } }
  function saveSet(k, s){ try{ localStorage.setItem(k, JSON.stringify(Array.from(s))); }catch(e){} }
  function relTime(iso){
    if(!iso) return '';
    var t = Date.parse(iso); if(isNaN(t)) return '';
    var s = Math.max(0, (Date.now() - t) / 1000);
    if(s < 90) return 'just now';
    if(s < 3600) return Math.round(s / 60) + 'm ago';
    if(s < 86400) return Math.round(s / 3600) + 'h ago';
    return Math.round(s / 86400) + 'd ago';
  }
  function fetchJSON(url){
    return fetch(url + (url.indexOf('?') > -1 ? '&' : '?') + 'v=' + Date.now(), {cache:'no-store'})
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); });
  }

  var CSS = [
    '.ls-panel{background:#000;color:#fff;border:2px solid #9AFF2B;border-radius:14px;padding:16px;margin:14px 0;font-family:inherit}',
    '.ls-panel h3{margin:0 0 4px;font-size:1.15rem;letter-spacing:.02em}',
    '.ls-panel h3 .lw{color:#fff}.ls-panel h3 .sq{color:#9AFF2B}',
    '.ls-live-line{font-weight:800;margin:2px 0 10px}',
    '.ls-live-on{color:#ff5252}.ls-live-off{color:#9AFF2B}',
    '.ls-stale{display:inline-block;background:#3a2f00;color:#ffd94d;border:1px solid #ffd94d;border-radius:999px;padding:1px 9px;font-size:.72rem;font-weight:800;margin-left:8px;vertical-align:middle}',
    '.ls-gitem{display:block;padding:9px 0;border-bottom:1px solid #262626;text-decoration:none;color:#fff}',
    '.ls-gitem:last-child{border-bottom:none}',
    '.ls-gitem b{color:#fff;font-weight:700;line-height:1.3}',
    '.ls-gitem:hover b{color:#9AFF2B}',
    '.ls-gmeta{font-size:.75rem;color:#aaa;margin-top:2px}',
    '.ls-gmeta .src{color:#9AFF2B;font-weight:700}',
    '.ls-bar{position:sticky;top:0;z-index:60;background:#000;border:2px solid #9AFF2B;border-radius:12px;padding:8px;margin:14px 0 10px;display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}',
    '.ls-bar::-webkit-scrollbar{display:none}',
    '.ls-chip{flex:0 0 auto;min-height:44px;padding:8px 16px;border-radius:999px;border:2px solid #9AFF2B;background:#000;color:#fff;font-weight:800;cursor:pointer;font-size:.9rem}',
    '.ls-chip[aria-pressed="true"]{background:#9AFF2B;color:#000}',
    '.ls-sort{flex:0 0 auto;margin-left:auto;display:flex;gap:6px}',
    '.ls-card{background:#0a0a0a;border:1px solid #2c2c2c;border-radius:12px;padding:12px;margin:0 0 10px;color:#fff}',
    '.ls-card.is-pinned{border-color:#9AFF2B}',
    '.ls-badge{display:inline-block;font-size:.72rem;font-weight:800;color:#9AFF2B;letter-spacing:.03em;margin-bottom:6px}',
    '.ls-pin{color:#ffd94d;font-size:.72rem;font-weight:800;margin-left:8px}',
    '.ls-title{font-size:1.02rem;font-weight:800;line-height:1.3;margin:0 0 4px}',
    '.ls-title a{color:#fff;text-decoration:none}.ls-title a:hover{color:#9AFF2B}',
    '.ls-sub{color:#bbb;font-size:.88rem;line-height:1.45;margin:0 0 6px}',
    '.ls-meta{color:#888;font-size:.75rem;margin:0 0 8px}',
    '.ls-facade{position:relative;display:block;width:100%;aspect-ratio:16/9;background:#111;border-radius:10px;overflow:hidden;cursor:pointer;border:1px solid #222}',
    '.ls-facade img{width:100%;height:100%;object-fit:cover;display:block}',
    '.ls-facade .play{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:2.6rem;color:#9AFF2B;text-shadow:0 2px 12px #000}',
    '.ls-facade iframe{width:100%;height:100%;border:0;display:block}',
    '.ls-card video{width:100%;border-radius:10px;background:#000}',
    '.ls-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}',
    '.ls-btn{display:inline-block;min-height:40px;padding:8px 14px;border-radius:999px;background:#9AFF2B;color:#000;font-weight:800;text-decoration:none;border:0;cursor:pointer;font-size:.85rem}',
    '.ls-actions{display:flex;gap:8px;margin-top:10px;border-top:1px solid #222;padding-top:8px}',
    '.ls-act{min-height:40px;padding:6px 14px;border-radius:999px;border:2px solid #444;background:#000;color:#fff;cursor:pointer;font-weight:700;font-size:.85rem}',
    '.ls-act[aria-pressed="true"]{border-color:#9AFF2B;background:#16240a}',
    '.ls-more{display:block;width:100%;min-height:48px;margin:6px 0 16px;border-radius:12px;border:2px solid #9AFF2B;background:#000;color:#9AFF2B;font-weight:900;cursor:pointer;font-size:1rem}',
    '.ls-empty{color:#aaa;padding:18px 4px;text-align:center}',
    '@media (max-width:640px){.ls-sort{margin-left:0}}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  /* ---------------- state ---------------- */
  var reacts = loadSet(REACT_KEY), saves = loadSet(SAVE_KEY);
  var houseItems = [], globalItems = [], liveItem = null;
  var filter = 'all', sortMode = 'latest', shown = PAGE;
  var lastGlobal = null; /* last good global-feed.json payload */

  function houseDate(e){ return e.verified ? e.verified + 'T00:00:00Z' : ''; }
  function normalizeHouse(data){
    if(!data || !data.entries) return [];
    return data.entries.filter(function(e){ return e.surface === 'river' && e.status !== 'dead'; })
      .map(function(e){
        var cats = [];
        if(e.type === 'player' || e.type === 'native') cats.push('video'); else cats.push('posts');
        return { key:'h:' + e.id, kind:'house', e:e, cats:cats,
                 title:e.title || '', sub:e.sub || '', badge:e.badge || '',
                 date:houseDate(e), pinned:!!e.pinned,
                 link:(e.type === 'door' && e.buttons && e.buttons.length) ? e.buttons[0].href : (e.sourceUrl || '') };
      });
  }
  function normalizeGlobal(data){
    if(!data || !data.items) return [];
    return data.items.map(function(it){
      return { key:'g:' + it.link, kind:'global', it:it, cats:['global','posts'],
               title:it.title || '', sub:'', badge:'🌍 ' + (it.source || 'GLOBAL'),
               date:it.published || '', pinned:false, link:it.link || '', signal:!!it.signal };
    });
  }
  function normalizeLive(st){
    if(!st || st.mode !== 'live' || !st.holder) return null;
    var plat = st.platforms && st.platforms[st.holder];
    if(plat && plat.state && plat.state !== 'live') return null; /* never print LIVE unverified */
    var name = String(st.holder).toUpperCase();
    return { key:'live:stage', kind:'live', cats:['live','video'], pinned:true,
             title:'🔴 LIVE NOW — CEO LOW-KEY ON ' + name, sub:'Night Owl Sessions — the stage is live right now. Come look.',
             badge:'🔴 THE LIVE STAGE — ' + name, date:new Date().toISOString(), link:'live.html' };
  }

  /* ---------------- watcher panel ---------------- */
  var watcherEl = document.getElementById('ls-watcher-panel');
  function renderWatcher(){
    if(!watcherEl) return;
    var head = '<h3>🔴 <span class="lw">LIVE</span> <span class="sq">WATCHER</span> — GLOBAL UPDATES</h3>';
    var liveLine;
    if(liveItem){
      liveLine = '<p class="ls-live-line ls-live-on">🔴 LIVE NOW on ' + esc(String(liveItem.badge.split('—')[1] || '').trim()) + ' — <a href="live.html" style="color:#9AFF2B">WATCH THE STAGE →</a></p>';
    } else {
      liveLine = '<p class="ls-live-line ls-live-off">STAGE: NOT LIVE — Night Owl Sessions nightly, 9 PM CT</p>';
    }
    var body = '';
    if(lastGlobal && lastGlobal.items && lastGlobal.items.length){
      var age = Date.now() - Date.parse(lastGlobal.generated || '');
      var stale = !isNaN(age) && age > STALE_MS ? '<span class="ls-stale">STALE — LAST PULL ' + esc(relTime(lastGlobal.generated)) + '</span>' : '';
      body = '<p class="ls-gmeta" style="margin:0 0 4px">Newest across the world wires' + stale + '</p>' +
        lastGlobal.items.slice(0, 10).map(function(it){
          return '<a class="ls-gitem" href="' + esc(it.link) + '" target="_blank" rel="noopener"><b>' + esc(it.title) + '</b>' +
            '<div class="ls-gmeta"><span class="src">' + esc(it.source) + '</span> · ' + esc(relTime(it.published)) + (it.signal ? ' · 💚 SIGNAL' : '') + '</div></a>';
        }).join('');
    } else {
      body = '<p class="ls-gmeta">Loading global updates… if the wires stay quiet, the watcher keeps the last good pull here — never blank.</p>';
    }
    watcherEl.innerHTML = head + liveLine + body;
  }

  /* ---------------- unified stream ---------------- */
  var streamEl = document.getElementById('ls-unified-stream');
  function allItems(){
    var items = houseItems.concat(globalItems);
    if(liveItem) items.unshift(liveItem);
    return items;
  }
  function filtered(){
    var items = allItems();
    if(filter === 'saved') items = items.filter(function(i){ return saves.has(i.key); });
    else if(filter !== 'all') items = items.filter(function(i){ return i.cats.indexOf(filter) > -1; });
    items.sort(function(a, b){
      if(sortMode === 'pinned' && a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return String(b.date).localeCompare(String(a.date));
    });
    return items;
  }
  function actionsHTML(item){
    return '<div class="ls-actions">' +
      '<button type="button" class="ls-act" data-act="react" data-key="' + esc(item.key) + '" aria-pressed="' + reacts.has(item.key) + '">💚' + (reacts.has(item.key) ? ' LOVED' : '') + '</button>' +
      '<button type="button" class="ls-act" data-act="save" data-key="' + esc(item.key) + '" aria-pressed="' + saves.has(item.key) + '">🔖' + (saves.has(item.key) ? ' SAVED' : ' SAVE') + '</button>' +
      '<button type="button" class="ls-act" data-act="share" data-key="' + esc(item.key) + '">🔗 SHARE</button></div>';
  }
  function cardHTML(item){
    var pin = item.pinned ? '<span class="ls-pin">📌 PINNED</span>' : '';
    var head = '<span class="ls-badge">' + esc(item.badge) + '</span>' + pin;
    var meta = '<p class="ls-meta">' + esc(relTime(item.date)) + (item.kind === 'global' ? ' · GLOBAL WIRE' : '') + '</p>';
    var open = '<article class="ls-card' + (item.pinned ? ' is-pinned' : '') + '" data-key="' + esc(item.key) + '">';
    if(item.kind === 'live'){
      return open + head + '<p class="ls-title"><a href="live.html">🔴 ' + esc(item.title.replace(/^🔴\s*/, '')) + '</a></p>' +
        '<p class="ls-sub">' + esc(item.sub) + '</p>' + meta +
        '<div class="ls-btns"><a class="ls-btn" href="live.html">ENTER THE LIVE STAGE</a></div>' + actionsHTML(item) + '</article>';
    }
    if(item.kind === 'global'){
      return open + head + '<p class="ls-title"><a href="' + esc(item.link) + '" target="_blank" rel="noopener">' + esc(item.title) + '</a></p>' +
        meta + actionsHTML(item) + '</article>';
    }
    var e = item.e;
    if(e.type === 'player'){
      var facade;
      if(e.kind === 'tiktok'){
        facade = '<span class="ls-facade" data-open="' + esc(e.sourceUrl || '') + '" role="button" tabindex="0" aria-label="Open on TikTok: ' + esc(e.title) + '">' +
          (e.thumb ? '<img src="' + esc(e.thumb) + '" alt="" loading="lazy" decoding="async">' : '') + '<span class="play">▶</span></span>';
      } else {
        facade = '<span class="ls-facade" data-embed="' + esc(e.embedSrc || '') + '" role="button" tabindex="0" aria-label="Play: ' + esc(e.title) + '">' +
          (e.thumb ? '<img src="' + esc(e.thumb) + '" alt="" loading="lazy" decoding="async">' : '') + '<span class="play">▶</span></span>';
      }
      return open + head + facade + '<p class="ls-title" style="margin-top:8px">' + esc(e.title) + '</p>' +
        (e.sub ? '<p class="ls-sub">' + esc(e.sub) + '</p>' : '') + meta + actionsHTML(item) + '</article>';
    }
    if(e.type === 'native'){
      return open + head + '<video src="' + esc(e.src) + '" preload="none" playsinline muted controls poster="' + esc(e.poster || '') + '"></video>' +
        '<p class="ls-title" style="margin-top:8px">' + esc(e.title) + '</p>' +
        (e.sub ? '<p class="ls-sub">' + esc(e.sub) + '</p>' : '') + meta + actionsHTML(item) + '</article>';
    }
    /* door */
    var btns = (e.buttons || []).map(function(b){
      var ext = /^https?:\/\//.test(b.href);
      return '<a class="ls-btn" href="' + esc(b.href) + '"' + (ext || IS_EMBED ? ' target="_blank" rel="noopener"' : '') + '>' + esc(b.label) + '</a>';
    }).join('');
    return open + head + '<p class="ls-title">' + esc(e.doorTitle || e.title) + '</p>' +
      '<p class="ls-sub">' + esc(e.doorDesc || e.sub || '') + '</p>' +
      (e.doorStatus ? '<p class="ls-meta">' + esc(e.doorStatus) + '</p>' : '') + meta +
      (btns ? '<div class="ls-btns">' + btns + '</div>' : '') + actionsHTML(item) + '</article>';
  }
  function renderStream(){
    if(!streamEl) return;
    var items = filtered();
    var chips = [['all','All'],['video','Video'],['posts','Posts'],['live','Live'],['global','Global'],['saved','🔖 Saved']];
    var bar = '<div class="ls-bar" role="group" aria-label="Feed filters">' + chips.map(function(c){
      return '<button type="button" class="ls-chip" data-filter="' + c[0] + '" aria-pressed="' + (filter === c[0]) + '">' + c[1] + '</button>';
    }).join('') + '<span class="ls-sort">' +
      '<button type="button" class="ls-chip" data-sort="latest" aria-pressed="' + (sortMode === 'latest') + '">Latest</button>' +
      '<button type="button" class="ls-chip" data-sort="pinned" aria-pressed="' + (sortMode === 'pinned') + '">📌 Pinned / Top</button></span></div>';
    var head = '<div class="ls-panel" style="margin-bottom:10px"><h3>📡 <span class="lw">THE</span> <span class="sq">STREAM</span> — HOUSE + GLOBAL, ONE SCROLL</h3>' +
      '<p class="ls-gmeta" style="margin:0">Your order, your filters — Latest is pure time, Pinned / Top is the house\'s own pins first. No algorithm decides for you. 💚 and 🔖 live on your device only.</p></div>';
    var list = items.slice(0, shown).map(cardHTML).join('');
    if(!items.length){
      list = '<p class="ls-empty">' + (filter === 'live' ? 'Nothing live right now — Night Owl Sessions nightly, 9 PM CT. The stage lights up here the second it verifies.' :
        filter === 'saved' ? 'Nothing saved yet — tap 🔖 SAVE on any card and it waits for you here.' : 'Nothing in this lane right now.') + '</p>';
    }
    var more = items.length > shown ? '<button type="button" class="ls-more" data-more="1">SHOW MORE (' + (items.length - shown) + ' MORE)</button>' : '';
    streamEl.innerHTML = head + bar + list + more;
  }

  if(streamEl){
    streamEl.addEventListener('click', function(ev){
      var chip = ev.target.closest ? ev.target.closest('[data-filter],[data-sort],[data-more],[data-act]') : null;
      var facade = ev.target.closest ? ev.target.closest('.ls-facade') : null;
      if(facade && !chip){
        if(facade.getAttribute('data-open')){ window.open(facade.getAttribute('data-open'), '_blank', 'noopener'); return; }
        var src = facade.getAttribute('data-embed');
        if(src){
          var ifr = document.createElement('iframe');
          ifr.src = src; ifr.loading = 'lazy'; ifr.allowFullscreen = true;
          ifr.setAttribute('allow', 'accelerometer; encrypted-media; picture-in-picture; autoplay');
          ifr.title = 'LOW SQUAD player';
          facade.replaceWith(ifr);
        }
        return;
      }
      if(!chip) return;
      if(chip.hasAttribute('data-more')){ shown += PAGE; renderStream(); return; }
      if(chip.hasAttribute('data-filter')){ filter = chip.getAttribute('data-filter'); shown = PAGE; renderStream(); return; }
      if(chip.hasAttribute('data-sort')){ sortMode = chip.getAttribute('data-sort'); shown = PAGE; renderStream(); return; }
      if(chip.hasAttribute('data-act')){
        var key = chip.getAttribute('data-key'), act = chip.getAttribute('data-act');
        var item = allItems().filter(function(i){ return i.key === key; })[0];
        if(act === 'react'){
          reacts.has(key) ? reacts.delete(key) : reacts.add(key);
          saveSet(REACT_KEY, reacts); renderStream();
        } else if(act === 'save'){
          saves.has(key) ? saves.delete(key) : saves.add(key);
          saveSet(SAVE_KEY, saves); renderStream();
        } else if(act === 'share' && item){
          var url = item.link ? ( /^https?:\/\//.test(item.link) ? item.link : location.origin + location.pathname.replace(/[^/]*$/, '') + item.link ) : location.href;
          var payload = {title:'LOW SQUAD', text:item.title, url:url};
          if(navigator.share){ navigator.share(payload).catch(function(){}); }
          else if(navigator.clipboard){
            navigator.clipboard.writeText(url).then(function(){ chip.textContent = '✅ LINK COPIED'; setTimeout(renderStream, 1200); }).catch(function(){});
          }
        }
      }
    });
  }

  /* ---------------- polling ---------------- */
  function pullGlobal(){
    fetchJSON(GLOBAL_URL).then(function(d){
      lastGlobal = d; globalItems = normalizeGlobal(d);
      renderWatcher(); renderStream();
    }).catch(function(){ renderWatcher(); /* keep last good — never blank */ });
  }
  function pullStatus(){
    fetchJSON(STATUS_URL).then(function(st){
      liveItem = normalizeLive(st); renderWatcher(); renderStream();
    }).catch(function(){});
  }
  function pullHouse(){
    fetchJSON(HOUSE_URL).then(function(d){
      houseItems = normalizeHouse(d); renderStream();
    }).catch(function(){});
  }
  renderWatcher();
  pullGlobal(); pullStatus(); pullHouse();
  setInterval(pullGlobal, GLOBAL_POLL_MS);
  setInterval(pullStatus, 30 * 1000);
  setInterval(pullHouse, HOUSE_POLL_MS);
})();
