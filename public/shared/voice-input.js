/* Sahara v3 — mic dictation (Wispr or browser Web Speech). Owner: U2 */
(function (global) {
  'use strict';

  const RECOG_LANG = { hi: 'hi-IN', pa: 'pa-IN', en: 'en-IN' };
  const SILENCE_MS = 2200;

  let active = null;

  function getRecognition() {
    const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
    if (!SR) return null;
    return new SR();
  }

  function pickMime() {
    if (!global.MediaRecorder) return '';
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  }

  async function wisprLive() {
    if (global.SaharaFeatures?.featureStatus) {
      const st = await global.SaharaFeatures.featureStatus('wispr-dictation');
      return st === 'live';
    }
    return false;
  }

  async function dictateWispr(lang, hooks) {
    const mime = pickMime();
    if (!mime) throw new Error('Recording is not supported in this browser.');
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    const rec = new MediaRecorder(stream, { mimeType: mime });
    let meterTimer = 0;
    let audioCtx;
    let meterIv;

    try {
      audioCtx = new (global.AudioContext || global.webkitAudioContext)();
      const src = audioCtx.createMediaStreamSource(stream);
      const an = audioCtx.createAnalyser();
      an.fftSize = 256;
      src.connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      meterIv = setInterval(() => {
        an.getByteFrequencyData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i];
        const level = sum / buf.length / 255;
        hooks?.onLevel?.(level);
      }, 80);
    } catch {
      /* meter optional */
    }

    return new Promise((resolve, reject) => {
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      rec.onstop = async () => {
        clearInterval(meterIv);
        stream.getTracks().forEach((t) => t.stop());
        if (audioCtx) audioCtx.close().catch(() => {});
        const blob = new Blob(chunks, { type: mime });
        const t0 = performance.now();
        try {
          // /api/v3/dictate expects JSON { audio: base64 16 kHz mono WAV, lang, purpose }.
          const W = global.SaharaWav;
          if (!W) throw new Error('Dictation encoder unavailable');
          const Ctx = global.AudioContext || global.webkitAudioContext;
          const dctx = new Ctx();
          const decoded = await dctx.decodeAudioData(await blob.arrayBuffer());
          dctx.close && dctx.close().catch(() => {});
          const wav = W.floatTo16kWav([decoded.getChannelData(0)], decoded.sampleRate);
          const b64 = await W.blobToBase64(wav);
          const res = await fetch('/api/v3/dictate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audio: b64, lang: lang === 'hi' ? 'hi' : 'en', purpose: 'ask' }),
            credentials: 'same-origin',
          });
          const data = await res.json().catch(() => ({}));
          const text = data.text || data.transcript || '';
          hooks?.onFinal?.(text, {
            engine: 'wispr',
            ai: data.ai,
            latencyMs: Math.round(performance.now() - t0),
          });
          resolve(text);
        } catch (err) {
          hooks?.onError?.(err.message || 'Dictation failed');
          reject(err);
        }
      };
      rec.start();
      meterTimer = global.setTimeout(() => {
        if (rec.state === 'recording') rec.stop();
      }, 15000);
      active = {
        stop() {
          clearTimeout(meterTimer);
          if (rec.state === 'recording') rec.stop();
        },
      };
    });
  }

  function dictateBrowser(lang, hooks) {
    const rec = getRecognition();
    if (!rec) {
      hooks?.onError?.('Speech recognition is not supported here. Try Chrome on desktop.');
      return Promise.resolve('');
    }
    rec.lang = RECOG_LANG[lang] || RECOG_LANG.hi;
    rec.interimResults = true;
    rec.continuous = true;
    rec.maxAlternatives = 1;

    let lastHeard = Date.now();
    let silenceTimer = 0;
    let finalText = '';

    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(silenceTimer);
        try {
          rec.stop();
        } catch {
          /* ignore */
        }
        active = null;
        hooks?.onFinal?.(finalText.trim(), { engine: 'browser' });
        resolve(finalText.trim());
      };

      const armSilence = () => {
        clearTimeout(silenceTimer);
        silenceTimer = global.setTimeout(finish, SILENCE_MS);
      };

      rec.onresult = (ev) => {
        lastHeard = Date.now();
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const r = ev.results[i];
          const t = r[0]?.transcript || '';
          if (r.isFinal) finalText += t;
          else interim += t;
        }
        hooks?.onInterim?.(interim || finalText);
        armSilence();
      };

      rec.onerror = (ev) => {
        const map = {
          'not-allowed': 'Microphone permission denied.',
          'service-not-allowed': 'Microphone blocked.',
          aborted: 'Stopped.',
          'no-speech': 'No speech heard.',
        };
        hooks?.onError?.(map[ev.error] || ev.error || 'Recognition error');
        finish();
      };

      rec.onend = () => {
        if (Date.now() - lastHeard > 400) finish();
      };

      try {
        rec.start();
      } catch (e) {
        hooks?.onError?.(e.message || 'Could not start microphone');
        resolve('');
        return;
      }

      armSilence();
      active = {
        stop: finish,
      };
    });
  }

  const SaharaVoice = {
    async start(opts) {
      await this.stop();
      const lang = opts?.lang || 'hi';
      const hooks = {
        onInterim: opts?.onInterim,
        onFinal: opts?.onFinal,
        onError: opts?.onError,
        onLevel: opts?.onLevel,
      };

      if (global.SaharaFeatures?.badge) {
        const live = await wisprLive();
        const html = await global.SaharaFeatures.badge('wispr-dictation');
        hooks.onInterim?.(live ? '' : '');
        if (opts?.onBadge) opts.onBadge(html, live ? 'wispr' : 'browser');
      }

      try {
        if (await wisprLive()) {
          return await dictateWispr(lang, hooks);
        }
        return await dictateBrowser(lang, hooks);
      } catch (e) {
        hooks.onError?.(e.message || String(e));
        return '';
      }
    },

    stop() {
      if (active?.stop) active.stop();
      active = null;
      if (global.speechSynthesis) global.speechSynthesis.cancel();
    },

    supported() {
      return Boolean(getRecognition() || global.MediaRecorder);
    },

    /** Mount a minimal mic test UI into `container`. */
    mount(container, opts) {
      if (!container) return;
      const lang = opts?.lang || 'hi';
      container.classList.add('sahara-voice-panel');
      container.innerHTML = `
        <div class="sahara-features-badge" data-sahara-voice-badge></div>
        <button type="button" class="sahara-voice-mic" aria-label="Start microphone">🎙</button>
        <div class="sahara-voice-meter" aria-hidden="true"><i></i></div>
        <div class="sahara-voice-out" aria-live="polite"></div>
        <p class="sahara-voice-err" hidden></p>`;
      const badge = container.querySelector('[data-sahara-voice-badge]');
      const mic = container.querySelector('.sahara-voice-mic');
      const out = container.querySelector('.sahara-voice-out');
      const err = container.querySelector('.sahara-voice-err');
      const meter = container.querySelector('.sahara-voice-meter i');

      if (global.SaharaFeatures?.badge) {
        global.SaharaFeatures.badge('wispr-dictation').then((html) => {
          badge.innerHTML = html;
        });
      }

      let listening = false;
      mic.addEventListener('click', async () => {
        if (listening) {
          SaharaVoice.stop();
          mic.classList.remove('is-live');
          listening = false;
          return;
        }
        err.hidden = true;
        out.textContent = '';
        mic.classList.add('is-live');
        listening = true;
        await SaharaVoice.start({
          lang,
          onInterim: (t) => {
            if (t) out.textContent = t;
          },
          onFinal: (t) => {
            out.textContent = t;
            mic.classList.remove('is-live');
            listening = false;
          },
          onError: (msg) => {
            err.textContent = msg;
            err.hidden = false;
            mic.classList.remove('is-live');
            listening = false;
          },
          onLevel: (lv) => {
            meter.style.width = `${Math.round(lv * 100)}%`;
          },
        });
      });
    },
  };

  global.SaharaVoice = SaharaVoice;
})(typeof window !== 'undefined' ? window : globalThis);