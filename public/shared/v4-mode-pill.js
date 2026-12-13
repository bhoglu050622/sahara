/* Sahara v4 — Live/Demo mode pill from GET /api/v4/mode. Track C */
(function () {
  'use strict';

  var pollMs = 30000;
  var lastMode = '';

  function label(mode, lang) {
    if (lang === 'hi') return mode === 'live' ? 'लाइव' : 'डेमो';
    return mode === 'live' ? 'Live' : 'Demo';
  }

  function render(el, mode) {
    var lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
    el.className = 'mode-pill';
    el.dataset.mode = mode === 'live' ? 'live' : 'demo';
    el.textContent = label(mode, lang);
    el.setAttribute('aria-label', (lang === 'hi' ? 'चालू मोड: ' : 'Current mode: ') + label(mode, lang));
  }

  function paint(mode) {
    if (mode === lastMode) return;
    lastMode = mode;
    document.querySelectorAll('[data-sahara-mode-pill]').forEach(function (el) {
      render(el, mode);
    });
  }

  async function refresh() {
    try {
      var res = await fetch('/api/v4/mode', { credentials: 'same-origin', cache: 'no-store' });
      if (!res.ok) throw new Error('mode');
      var data = await res.json();
      paint(data.mode === 'live' ? 'live' : 'demo');
    } catch {
      paint('demo');
    }
  }

  function init() {
    refresh();
    setInterval(refresh, pollMs);
    document.addEventListener('sahara:lang', function () {
      paint(lastMode || 'demo');
    });
  }

  window.SaharaV4Mode = { refresh: refresh, paint: paint };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();