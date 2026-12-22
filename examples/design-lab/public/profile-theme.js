// Theme before the first paint (app-foundation registry module `profile`). Registry-owned: do not
// edit in an application; `frontend-registry check` fails on any change. For an app with a dark
// look (ProfileProvider `themes`); index.html loads it in <head> before any stylesheet, as a file
// because a CSP without 'unsafe-inline' blocks inline scripts:
//
//   <meta name="theme-color" content="#f4f5f7" data-light="#f4f5f7" data-dark="#0d0e11" data-from="body" />
//   <script src="/profile-theme.js"></script>
//
// It sets <html data-theme="light|dark"> from the person's stored appearance (localStorage
// profile.theme, kept by profile.tsx: auto|light|dark; auto follows the system), so a dark app
// never flashes light. Without a stored choice a data-theme the page already carries
// (<html data-theme="dark"> in index.html: the app's default, "system" included) stays, and is
// kept in data-theme-default for profile.tsx; without either it follows the system.
//
// It is the one place that sets the inline color-scheme of <html>: from now on it keeps it in step
// with data-theme, whoever changes the attribute (profile.tsx, a kit page, a test), so native
// controls (scroll bars, pickers, autofill) follow the page. data-theme="system" resolves through
// prefers-color-scheme and follows the system live.
//
// Every <meta name="theme-color"> with data-light/data-dark follows the effective mode (the app's
// colours; a `media` attribute there is dropped, the choice may differ from the system's). With
// data-from="<selector>" (body for the page colour of the design module) the meta takes that
// element's computed background once the styles apply and whenever data-theme or data-brand on
// <html> change, so the status bar matches the page's token value (a run-time brand: set
// data-brand with it); data-light/data-dark stay the colours of the first paint.
//
// data-legacy-key on the script tag names an app's older key, read while profile.theme is not set
// yet; data-query-key names a URL parameter (?theme=dark: light|dark|auto|system) that overrides
// the stored choice for that page only (previews, screenshots, tests), never stored; it is kept in
// data-theme-forced, which profile.tsx honours once loaded.
//
// It also applies the person's radii and shadow from /settings (localStorage profile.shape and
// profile.elevation) as data-ds-shape-choice / data-ds-elevation-choice on <html> (F164).
(function () {
  var root = document.documentElement;
  var script = document.currentScript;
  var legacy = script && script.getAttribute('data-legacy-key');
  var queryKey = script && script.getAttribute('data-query-key');
  var media = null;

  function preference() {
    try {
      return localStorage.getItem('profile.theme') || (legacy && localStorage.getItem(legacy)) || '';
    } catch (e) {
      return ''; // storage blocked
    }
  }

  function fromQuery() {
    if (!queryKey) return '';
    try {
      var v = new URLSearchParams(location.search).get(queryKey) || '';
      return v === 'light' || v === 'dark' || v === 'system' || v === 'auto' ? v : '';
    } catch (e) {
      return '';
    }
  }

  function systemQuery() {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)');
    } catch (e) {
      return null;
    }
  }

  // The mode the page shows: data-theme with "system" resolved; anything else is light, as in the
  // design module's tokens.
  function effective() {
    var theme = root.getAttribute('data-theme');
    if (theme === 'system') {
      var mq = systemQuery();
      return mq && mq.matches ? 'dark' : 'light';
    }
    return theme === 'dark' ? 'dark' : 'light';
  }

  try {
    var preset = root.getAttribute('data-theme');
    if (preset === 'light' || preset === 'dark' || preset === 'system') root.setAttribute('data-theme-default', preset);
    else preset = '';
    var forced = fromQuery();
    // profile.tsx keeps an override from the address for the page instead of the stored choice
    if (forced) root.setAttribute('data-theme-forced', forced);
    var pref = forced || preference();
    var theme;
    if (pref === 'light' || pref === 'dark' || pref === 'system') theme = pref;
    else if (pref === '' && preset) theme = preset; // nothing stored: the page's default
    else {
      // auto, unknown or nothing: the system, written as light or dark because an app's own CSS
      // may know only [data-theme="dark"].
      var mq = systemQuery();
      theme = mq && mq.matches ? 'dark' : 'light';
    }
    root.setAttribute('data-theme', theme);
  } catch (e) {
    // Never break the page over its theme.
  }

  // The person's radii and shadow (F164, /settings "Darstellung"): localStorage profile.shape and
  // profile.elevation (per origin, so per app and device) as data-ds-shape-choice and
  // data-ds-elevation-choice, which the design tokens read over the brand's preset. Attributes, not
  // inline styles: nothing for a CSP to block, and set before the first paint (no flash, no shift).
  var LOOKS = { shape: ['sharp', 'medium', 'soft', 'round', 'rounder'], elevation: ['flat', 'raised', 'medium', 'deep', 'floating'] };
  for (var key in LOOKS) {
    try {
      var chosen = localStorage.getItem('profile.' + key);
      if (chosen && LOOKS[key].indexOf(chosen) >= 0) root.setAttribute('data-ds-' + key + '-choice', chosen);
    } catch (e) {
      // storage blocked: the brand's look
    }
  }

  // A computed colour as #rrggbb (theme-color takes no color-mix or oklch everywhere); '' when
  // transparent or unreadable.
  function hex(colour) {
    try {
      var canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      var ctx = canvas.getContext('2d');
      if (!ctx) return '';
      ctx.fillStyle = colour;
      ctx.fillRect(0, 0, 1, 1);
      var d = ctx.getImageData(0, 0, 1, 1).data;
      if (d[3] < 255) return '';
      return '#' + ((1 << 24) | (d[0] << 16) | (d[1] << 8) | d[2]).toString(16).slice(1);
    } catch (e) {
      return '';
    }
  }

  function paint() {
    var mode = effective();
    // `light only`: Safari's Adaptive Dark Mode may recolour a page that is merely `light`. Browsers
    // write the pair back in either order, so it is compared by its words.
    var now = root.style.colorScheme;
    if (mode === 'light') {
      if (!/\blight\b/.test(now) || !/\bonly\b/.test(now) || /\bdark\b/.test(now)) root.style.colorScheme = 'light only';
    } else if (now !== mode) root.style.colorScheme = mode;
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < metas.length; i++) {
      var colour = metas[i].getAttribute('data-' + mode);
      if (!colour) continue;
      var from = metas[i].getAttribute('data-from');
      if (from && typeof getComputedStyle === 'function') {
        try {
          var el = document.querySelector(from);
          var computed = el && hex(getComputedStyle(el).backgroundColor);
          if (computed) colour = computed;
        } catch (e) {
          // a bad selector: the attribute's colour
        }
      }
      if (metas[i].getAttribute('content') !== colour) metas[i].setAttribute('content', colour);
      metas[i].removeAttribute('media');
    }
  }

  // Light, dark or another brand is one change of the whole page. For its frame <html data-recolor>
  // switches off the colour transitions of buttons, chips and boxes (design: components.css), else
  // they fade behind a page that has already changed, each one a repaint per frame.
  var recolors = 0;
  function recolor() {
    if (typeof requestAnimationFrame !== 'function') return;
    var run = ++recolors;
    root.setAttribute('data-recolor', '');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { if (run === recolors) root.removeAttribute('data-recolor'); });
    });
  }

  // "system" follows the system live; light and dark do not listen.
  function listen() {
    var want = root.getAttribute('data-theme') === 'system' ? systemQuery() : null;
    if (want === media) return;
    if (media && media.removeEventListener) media.removeEventListener('change', follow);
    media = want;
    if (media && media.addEventListener) media.addEventListener('change', follow);
  }

  function follow() { recolor(); paint(); }

  try {
    paint();
    listen();
    if (typeof MutationObserver === 'function') {
      new MutationObserver(function () { recolor(); listen(); paint(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-brand'] });
    }
    // The styles apply after this script: once more for data-from.
    if (typeof addEventListener === 'function') {
      addEventListener('DOMContentLoaded', paint);
      addEventListener('load', paint);
    }
  } catch (e) {
    // The status bar keeps index.html's colour.
  }
})();
