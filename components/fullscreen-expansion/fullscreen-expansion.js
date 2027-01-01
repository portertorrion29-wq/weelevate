/* FULLSCREEN EXPANSION — Dec 27, 2026 (Torrion's order: "Full screen everything").
   Adds a visible ⛶ FULL SCREEN button to every native feed video (.feed-framebox video)
   that has no controls of its own, so the visitor can blow any feed video up to the
   whole screen. Sizing/presentation only — never touches mute, autoplay or live state. */
(function () {
  function goFull(el) {
    if (!el) return;
    var fn = el.requestFullscreen || el.webkitRequestFullscreen || el.webkitEnterFullscreen;
    if (fn) { try { fn.call(el); } catch (e) {} }
  }
  function wire() {
    var boxes = document.querySelectorAll('.feed-framebox');
    for (var i = 0; i < boxes.length; i++) {
      (function (box) {
        var v = box.querySelector('video');
        if (!v || v.hasAttribute('controls') || box.querySelector('.fs-btn')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'fs-btn';
        b.textContent = '⛶ FULL SCREEN';
        b.setAttribute('aria-label', 'Play this video full screen');
        b.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          goFull(v);
        });
        box.appendChild(b);
      })(boxes[i]);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
