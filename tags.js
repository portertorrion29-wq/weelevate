/* LOW SQUAD — TAG LOADER (free pixel layer, installed Dec 26, 2026, Torrion's order: all three ad options, NO PAY)
   One loader for the free tracking tags so the site builds its visitor pool at $0.
   NO ad campaigns, audiences, or spend live here — tags only measure; spend is Torrion's tap only.

   A provider activates ONLY when its ID is filled in below. Empty ID = that provider
   is never loaded and makes zero network calls.
     META_PIXEL_ID  — Meta Pixel (dataset) ID, from Meta Events Manager (business "Dequan Pee").
     GOOGLE_TAG_ID  — GA4 measurement ID (G-...), from Google Analytics for low-squad-website.com.
   (Microsoft Clarity zx6bs6e7vm is separate — already installed sitewide in each page head since Dec 22, 2026.)

   Consent-safe defaults:
   - Google: Consent Mode v2 — ad/analytics storage DENIED by default before config.
   - Meta: pixel consent REVOKED right after init, so no events send until consent is granted.
   - Grant both later (e.g. from a consent banner) with: window.lsGrantTagConsent()
*/
(function () {
  "use strict";

  var META_PIXEL_ID = "1752002099847359";
  var GOOGLE_TAG_ID = "G-D68XQCEXY1";

  /* ---- Google tag (GA4) ---- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  if (!window.gtag) { window.gtag = gtag; }

  if (GOOGLE_TAG_ID) {
    gtag("consent", "default", {
      ad_storage: "denied",
      analytics_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      functionality_storage: "granted",
      security_storage: "granted"
    });
    var gs = document.createElement("script");
    gs.async = true;
    gs.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GOOGLE_TAG_ID);
    document.head.appendChild(gs);
    gtag("js", new Date());
    gtag("config", GOOGLE_TAG_ID, { anonymize_ip: true });
  }

  /* ---- Meta Pixel ---- */
  if (META_PIXEL_ID) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0";
      n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("consent", "revoke");
    window.fbq("init", META_PIXEL_ID);
    window.fbq("track", "PageView");
  }

  /* ---- Consent grant hook (for a future banner) ---- */
  window.lsGrantTagConsent = function () {
    if (GOOGLE_TAG_ID && window.gtag) {
      window.gtag("consent", "update", {
        ad_storage: "granted",
        analytics_storage: "granted",
        ad_user_data: "granted",
        ad_personalization: "granted"
      });
    }
    if (META_PIXEL_ID && window.fbq) { window.fbq("consent", "grant"); }
  };
})();
