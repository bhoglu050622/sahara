/* Sahara v4 — subscribe to GET /api/v4/stream on family dashboard / stage live. */
(function () {
  'use strict';
  var path = location.pathname;
  var onPage =
    path === '/app/dashboard' ||
    path === '/app/live' ||
    path === '/app/physio' ||
    path.endsWith('/app/dashboard.html') ||
    path.endsWith('/app/live.html') ||
    path.endsWith('/app/physio.html');
  if (!onPage) return;

  var feed =
    document.querySelector('[data-v4-sse-feed]') ||
    (function () {
      var el = document.createElement('p');
      el.className = 'a-small a-muted';
      el.setAttribute('data-v4-sse-feed', '');
      el.setAttribute('aria-live', 'polite');
      el.hidden = true;
      var anchor = document.querySelector('.d-head') || document.querySelector('.a-wrap');
      if (anchor) anchor.appendChild(el);
      return el;
    })();

  function showNote(text) {
    if (!text) return;
    feed.hidden = false;
    feed.textContent = String(text);
  }

  function onV4(ev) {
    try {
      var data = JSON.parse(ev.data);
      var payload = data.payload || {};
      if (payload.note) showNote(payload.note);
      if (data.type === 'whatsapp.queued' && payload.text) {
        showNote(payload.text);
        var wa = document.querySelector('[data-wa][data-bind="dashboard.wa"]') || document.querySelector('[data-wa]');
        if (wa) {
          wa.hidden = false;
          var body = wa.querySelector('.wa-body');
          if (body) {
            var bubble = document.createElement('div');
            bubble.className = 'wa-msg';
            bubble.textContent = String(payload.text);
            body.prepend(bubble);
          }
        }
      }
      if (data.type === 'guardrail.audit' && payload.note) showNote(payload.note);
    } catch (e) {
      /* ignore malformed frames */
    }
  }

  try {
    var es = new EventSource('/api/v4/stream');
    es.addEventListener('v4', onV4);
    es.onerror = function () {
      /* browser will reconnect per retry: */
    };
  } catch (e) {
    /* EventSource unavailable */
  }
})();