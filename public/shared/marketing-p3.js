/* P3 marketing — features badges, sample clips, ai-features try-its. Owner: U3. */
(function () {
  'use strict';

  var FEAT_META = {
    'sarvam-voice': { ai: 'sarvam', en: 'AI · Sarvam voice', hi: 'AI · Sarvam आवाज़' },
    'wispr-dictation': { ai: 'wispr', en: 'AI · Wispr Flow', hi: 'AI · Wispr Flow' },
    'ask-sahara': { ai: 'ask', en: 'AI · Ask Sahara', hi: 'AI · सहारा से पूछें' },
    'safety-guardrail': { ai: 'guardrail', en: 'AI · Safety Guardrail', hi: 'AI · सुरक्षा गार्डरेल' },
    'adaptive-pacing': { ai: 'pacing', en: 'AI · Adaptive pacing', hi: 'AI · ढलती गति' },
    'rehab-personalizer': { ai: 'rehab', en: 'AI · Rehab personalizer', hi: 'AI · रिकवरी पर्सनलाइज़र' },
  };

  var MODE_LABEL = {
    live: { en: 'Live', hi: 'लाइव' },
    demo: { en: 'Demo', hi: 'डेमो' },
    needs_key: { en: 'Needs key', hi: 'की चाहिए' },
    off: { en: 'Off', hi: 'बंद' },
  };

  function lang() {
    return document.documentElement.lang === 'hi' ? 'hi' : 'en';
  }

  function modeLabel(status) {
    var m = MODE_LABEL[status] || MODE_LABEL.demo;
    return m[lang()];
  }

  function badgePair(featureId, status) {
    var meta = FEAT_META[featureId];
    if (!meta) return '';
    var L = lang();
    return (
      '<span class="ai-badge" data-ai="' +
      meta.ai +
      '">' +
      meta[L] +
      '</span><span class="mode-pill" data-mode="' +
      (status || 'demo') +
      '">' +
      modeLabel(status || 'demo') +
      '</span>'
    );
  }

  var featuresCache = null;
  var featuresPromise = null;

  function loadFeatures() {
    if (featuresPromise) return featuresPromise;
    featuresPromise = fetch('/api/v3/features', { credentials: 'same-origin' })
      .then(function (r) {
        if (!r.ok) throw new Error('features ' + r.status);
        return r.json();
      })
      .then(function (j) {
        featuresCache = j;
        return j;
      })
      .catch(function () {
        featuresCache = { ok: false, features: [] };
        return featuresCache;
      });
    return featuresPromise;
  }

  function featureStatus(id) {
    if (!featuresCache || !featuresCache.features) return 'demo';
    var f = featuresCache.features.find(function (x) {
      return x.id === id;
    });
    return f && f.status ? f.status : 'demo';
  }

  function hydrateBadges() {
    document.querySelectorAll('[data-feature-id]').forEach(function (el) {
      var id = el.getAttribute('data-feature-id');
      var st = featureStatus(id);
      el.innerHTML = badgePair(id, st);
    });
    document.querySelectorAll('[data-features-fallback]').forEach(function (el) {
      if (el.dataset.hydrated) return;
      el.dataset.hydrated = '1';
      if (!featuresCache || !featuresCache.ok) el.hidden = false;
    });
  }

  if (!window.SaharaFeatures) {
    window.SaharaFeatures = {
      get: loadFeatures,
      badge: function (id) {
        return badgePair(id, featureStatus(id));
      },
    };
  }

  /* ----- audio: prefer SaharaAudio, else real hi/pa clips only ----- */
  var audioEl = null;
  var waveTimer = null;

  function stopClip() {
    if (waveTimer) clearInterval(waveTimer);
    waveTimer = null;
    if (window.SaharaAudio && window.SaharaAudio.stop) window.SaharaAudio.stop();
    if (audioEl) {
      audioEl.pause();
      audioEl = null;
    }
    document.querySelectorAll('[data-sahara-audio].is-playing').forEach(function (b) {
      b.classList.remove('is-playing');
    });
  }

  function waveBars(btn, on) {
    var w = btn.querySelector('.sahara-wave');
    if (!w) return;
    w.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  function playClip(spec, btn) {
    stopClip();
    var langCode = spec.lang || 'hi';
    if (langCode === 'en' || langCode.indexOf('en-') === 0) return;
    if (btn) {
      btn.classList.add('is-playing');
      waveBars(btn, true);
    }
  var onEnd = function () {
      if (btn) {
        btn.classList.remove('is-playing');
        waveBars(btn, false);
      }
    };
    if (window.SaharaAudio && window.SaharaAudio.play) {
      window.SaharaAudio.play(spec, {
        onended: onEnd,
        onwave: function () {
          if (btn) waveBars(btn, true);
        },
      });
      return;
    }
    var src =
      typeof spec === 'string'
        ? spec
        : spec.promptId
          ? '/clips/' + langCode + '/' + spec.promptId + '.mp3'
          : '';
    if (!src) return;
    audioEl = new Audio(src);
    audioEl.addEventListener('ended', onEnd);
    audioEl.addEventListener('error', onEnd);
    audioEl.play().catch(onEnd);
    if (btn && !reduceMotion()) {
      waveTimer = setInterval(function () {
        waveBars(btn, true);
      }, 120);
    }
  }

  function reduceMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function bindAudio() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-sahara-audio]');
      if (!btn) return;
      e.preventDefault();
      var raw = btn.getAttribute('data-sahara-audio');
      var spec;
      try {
        spec = JSON.parse(raw);
      } catch (err) {
        spec = raw;
      }
      if (btn.classList.contains('is-playing')) stopClip();
      else playClip(spec, btn);
    });
  }

  /* ----- ai-features interactivity ----- */
  var demoSession = null;

  function ensureDemoSession() {
    if (demoSession) return Promise.resolve(demoSession);
    return fetch('/api/v3/demo/session', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'family' }),
    })
      .then(function (r) {
        if (!r.ok) return null;
        return r.json();
      })
      .then(function (j) {
        demoSession = j;
        return j;
      })
      .catch(function () {
        return null;
      });
  }

  function guardrailDecision(score, phrase) {
    var t = (phrase || '').toLowerCase();
    if (/chest|seene|दिल|chakkar|चक्कर|108|बेहोश/.test(t)) {
      return { decision: 'escalate', reason: 'Red-flag words — call stops, family alerted. Not a diagnosis.' };
    }
    if (score >= 4) {
      return { decision: 'stop', reason: 'Pain 4–5 — moves end, gentle check-in, WhatsApp to Rohit.' };
    }
    if (score === 3) {
      return { decision: 'soften', reason: 'Pain 3 — next reps shorter, ankle circles instead of deep knee bend.' };
    }
    return { decision: 'allow', reason: 'Pain ' + score + ' — continue at today’s pace.' };
  }

  function initAiFeaturesPage() {
    var root = document.querySelector('[data-p3-ai-features]');
    if (!root) return;

    var askForm = root.querySelector('form[data-p3-ask-form]');
    if (askForm) {
      askForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = askForm.querySelector('input[name="q"]');
        var out = root.querySelector('[data-p3-ask-out]');
        if (!input || !out || !input.value.trim()) return;
        out.textContent = lang() === 'hi' ? 'सोच रहा है…' : 'Thinking…';
        ensureDemoSession().then(function () {
          return fetch('/api/v3/ask', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: input.value.trim(),
              lang: lang(),
              elderId: 'demo-elder',
            }),
          });
        }).then(function (r) {
          if (!r || !r.ok) throw new Error('ask');
          return r.json();
        }).then(function (j) {
          var ans = j.answer || j.text || '';
          var ai = j.ai || {};
          var chip =
            '<span class="ai-mode-chip' +
            (ai.refused ? ' refused' : '') +
            '" data-mode="' +
            (ai.mode || 'rules') +
            '">' +
            (ai.mode || 'rules') +
            (ai.latencyMs != null ? ' · ' + ai.latencyMs + 'ms' : '') +
            '</span>';
          if (ai.refused) {
            ans =
              lang() === 'hi'
                ? 'मैं डॉक्टर नहीं हूँ — कृपया अपने डॉक्टर से बात करें।'
                : 'Sahara is not a doctor — please talk to your clinician.';
          }
          out.innerHTML = '<p>' + ans + '</p>' + chip;
        }).catch(function () {
          out.innerHTML =
            '<p>' +
            (lang() === 'hi'
              ? 'डेमो मोड: पापा जी ने इस हफ़्ते 6/7 सुबह पूरी कीं — 54 मिनट।'
              : 'Demo mode: Papa ji finished 6/7 mornings this week — 54 minutes total.') +
            '</p><span class="ai-mode-chip" data-mode="rules">rules · offline</span>';
        });
      });
    }

    var guard = root.querySelector('[data-p3-guardrail]');
    if (guard) {
      var painIn = guard.querySelector('[data-p3-pain]');
      var phraseIn = guard.querySelector('[data-p3-phrase]');
      var outG = guard.querySelector('[data-p3-guard-out]');
      function runGuard() {
        var score = parseInt(painIn.value, 10) || 1;
        var d = guardrailDecision(score, phraseIn ? phraseIn.value : '');
        outG.innerHTML =
          '<strong>' +
          d.decision.toUpperCase() +
          '</strong><p class="small muted" style="margin:8px 0 0">' +
          d.reason +
          '</p>';
      }
      guard.querySelectorAll('input').forEach(function (inp) {
        inp.addEventListener('input', runGuard);
        inp.addEventListener('change', runGuard);
      });
      runGuard();
    }

    var pacing = root.querySelector('[data-p3-pacing]');
    if (pacing) {
      var slider = pacing.querySelector('input[type="range"]');
      var outP = pacing.querySelector('[data-p3-pacing-out]');
      function syncPace() {
        var v = slider ? parseInt(slider.value, 10) : 50;
        var gentle = v < 40;
        var brisk = v > 70;
        var line =
          gentle
            ? 'Tomorrow: +5s pause between counts, one fewer rep per move.'
            : brisk
              ? 'Tomorrow: counts 8% faster when pain stays ≤2.'
              : 'Tomorrow: same cadence — Papa ji sounded comfortable yesterday.';
        outP.textContent = line;
      }
      if (slider) slider.addEventListener('input', syncPace);
      syncPace();
    }
  }

  function init() {
    bindAudio();
    loadFeatures().then(hydrateBadges);
    initAiFeaturesPage();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();