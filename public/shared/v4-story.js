/* Sahara v4 — home story motion helpers, stop-9 latency demo, scroll story. Track C */
(function () {
  'use strict';

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STOP_BUDGET_MS = 300;

  function postStop9(latencyMs, channel) {
    var body = {
      type: 'call.stop9',
      source: 'audio_call',
      elderId: 'papaji',
      payload: { latencyMs: latencyMs, channel: channel || 'keyboard', sessionId: 'marketing-demo' },
    };
    fetch('/api/v4/events', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(function () {});
  }

  function showLatency(el, ms) {
    if (!el) return;
    var ok = ms < STOP_BUDGET_MS;
    el.dataset.latencyMs = String(ms);
    el.classList.toggle('stop-latency--ok', ok);
    el.classList.toggle('stop-latency--warn', !ok);
    var lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
    el.textContent =
      lang === 'hi'
        ? (ok ? '✓ ' : '! ') + ms + ' मि.से. में रुका (लक्ष्य < ' + STOP_BUDGET_MS + ' मि.से.)'
        : (ok ? '✓ ' : '! ') + 'Stopped in ' + ms + ' ms (target < ' + STOP_BUDGET_MS + ' ms)';
  }

  function enhanceKeypadStop9() {
    var dev = document.querySelector('.keypad-demo .device');
    if (!dev) return;
    var note = dev.parentElement && dev.parentElement.querySelector('.stop-latency');
    if (!note) {
      note = document.createElement('p');
      note.className = 'stop-latency small muted';
      note.setAttribute('role', 'status');
      dev.parentElement.appendChild(note);
    }
    dev.addEventListener(
      'click',
      function (e) {
        var b = e.target.closest('.key[data-k="9"]');
        if (!b) return;
        var t0 = performance.now();
        requestAnimationFrame(function () {
          var ms = Math.max(1, Math.round(performance.now() - t0));
          if (!reduce) b.classList.add('stop-flash');
          setTimeout(function () {
            b.classList.remove('stop-flash');
          }, 180);
          showLatency(note, ms);
          postStop9(ms, 'keyboard');
        });
      },
      true,
    );
  }

  function enhanceBig9() {
    var btn = document.querySelector('.big9');
    var toast = document.querySelector('.stop-toast');
    if (!btn || btn.dataset.v4Stop9) return;
    btn.dataset.v4Stop9 = '1';
    btn.addEventListener('click', function () {
      var t0 = performance.now();
      requestAnimationFrame(function () {
        var ms = Math.max(1, Math.round(performance.now() - t0));
        postStop9(ms, 'button');
        if (toast) {
          var lang = document.documentElement.lang === 'hi' ? 'hi' : 'en';
          var extra =
            lang === 'hi'
              ? ' · ' + ms + ' मि.से. में रुका'
              : ' · stopped in ' + ms + ' ms';
          var base = toast.getAttribute('data-en') || toast.textContent;
          if (lang === 'hi') base = toast.getAttribute('data-hi') || base;
          toast.textContent = base.replace(/ · .*/, '') + extra;
        }
      });
    });
  }

  function scrollStoryRails() {
    var rails = document.querySelectorAll('[data-v4-story-rail]');
    if (!rails.length || reduce) return;
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) en.target.classList.add('is-active');
        });
      },
      { rootMargin: '-10% 0px -20% 0px', threshold: 0.2 },
    );
    rails.forEach(function (r) {
      io.observe(r);
    });
  }

  function initReplayButtons() {
    document.querySelectorAll('[data-sahara-replay-call]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        if (window.SaharaAudio && SaharaAudio.play) {
          SaharaAudio.play({ url: '/demo/replay-call.mp3', text: 'Papa ji morning call sample' });
        }
      });
    });
  }

  function init() {
    enhanceKeypadStop9();
    enhanceBig9();
    scrollStoryRails();
    initReplayButtons();
  }

  window.SaharaV4Story = { postStop9: postStop9, showLatency: showLatency };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();