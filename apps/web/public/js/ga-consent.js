/*
 * GA4 with Google Consent Mode v2, shared by every tool site (v2.1 2026-11-09: Reject also stops GA on the current page
 *   (ga-disable flag), focus returns to the last focused element when the banner opened on its own.
 *   v2 2026-11-09: banner first in tab order + focus when reopened,
 *   body padding so the banner never hides content, _ga cookies cleared on Reject, unknown country asks, data-nosnippet).
 * Usage (in <head>, before any other script):
 *   <script src="/js/ga-consent.js" data-ga="G-XXXXXXXXXX" defer></script>
 * Footer link to reopen the choice:  <button type="button" data-consent-open>Cookie settings</button>
 *
 * - Ads storage is always denied (the sites run no ads).
 * - Visitors in the EEA, UK and Switzerland, and visitors whose country is unknown, see a small banner; analytics stays denied until they accept.
 *   Everyone else is counted (analytics_storage granted) with no banner.
 * - Country comes from Cloudflare's own /cdn-cgi/trace (same origin, no third party). If it fails, the banner is shown.
 * - The choice is kept in localStorage ("ga-consent" = granted | denied), which is strictly necessary storage.
 * - gtag.js loads after the page has loaded and the browser is idle, so it does not slow the first paint.
 */
(function () {
  var me = document.currentScript;
  var ID = me && me.getAttribute('data-ga');
  if (!ID || !/^G-[A-Z0-9]{4,}$/.test(ID)) return;
  var KEY = 'ga-consent';
  var CONSENT_COUNTRIES = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' ');

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', wait_for_update: 1500 });
  gtag('js', new Date());
  gtag('config', ID, { anonymize_ip: true });

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function apply(v) { window['ga-disable-' + ID] = v !== 'granted'; gtag('consent', 'update', { analytics_storage: v === 'granted' ? 'granted' : 'denied' }); }

  var loaded = false;
  function loadTag() {
    if (loaded) return; loaded = true;
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
  }
  function whenIdle(fn) {
    var go = function () { (window.requestIdleCallback || function (f) { setTimeout(f, 1200); })(fn, { timeout: 4000 }); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }

  var bar, padBefore = null, barOpener = null;
  function css() {
    if (document.getElementById('gac-style')) return;
    var st = document.createElement('style'); st.id = 'gac-style';
    st.textContent = '.gac{position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;max-width:560px;margin:0 auto;background:#fff;color:#1f2933;border:1px solid #d6dbe1;border-radius:6px;box-shadow:0 8px 28px rgba(16,24,40,.18);padding:14px 16px;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}.gac p{margin:0 0 10px}.gac a{color:inherit;text-decoration:underline}.gac-b{display:flex;gap:8px}.gac button{flex:1 1 0;min-height:44px;border-radius:4px;border:1px solid #1f2933;font:600 15px system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;cursor:pointer;background:#fff;color:#1f2933}.gac button.gac-y{background:#1f2933;color:#fff}.gac button:focus-visible,.gac a:focus-visible{outline:3px solid #f2b705;outline-offset:2px}@media(max-width:480px){.gac{left:8px;right:8px;bottom:8px;padding:10px 12px;font-size:14px}.gac p{margin-bottom:8px}}@media(prefers-color-scheme:dark){.gac{background:#1f2933;color:#f1f3f5;border-color:#3d4a57}.gac button{background:#1f2933;color:#f1f3f5;border-color:#f1f3f5}.gac button.gac-y{background:#f1f3f5;color:#1f2933}}@media print{.gac{display:none}}';
    document.head.appendChild(st);
  }
  // Keep page content reachable above the banner (it is fixed to the bottom of the screen).
  function pad(on) {
    var b = document.body; if (!b) return;
    if (on && bar) { if (padBefore === null) padBefore = b.style.paddingBottom; b.style.paddingBottom = (bar.offsetHeight + 24) + 'px'; }
    else if (!on && padBefore !== null) { b.style.paddingBottom = padBefore; padBefore = null; }
  }
  function onResize() { if (bar) pad(true); }
  function close() { if (bar) { bar.remove(); bar = null; pad(false); window.removeEventListener('resize', onResize); } }
  // Remove Google Analytics cookies when a visitor withdraws consent.
  function clearGaCookies() {
    var host = location.hostname, parts = host.split('.'), doms = ['', host, '.' + host];
    if (parts.length > 2) doms.push('.' + parts.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      doms.forEach(function (d) { document.cookie = name + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : ''); });
    });
  }
  function choose(v) {
    var opener = barOpener, hadFocus = bar && bar.contains(document.activeElement);
    save(v); apply(v); close(); barOpener = null;
    if (v === 'granted') loadTag(); else clearGaCookies();
    if (opener && opener.focus) opener.focus();
    else if (hadFocus) { var m = document.querySelector('main') || document.body; if (!m.hasAttribute('tabindex')) m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
  }
  function show(opener) {
    if (opener) barOpener = opener;
    if (bar) { var f = bar.querySelector('.gac-n'); if (opener && f) f.focus(); return; }
    css();
    var link = document.querySelector('a[href$="/privacy-policy/"],a[href$="/privacy/"]');
    var policy = link ? link.getAttribute('href') : '/privacy-policy/';
    bar = document.createElement('div');
    bar.className = 'gac'; bar.id = 'gac';
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Cookie choice'); bar.setAttribute('data-nosnippet', '');
    bar.innerHTML = '<p id="gac-t">We use Google Analytics cookies to count visits and see which pages help. Nothing is used for ads. <a href="' + policy + '">Privacy policy</a></p><div class="gac-b"><button type="button" class="gac-n">Reject</button><button type="button" class="gac-y">Accept</button></div>';
    bar.querySelector('.gac-n').addEventListener('click', function () { choose('denied'); });
    bar.querySelector('.gac-y').addEventListener('click', function () { choose('granted'); });
    // First in the tab order, so keyboard and screen-reader users reach it before the page.
    document.body.insertBefore(bar, document.body.firstChild);
    pad(true); window.addEventListener('resize', onResize);
    // Move focus only when the visitor asked for the banner (Cookie settings); never steal focus on page load.
    if (opener) bar.querySelector('.gac-n').focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-consent-open]');
    if (t) { e.preventDefault(); show(t); }
  });

  var stored = read();
  if (stored) { apply(stored); if (stored === 'granted') whenIdle(loadTag); return; }

  whenIdle(function () {
    fetch('/cdn-cgi/trace', { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = /(?:^|\n)loc=([A-Z0-9]{2})/.exec(t);
      // Unknown (XX), Tor (T1) or missing country: ask, like EEA visitors.
      if (m && m[1] !== 'XX' && m[1] !== 'T1' && CONSENT_COUNTRIES.indexOf(m[1]) === -1) { apply('granted'); loadTag(); }
      else show();
    }).catch(function () { show(); });
  });
})();
