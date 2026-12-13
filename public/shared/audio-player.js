/* Sahara v3 — shared clip player + features helper. Owner: U2 */
(function (global) {
  'use strict';

  const MIN_CLIP_BYTES = 4096;
  const FEATURES_TTL_MS = 5000;
  const REAL_LANGS = new Set(['hi', 'pa']);
  const TTS_LANG = { hi: 'hi-IN', pa: 'pa-IN', en: 'en-IN' };

  const FEATURE_AI = {
    'sarvam-voice': 'sarvam',
    'wispr-dictation': 'wispr',
    'ask-sahara': 'ask',
    'safety-guardrail': 'guardrail',
    'adaptive-pacing': 'pacing',
    'rehab-personalizer': 'rehab',
    'weekly-summary-audio': 'sarvam',
  };

  const manifestCache = {};
  const probeCache = new Map();
  let featuresCache = null;
  let featuresFetchedAt = 0;
  let p3Manifest = null;

  const reducedMotion = () =>
    global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** @type {HTMLAudioElement|null} */
  let audioEl = null;
  /** @type {AudioContext|null} */
  let actx = null;
  /** @type {AnalyserNode|null} */
  let analyser = null;
  /** @type {MediaElementAudioSourceNode|null} */
  let mediaSource = null;
  let rafId = 0;
  let waveCallback = null;
  let playlistQueue = null;
  let ttsUtterance = null;

  function ensureAudio() {
    if (!audioEl) {
      audioEl = document.createElement('audio');
      audioEl.preload = 'auto';
      audioEl.setAttribute('playsinline', '');
    }
    return audioEl;
  }

  async function ensureContext() {
    const ACtx = global.AudioContext || global.webkitAudioContext;
    if (!ACtx) return null;
    if (!actx) actx = new ACtx();
    if (actx.state === 'suspended') {
      try {
        await actx.resume();
      } catch {
        /* ignore */
      }
    }
    if (!analyser && actx) {
      analyser = actx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.75;
      analyser.connect(actx.destination);
    }
    return actx;
  }

  function hookMediaElement() {
    if (!actx || !analyser || !audioEl || mediaSource) return;
    try {
      mediaSource = actx.createMediaElementSource(audioEl);
      mediaSource.connect(analyser);
    } catch {
      /* already connected */
    }
  }

  function stopRaf() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function runWaveLoop() {
    if (!analyser || !waveCallback) return;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      try {
        waveCallback(data);
      } catch {
        /* ignore */
      }
      rafId = requestAnimationFrame(tick);
    };
    stopRaf();
    if (!reducedMotion()) rafId = requestAnimationFrame(tick);
  }

  async function loadManifest(lang) {
    if (manifestCache[lang]) return manifestCache[lang];
    try {
      const res = await fetch(`/clips/${lang}/manifest.json`, { credentials: 'same-origin' });
      if (!res.ok) throw new Error('manifest');
      manifestCache[lang] = await res.json();
    } catch {
      manifestCache[lang] = { entries: {} };
    }
    return manifestCache[lang];
  }

  async function loadP3Manifest() {
    if (p3Manifest) return p3Manifest;
    try {
      const res = await fetch('/audio/manifest-p3.json', { credentials: 'same-origin' });
      if (res.ok) p3Manifest = await res.json();
    } catch {
      /* ignore */
    }
    p3Manifest = p3Manifest || { showcase: {} };
    return p3Manifest;
  }

  function parseSpec(spec) {
    if (typeof spec === 'string') {
      if (/^https?:\/\//.test(spec) || spec.startsWith('/')) {
        return { url: spec };
      }
      const idx = spec.indexOf(':');
      if (idx > 0) {
        return { lang: spec.slice(0, idx), promptId: spec.slice(idx + 1) };
      }
      return { url: spec };
    }
    if (spec && typeof spec === 'object') {
      return {
        lang: spec.lang,
        promptId: spec.promptId,
        url: spec.url || spec.src,
        text: spec.text,
      };
    }
    return {};
  }

  async function probeUrl(url) {
    if (!url) return { ok: false, bytes: 0 };
    if (probeCache.has(url)) return probeCache.get(url);
    let result = { ok: false, bytes: 0 };
    try {
      const head = await fetch(url, { method: 'HEAD', credentials: 'same-origin' });
      const len = Number(head.headers.get('content-length') || 0);
      if (head.ok && len >= MIN_CLIP_BYTES) {
        result = { ok: true, bytes: len };
      } else if (head.ok && !len) {
        const full = await fetch(url, { method: 'GET', credentials: 'same-origin' });
        const buf = await full.arrayBuffer();
        const bytes = buf.byteLength;
        result = { ok: bytes >= MIN_CLIP_BYTES, bytes };
      }
    } catch {
      result = { ok: false, bytes: 0 };
    }
    probeCache.set(url, result);
    return result;
  }

  async function spokenText(lang, promptId) {
    if (!lang || !promptId) return '';
    const m = await loadManifest(lang);
    const e = m.entries?.[promptId];
    return e?.spoken || '';
  }

  async function resolvePlayable(spec) {
    const { lang, promptId, url: directUrl, text: directText } = parseSpec(spec);
    let url = directUrl;
    if (!url && lang && promptId) {
      if (!REAL_LANGS.has(lang)) {
        const t = (await spokenText(lang, promptId)) || directText;
        return t ? { mode: 'tts', lang, text: t } : { mode: 'hide' };
      }
      const manifest = await loadManifest(lang);
      const entry = manifest.entries?.[promptId];
      if (entry?.legacyName) {
        const t = entry.spoken || directText || (await spokenText(lang, promptId));
        if (promptId === 'greeting.open' && !directUrl) {
          const replay = await probeUrl('/demo/replay-call.mp3');
          if (replay.ok) {
            return {
              mode: 'clip',
              url: '/demo/replay-call.mp3',
              lang,
              text: t || 'Namaste Papa ji, main Sahara bol rahi hoon.',
            };
          }
        }
        return t ? { mode: 'tts', lang, text: t } : { mode: 'hide' };
      }
      url = `/clips/${lang}/${promptId}.mp3`;
    }
    if (url) {
      const m = url.match(/\/clips\/(hi|pa)\/([^/]+)\.mp3/);
      const probe = await probeUrl(url);
      if (probe.ok) {
        const t =
          (m && (await spokenText(m[1], m[2].replace(/\.mp3$/, '')))) ||
          (lang && promptId ? await spokenText(lang, promptId) : '') ||
          directText ||
          '';
        return { mode: 'clip', url, lang: m?.[1] || lang, text: t };
      }
    }
    const t =
      directText ||
      (lang && promptId ? await spokenText(lang, promptId) : '') ||
      (url && !REAL_LANGS.has(lang || '') ? '' : '');
    if (t) return { mode: 'tts', lang: lang || 'hi', text: t };
    return { mode: 'hide' };
  }

  function stopTts() {
    if (global.speechSynthesis) {
      global.speechSynthesis.cancel();
    }
    ttsUtterance = null;
  }

  function speakText(text, lang, hooks) {
    stopTts();
    const syn = global.speechSynthesis;
    if (!syn || !text) {
      hooks?.onended?.();
      return Promise.resolve(false);
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = TTS_LANG[lang] || TTS_LANG.hi;
    ttsUtterance = utter;
    utter.onend = () => {
      ttsUtterance = null;
      hooks?.onended?.();
    };
    utter.onerror = () => {
      ttsUtterance = null;
      hooks?.onended?.();
    };
    syn.speak(utter);
    return Promise.resolve(true);
  }

  const SaharaAudio = {
    manifest() {
      return {
        langs: manifestCache,
        p3: p3Manifest,
        probes: Object.fromEntries(probeCache),
      };
    },

    stop() {
      stopRaf();
      waveCallback = null;
      playlistQueue = null;
      const a = ensureAudio();
      a.pause();
      a.removeAttribute('src');
      a.load();
      stopTts();
    },

    async play(spec, hooks) {
      this.stop();
      const resolved = await resolvePlayable(spec);
      if (resolved.mode === 'hide') {
        hooks?.onhide?.();
        return { mode: 'hide' };
      }
      waveCallback = typeof hooks?.onwave === 'function' ? hooks.onwave : null;

      if (resolved.mode === 'tts') {
        hooks?.onengine?.({ mode: 'browser', chip: 'Browser voice (demo)' });
        await speakText(resolved.text, resolved.lang, { onended: hooks?.onended });
        return { mode: 'tts', text: resolved.text, lang: resolved.lang };
      }

      hooks?.onengine?.({ mode: 'clip', chip: 'AI · Sarvam' });
      await ensureContext();
      const a = ensureAudio();
      a.src = resolved.url;
      hookMediaElement();
      return new Promise((resolve) => {
        const done = () => {
          a.removeEventListener('ended', done);
          a.removeEventListener('error', done);
          stopRaf();
          hooks?.onended?.();
          resolve({ mode: 'clip', url: resolved.url, text: resolved.text });
        };
        a.addEventListener('ended', done);
        a.addEventListener('error', done);
        a.play()
          .then(() => runWaveLoop())
          .catch(() => done());
      });
    },

  async playlist(list, hooks) {
      if (!Array.isArray(list) || !list.length) return;
      let i = 0;
      const playNext = async () => {
        if (i >= list.length) {
          hooks?.onended?.();
          playlistQueue = null;
          return;
        }
        const item = list[i++];
        hooks?.onitem?.(item, i - 1);
        await this.play(item, {
          onwave: hooks?.onwave,
          onengine: hooks?.onengine,
          onended: playNext,
        });
      };
      playlistQueue = list;
      await playNext();
    },

    getAnalyser() {
      return analyser;
    },

    /**
     * Wire [data-voicenote] or weekly summary playback for U4.
     * @param {HTMLElement} el
     * @param {{ audioUrl?: string, lang?: string, promptId?: string }} opts
     */
    async voiceNote(el, opts) {
      if (!el) return;
      const btn = el.matches('button') ? el : el.querySelector('button');
      if (!btn) return;

      const lang =
        opts?.lang ||
        el.dataset.clipLang ||
        (document.documentElement.lang === 'pa' ? 'pa' : document.documentElement.lang === 'hi' ? 'hi' : 'hi');
      const sayKey = lang === 'pa' ? 'sayPa' : lang === 'en' ? 'sayEn' : 'sayHi';
      const datasetSay =
        el.dataset[sayKey] ||
        el.dataset.sayHi ||
        el.dataset.sayEn ||
        el.dataset.sayPa ||
        '';

      let audioUrl = opts?.audioUrl || el.dataset.audioUrl || '';
      let promptId = opts?.promptId || el.dataset.clipId || '';

      if (!audioUrl && !promptId) {
        const p3 = await loadP3Manifest();
        promptId = p3.showcase?.[lang]?.weekly_summary?.promptId || 'response.gentle_routine';
      }

      const resolved = audioUrl
        ? await probeUrl(audioUrl).then((p) =>
            p.ok ? { mode: 'clip', url: audioUrl, text: datasetSay } : null,
          )
        : await resolvePlayable({ lang, promptId, text: datasetSay });

      if (resolved.mode === 'hide') {
        el.classList.add('is-hidden');
        return;
      }

      const chip = el.querySelector('.sahara-engine-chip') || document.createElement('span');
      if (!chip.parentElement) {
        chip.className =
          'sahara-engine-chip' + (resolved.mode === 'tts' ? ' sahara-voice-chip--browser' : '');
        el.appendChild(chip);
      }
      chip.textContent = resolved.mode === 'clip' ? 'AI · Sarvam' : 'Browser voice (demo)';

      const PLAY = '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
      const PAUSE =
        '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const playing = el.classList.contains('is-playing');
        if (playing) {
          SaharaAudio.stop();
          el.classList.remove('is-playing');
          btn.innerHTML = PLAY;
          return;
        }
        const spec =
          resolved.mode === 'clip'
            ? resolved.url
            : { lang, text: resolved.text || datasetSay, promptId };
        SaharaAudio.play(spec, {
          onended: () => {
            el.classList.remove('is-playing');
            btn.innerHTML = PLAY;
          },
        });
        el.classList.add('is-playing');
        btn.innerHTML = PAUSE;
      });
    },
  };

  global.addEventListener(
    'sahara:stop9',
    () => {
      SaharaAudio.stop();
    },
    { passive: true },
  );

  const SaharaFeatures = {
    async get() {
      const now = Date.now();
      if (featuresCache && now - featuresFetchedAt < FEATURES_TTL_MS) {
        return featuresCache;
      }
      try {
        const res = await fetch('/api/v3/features', { credentials: 'same-origin' });
        if (res.ok) {
          featuresCache = await res.json();
          featuresFetchedAt = now;
          return featuresCache;
        }
      } catch {
        /* offline */
      }
      featuresCache = {
        ok: true,
        mode: 'demo',
        generatedAt: new Date().toISOString(),
        features: [
          {
            id: 'sarvam-voice',
            label: 'Sarvam voice',
            kind: 'ai',
            status: 'demo',
            honestNote: 'Clips play from bundled Sarvam audio on this demo.',
          },
          {
            id: 'wispr-dictation',
            label: 'Wispr Flow',
            kind: 'ai',
            status: 'needs_key',
            honestNote: 'Mic uses your browser voice until Wispr is configured.',
          },
        ],
      };
      featuresFetchedAt = now;
      return featuresCache;
    },

    async badge(featureId) {
      const data = await this.get();
      const f = (data.features || []).find((x) => x.id === featureId);
      const ai = FEATURE_AI[featureId] || 'ask';
      const status = f?.status || 'demo';
      const label = f?.label || featureId;
      const mode = status === 'live' ? 'live' : status === 'needs_key' ? 'needs_key' : 'demo';
      return (
        `<span class="sahara-features-badge">` +
        `<span class="ai-badge" data-ai="${ai}">AI · ${escapeHtml(label)}</span>` +
        `<span class="mode-pill" data-mode="${mode}">${mode === 'live' ? 'Live' : mode === 'needs_key' ? 'Needs key' : 'Demo'}</span>` +
        `</span>`
      );
    },

    async featureStatus(featureId) {
      const data = await this.get();
      return (data.features || []).find((x) => x.id === featureId)?.status || 'demo';
    },
  };

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function barHeights(data, bars) {
    const out = [];
    const step = Math.max(1, Math.floor(data.length / bars));
    for (let i = 0; i < bars; i++) {
      const v = data[i * step] || 0;
      out.push(4 + (v / 255) * 28);
    }
    return out;
  }

  function parseAudioAttr(raw) {
    const t = (raw || '').trim();
    if (!t) return null;
    if (t.charAt(0) === '{') {
      try {
        const j = JSON.parse(t);
        if (j && j.lang && j.promptId) return { lang: j.lang, promptId: j.promptId };
      } catch {
        /* fall through to legacy formats */
      }
    }
    const parts = t
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return null;
    let lang = 'hi';
    let promptId = parts[0];
    if (parts[0].includes(':')) {
      const idx = parts[0].indexOf(':');
      lang = parts[0].slice(0, idx);
      promptId = parts[0].slice(idx + 1);
    }
    return { lang, promptId, parts };
  }

  function mountWidget(el) {
    if (el.dataset.saharaMounted === '1') return;
    if (el.classList.contains('btn-play-audio')) return;
    const raw = el.getAttribute('data-sahara-audio') || el.getAttribute('data-sahara-playlist');
    const isPlaylist = el.hasAttribute('data-sahara-playlist');
    const parsed = parseAudioAttr(raw);
    if (!parsed) return;
    const parts = parsed.parts || [parsed.lang + ':' + parsed.promptId];

    el.dataset.saharaMounted = '1';
    el.classList.add('sahara-audio-widget');

    let lang = parsed.lang;
    let promptId = parsed.promptId;

    el.textContent = '';
    el.insertAdjacentHTML(
      'beforeend',
      `
      <button type="button" class="sahara-audio-play" aria-label="Play">
        <span class="sahara-audio-ring" aria-hidden="true">
          <svg viewBox="0 0 64 64"><circle class="track" cx="32" cy="32" r="28"/><circle class="prog" cx="32" cy="32" r="28" stroke-dasharray="175.9" stroke-dashoffset="175.9"/></svg>
        </span>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>
      </button>
      <div class="sahara-audio-body">
        <p class="sahara-audio-caption"></p>
        <div class="sahara-audio-wave sahara-audio-wave--bars" aria-hidden="true"></div>
      </div>
      <div class="sahara-audio-meta">
        <span class="sahara-engine-chip">AI · Sarvam</span>
        <div class="sahara-audio-lang" role="group" aria-label="Language">
          <button type="button" data-lang="hi" aria-pressed="true">हिं</button>
          <button type="button" data-lang="pa" aria-pressed="false">ਪੰ</button>
        </div>
      </div>`,
    );

    const playBtn = el.querySelector('.sahara-audio-play');
    const caption = el.querySelector('.sahara-audio-caption');
    const wave = el.querySelector('.sahara-audio-wave');
    const chip = el.querySelector('.sahara-engine-chip');
    const prog = el.querySelector('.prog');
    const langBtns = el.querySelectorAll('.sahara-audio-lang button');

    const bars = [];
    for (let i = 0; i < 32; i++) {
      const b = document.createElement('i');
      wave.appendChild(b);
      bars.push(b);
    }

    let currentLang = lang;
    let currentPrompt = promptId;
    let playing = false;

    async function refreshCaption() {
      const t = await spokenText(currentLang, currentPrompt);
      caption.textContent = t || currentPrompt;
    }

    langBtns.forEach((b) => {
      b.addEventListener('click', () => {
        currentLang = b.dataset.lang || 'hi';
        langBtns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        refreshCaption();
      });
    });

    refreshCaption();

    function setProgress(p) {
      if (!prog) return;
      const c = 2 * Math.PI * 28;
      prog.style.strokeDasharray = String(c);
      prog.style.strokeDashoffset = String(c * (1 - Math.max(0, Math.min(1, p))));
    }

    playBtn.addEventListener('click', async () => {
      if (playing) {
        SaharaAudio.stop();
        playing = false;
        playBtn.classList.remove('is-playing');
        setProgress(0);
        bars.forEach((b) => {
          b.style.height = '6px';
        });
        return;
      }
      playing = true;
      const spec = `${currentLang}:${currentPrompt}`;
      const list = isPlaylist
        ? parts.map((p) => (p.includes(':') ? p : `${currentLang}:${p}`))
        : null;

      const onwave = (data) => {
        const h = barHeights(data, 32);
        h.forEach((ht, i) => {
          bars[i].style.height = `${ht}px`;
        });
      };

      const onended = () => {
        playing = false;
        playBtn.classList.remove('is-playing');
        setProgress(0);
        bars.forEach((b) => {
          b.style.height = '6px';
        });
      };

      const a = ensureAudio();
      const tickProgress = () => {
        if (!playing || !a.duration) return;
        setProgress(a.currentTime / a.duration);
        if (!a.paused) requestAnimationFrame(tickProgress);
      };

      if (list) {
        await SaharaAudio.playlist(list, {
          onwave,
          onended,
          onengine: ({ chip: c }) => {
            chip.textContent = c;
            chip.classList.toggle('sahara-voice-chip--browser', c.includes('Browser'));
          },
          onitem: async (item, idx) => {
            const pr = parseSpec(item);
            if (pr.promptId) currentPrompt = pr.promptId;
            if (pr.lang) currentLang = pr.lang;
            await refreshCaption();
            caption.dataset.idx = String(idx);
          },
        });
      } else {
        await SaharaAudio.play(spec, {
          onwave,
          onended,
          onengine: ({ chip: c }) => {
            chip.textContent = c;
            chip.classList.toggle('sahara-voice-chip--browser', c.includes('Browser'));
          },
        });
      }
      requestAnimationFrame(tickProgress);
    });
  }

  function upgradeDom(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-sahara-audio],[data-sahara-playlist]').forEach(mountWidget);
    scope.querySelectorAll('[data-voicenote][data-sahara-voice-note]').forEach((el) => {
      SaharaAudio.voiceNote(el);
    });
  }

  function init() {
    loadP3Manifest();
    upgradeDom(document);
    const mo = new MutationObserver((muts) => {
      muts.forEach((m) => {
        m.addedNodes.forEach((n) => {
          if (n.nodeType === 1) upgradeDom(n);
        });
      });
    });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.SaharaAudio = SaharaAudio;
  global.SaharaFeatures = SaharaFeatures;
})(typeof window !== 'undefined' ? window : globalThis);