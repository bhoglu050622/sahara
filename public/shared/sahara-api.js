/* owner: F — Sahara v3 bridge (plain ES2020, progressive enhancement) */
(function () {
  'use strict';

  const API = '/api/v3';
  const SETUP_KEY = 'sahara-setup';
  const ELDER_KEY = 'sahara-elder';
  const SYNC_KEY = 'sahara-setup-synced';
  const STAGE_KEY = 'sahara-stage';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const uiLang = () => (document.documentElement.lang === 'hi' ? 'hi' : 'en');
  const pickTri = (obj) => {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    const l = uiLang();
    return obj[l] || obj.en || obj.hi || '';
  };

  let online = false;
  let elderId = null;
  let lastState = null;
  let healthInfo = null;
  let liveSource = null;
  let activeCallId = null;
  let telephonyRung = 'fake';
  let dictateMode = 'stub';
  let liveKeyHandler = null;
  let featuresPayload = null;
  let liveLastEventId = '';
  let liveReconnectTimer = null;
  let liveEndpoint = '/live';
  const DEMO_WEEK = { sessions: 6, days: 7, minutes: 54 };
  const todayAiHits = new Set();

  async function fetchJson(path, opts = {}) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 12000);
    try {
      const res = await fetch(path, {
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
        ...opts,
        signal: ctrl.signal,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error?.message || data.error || res.statusText);
        err.status = res.status;
        err.data = data;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(t);
    }
  }

  const api = {
    get: (p) => fetchJson(API + p),
    post: (p, body) => fetchJson(API + p, { method: 'POST', body: JSON.stringify(body ?? {}) }),
    patch: (p, body) => fetchJson(API + p, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
  };

  function readSetup() {
    try {
      return JSON.parse(localStorage.getItem(SETUP_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function setupPayload(raw) {
    const p = { ...raw };
    if (p.ywa) p.ywa = String(p.ywa).replace(/\D/g, '');
    if (p.pphone) p.pphone = String(p.pphone).replace(/\D/g, '');
    if (p.program === 'daily' || !p.program) p.program = 'none';
    if (p.program === 'physio') p.program = 'physio';
    ['q_heart', 'q_fall', 'q_joint', 'q_avoid'].forEach((k) => {
      if (p[k] === true || p[k] === false) p[k] = p[k] ? 'yes' : 'no';
    });
    return p;
  }

  function showFieldError(form, msg) {
    const panel = form.closest('.s-panel') || form;
    let err = $('.s-api-err', panel);
    if (!err) {
      err = document.createElement('p');
      err.className = 's-err s-api-err is-invalid';
      err.setAttribute('role', 'alert');
      form.insertBefore(err, form.firstChild);
    }
    err.textContent = msg;
    err.style.display = 'block';
  }

  function telephonyLabel(carrier) {
    const map = {
      exotel_ivr: { en: 'Real phone call · Exotel', hi: 'असली फ़ोन कॉल · Exotel' },
      exotel_stream: { en: 'Real phone call · Exotel', hi: 'असली फ़ोन कॉल · Exotel' },
      vobiz_stream: { en: 'Real phone call · Vobiz', hi: 'असली फ़ोन कॉल · Vobiz' },
      browser: { en: 'Browser call', hi: 'ब्राउज़र कॉल' },
      fake: { en: 'Simulated', hi: 'सिम्युलेटेड' },
    };
    return map[carrier] || map.fake;
  }

  function waKindLabel(kind) {
    const key = kind || 'summary';
    const labels = {
      answered: { en: 'Done for today', hi: 'आज पूरा' },
      summary: { en: 'Update', hi: 'अपडेट' },
      stop: { en: 'Stopped early', hi: 'जल्दी रोका' },
      calm_ok: { en: 'All OK', hi: 'सब ठीक' },
      calm_not_ok: { en: 'Check on him', hi: 'देख लें' },
      red_flag: { en: 'Safety alert', hi: 'सुरक्षा अलर्ट' },
      rest: { en: 'Rest day', hi: 'आराम' },
      partial: { en: 'Partly done', hi: 'आधा पूरा' },
      missed: { en: 'Missed', hi: 'छूटी' },
      missed_final: { en: 'Missed · retry', hi: 'छूटी · फिर कोशिश' },
      weekly_summary: { en: 'Weekly report', hi: 'साप्ताहिक रिपोर्ट' },
      pain_slow: { en: 'Pain · slower pace', hi: 'दर्द · धीमा' },
      pain_cancel: { en: 'Pain · rest', hi: 'दर्द · आराम' },
    };
    const row = labels[key] || { en: String(key).replace(/_/g, ' '), hi: String(key).replace(/_/g, ' ') };
    return uiLang() === 'hi' ? row.hi : row.en;
  }

  function prependWaMessage(waRoot, body, opts = {}) {
    if (!waRoot) return;
    const first = waRoot.querySelector('.wa-msg');
    const msg = document.createElement('div');
    msg.className = 'wa-msg is-shown' + (opts.warn ? ' t-warn' : '');
    if (opts.kind) {
      const tag = document.createElement('span');
      tag.className = 'wa-tag' + (opts.warn ? ' red' : opts.kind === 'answered' || opts.kind === 'weekly_summary' ? ' green' : '');
      tag.textContent = waKindLabel(opts.kind);
      msg.appendChild(tag);
    }
    const p = document.createElement('p');
    p.textContent = body;
    msg.appendChild(p);
    if (opts.messageId) msg.dataset.messageId = opts.messageId;
    attachWaLink(msg, opts.waUrl);
    if (first) waRoot.insertBefore(msg, first);
    else {
      const chat = waRoot.querySelector('.wa-chat') || waRoot;
      chat.appendChild(msg);
    }
  }

  async function attachWaLink(msgEl, explicitUrl) {
    let url = explicitUrl;
    if (!url && online) {
      try {
        const id = msgEl.dataset.messageId;
        if (id) {
          const r = await api.post(`/messages/${id}/wa-link`, {});
          url = r.url;
        }
      } catch {
        /* optional */
      }
    }
    if (!url) {
      const s = readSetup();
      const phone = (s.ywa || '9876543210').replace(/\D/g, '');
      url = `https://wa.me/91${phone.slice(-10)}`;
    }
    if (msgEl.querySelector('.wa-send-link')) return;
    const a = document.createElement('a');
    a.className = 'a-link a-tiny wa-send-link';
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.dataset.en = 'Send on WhatsApp';
    a.dataset.hi = 'WhatsApp पर भेजें';
    a.textContent = uiLang() === 'hi' ? 'WhatsApp पर भेजें' : 'Send on WhatsApp';
    msgEl.appendChild(a);
  }

  function decorateExistingWa() {
    $$('[data-wa] .wa-msg').forEach((m) => attachWaLink(m));
  }

  document.addEventListener('sahara:toast', (e) => {
    const d = e.detail || {};
    let t = $('[data-sahara-toast]');
    if (!t) {
      t = document.createElement('div');
      t.dataset.saharaToast = '1';
      t.setAttribute('role', 'status');
      t.style.cssText =
        'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:var(--neel);color:var(--chalk);padding:14px 22px;border-radius:999px;font-weight:600;z-index:90;max-width:90vw;text-align:center;box-shadow:var(--shadow-lg)';
      document.body.appendChild(t);
    }
    t.textContent = '✓  ' + (uiLang() === 'hi' ? d.hi || d.en : d.en || d.hi);
    clearTimeout(document.saharaToastT);
    document.saharaToastT = setTimeout(() => {
      t.textContent = '';
    }, 2800);
  });

  function speechRecognitionCtor() {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function demoWeekLine() {
    const en = `${DEMO_WEEK.sessions} of ${DEMO_WEEK.days} mornings · ${DEMO_WEEK.minutes} min`;
    const hi = `${DEMO_WEEK.days} में से ${DEMO_WEEK.sessions} सुबह · ${DEMO_WEEK.minutes} मिनट`;
    return { en, hi };
  }

  function featureBadgeHtml(id) {
    if (window.SaharaFeatures?.badge) {
      try {
        return window.SaharaFeatures.badge(id);
      } catch {
        /* */
      }
    }
    const f = featuresPayload?.features?.find((x) => x.id === id);
    if (!f) return `<span class="ai-badge" data-ai="${id.replace(/-.*/, '')}">${id}</span>`;
    const mode = f.status === 'live' ? 'live' : f.status === 'needs_key' ? 'needs_key' : 'demo';
    return `<span class="ai-badge" data-ai="${id.split('-')[0]}">${f.label}</span> <span class="mode-pill" data-mode="${mode}">${mode === 'live' ? 'Live' : mode === 'needs_key' ? 'Needs key' : 'Demo'}</span>`;
  }

  async function loadFeatures() {
    try {
      featuresPayload = await api.get('/features');
      return featuresPayload;
    } catch {
      const mode = healthInfo?.mode === 'live' ? 'live' : 'demo';
      featuresPayload = {
        ok: true,
        mode,
        features: [
          { id: 'sarvam-voice', label: 'Sarvam', status: healthInfo?.providers?.sarvam?.stub === false ? 'live' : 'demo' },
          { id: 'wispr-dictation', label: 'Wispr Flow', status: dictateMode === 'wispr' ? 'live' : 'needs_key' },
          { id: 'ask-sahara', label: 'Ask Sahara', status: healthInfo?.providers?.gemini?.stub === false ? 'live' : 'demo' },
          { id: 'safety-guardrail', label: 'Safety Guardrail', status: 'demo' },
          { id: 'adaptive-pacing', label: 'Adaptive pacing', status: 'demo' },
          { id: 'rehab-personalizer', label: 'Rehab personalizer', status: 'demo' },
        ],
      };
      if (window.SaharaFeatures?.get) window.SaharaFeatures.get(true).catch(() => {});
      return featuresPayload;
    }
  }

  function mountAppChrome() {
    const sub = $('.a-subbar .a-wrap');
    if (sub && !sub.querySelector('[data-bind="app.mode-pill"]')) {
      const pill = document.createElement('span');
      pill.dataset.bind = 'app.mode-pill';
      pill.className = 'mode-pill';
      pill.dataset.mode = featuresPayload?.mode === 'live' ? 'live' : 'demo';
      pill.textContent = pill.dataset.mode === 'live' ? 'Live' : 'Demo';
      sub.appendChild(pill);
    }
    if (location.pathname.includes('dashboard.html') && !$('[data-ai-strip]')) {
      const head = $('.d-head');
      if (head) {
        const strip = document.createElement('div');
        strip.className = 'ai-strip';
        strip.dataset.aiStrip = '1';
        strip.dataset.en = "AI at work today";
        strip.dataset.hi = 'आज काम कर रही AI';
        ['sarvam-voice', 'adaptive-pacing', 'safety-guardrail', 'ask-sahara', 'wispr-dictation'].forEach((id) => {
          const slot = document.createElement('span');
          slot.dataset.aiSlot = id;
          slot.innerHTML = featureBadgeHtml(id);
          strip.appendChild(slot);
        });
        head.parentElement.insertBefore(strip, head.nextSibling);
      }
    }
    if (!$('.p3-trace-backdrop')) {
      const backdrop = document.createElement('div');
      backdrop.className = 'p3-trace-backdrop';
      backdrop.addEventListener('click', closeTraceDrawer);
      const drawer = document.createElement('aside');
      drawer.className = 'p3-trace';
      drawer.dataset.traceDrawer = '1';
      drawer.setAttribute('aria-hidden', 'true');
      drawer.innerHTML =
        '<button type="button" class="a-btn a-btn--ghost a-btn--sm" data-trace-close style="margin-bottom:8px"><span data-en="Close" data-hi="बंद करें">Close</span></button>' +
        '<h2><span data-en="Why did Sahara do that?" data-hi="सहारा ने ऐसा क्यों किया?">Why did Sahara do that?</span></h2>' +
        '<div data-trace-body><p class="a-muted a-small"><span data-en="Pick a call to see steps and guardrails." data-hi="कदम और गार्डरेल देखने के लिए कॉल चुनें।">Pick a call to see steps and guardrails.</span></p></div>';
      document.body.append(backdrop, drawer);
      drawer.querySelector('[data-trace-close]')?.addEventListener('click', closeTraceDrawer);
    }
    if (location.pathname.includes('dashboard.html') && !$('[data-live-call-card]')) {
      const grid = $('.d-grid');
      if (grid) {
        const card = document.createElement('section');
        card.className = 'a-card d-span-12 p3-live-card';
        card.dataset.liveCallCard = '1';
        card.innerHTML =
          '<div class="a-row a-between"><b data-live-title data-en="Live call" data-hi="लाइव कॉल">Live call</b><span class="p3-sse-pill" data-bind="sse.status" data-en="SSE connected" data-hi="SSE जुड़ा">SSE connected</span></div>' +
          '<p class="a-small" data-live-phase data-en="Waiting…" data-hi="इंतज़ार…">Waiting…</p>' +
          '<div class="a-row" style="margin-top:10px;gap:8px" data-live-dtmf aria-label="DTMF"></div>' +
          '<div style="margin-top:12px" hidden data-stop9-badge></div>' +
          '<button type="button" class="a-btn a-btn--ghost a-btn--sm" style="margin-top:12px" data-trace-open hidden><span data-en="Why did Sahara do that?" data-hi="सहारा ने ऐसा क्यों किया?">Why did Sahara do that?</span></button>';
        grid.prepend(card);
        card.querySelector('[data-trace-open]')?.addEventListener('click', () => {
          if (activeCallId) openTraceDrawer(activeCallId);
        });
      }
    }
    if (location.pathname.includes('live.html')) {
      let sse = $('[data-bind="sse.status"]');
      if (!sse) {
        sse = document.createElement('span');
        sse.className = 'p3-sse-pill';
        sse.dataset.bind = 'sse.status';
        $('.d-head .a-row')?.appendChild(sse);
      }
      let stop9 = $('[data-stop9-badge]');
      if (!stop9) {
        stop9 = document.createElement('div');
        stop9.dataset.stop9Badge = '1';
        stop9.hidden = true;
        $('.d-head')?.appendChild(stop9);
      }
      const stage = $('[data-live-stage]');
      if (stage && !$('[data-live-empty-img]')) {
        const wrap = document.createElement('figure');
        wrap.style.margin = '12px 0 0';
        wrap.innerHTML =
          '<img class="a-illus" data-live-empty-img width="576" height="432" src="/images/morning-keypad-closeup.jpg" srcset="/images/morning-keypad-closeup.webp 1x, /images/morning-keypad-closeup.jpg 2x" alt="Illustrative photo (AI-generated): elder morning keypad close-up">' +
          '<figcaption class="a-illus-cap" data-en="Photos: illustrative (AI-generated)" data-hi="फ़ोटो: illustrative (AI-generated)">Photos: illustrative (AI-generated)</figcaption>';
        stage.parentElement.insertBefore(wrap, stage);
      }
    }
  }

  function setSseStatus(kind) {
    const en = kind === 'reconnect' ? 'Reconnecting…' : kind === 'live' ? 'Live stream' : 'SSE connected';
    const hi = kind === 'reconnect' ? 'फिर जुड़ रहा…' : kind === 'live' ? 'लाइव स्ट्रीम' : 'SSE जुड़ा';
    $$('[data-bind="sse.status"]').forEach((el) => {
      el.dataset.en = en;
      el.dataset.hi = hi;
      el.textContent = uiLang() === 'hi' ? hi : en;
      el.classList.toggle('is-warn', kind === 'reconnect');
    });
  }

  function markAiUsed(id) {
    todayAiHits.add(id);
    const slot = $(`[data-ai-slot="${id}"]`);
    if (slot) slot.innerHTML = featureBadgeHtml(id);
  }

  function forwardLiveEvent(evt) {
    const e = evt;
    if (!e || !e.kind) return;
    let kind = e.kind;
    const d = e.data || {};
    if (kind === 'call.started') kind = 'call.ringing';
    if (kind === 'call.stop9') {
      kind = 'stop.keypad';
      showStop9Badge(d.ms ?? d.stop9Ms ?? 24);
    }
    if (kind === 'call.dtmf') pushDtmfDot(d.digit);
    if (kind === 'call.step') {
      kind = 'step.started';
      markAiUsed('sarvam-voice');
    }
    if (kind === 'call.guardrail') markAiUsed('safety-guardrail');
    if (kind === 'call.pain') kind = 'pain.scored';
    if (kind === 'summary.ready') {
      document.dispatchEvent(
        new CustomEvent('sahara:toast', {
          detail: {
            en: 'Weekly summary is ready',
            hi: 'साप्ताहिक सारांश तैयार है',
          },
        }),
      );
    }
    liveCallCardUpdate(kind, d, e.callId || activeCallId);
    const simEvt = { kind, data: d };
    window.__saharaSim?.applyLiveEvent(simEvt);
    if (e.callId) activeCallId = e.callId;
    if (kind === 'whatsapp.sent' || kind === 'whatsapp.queued') {
      const body = d.body || d.text;
      if (body) {
        prependWaMessage($('[data-wa][data-bind="dashboard.wa"]') || $('[data-wa]'), String(body), {
          kind: d.waKind || d.kind,
          messageId: d.messageId,
        });
      }
    }
    if (kind === 'call.ended' || kind === 'stop.keypad') {
      refreshState().catch(() => {});
    }
  }

  function liveCallCardUpdate(kind, d, callId) {
    const card = $('[data-live-call-card]');
    if (!card) return;
    if (kind === 'call.ringing' || kind === 'call.started') {
      card.classList.add('is-on');
      card.dataset.phase = 'ring';
      setLivePhase('Ringing…', 'बज रही है…');
    } else if (kind === 'call.answered') {
      card.dataset.phase = 'live';
      setLivePhase('Connected', 'जुड़ गई');
    } else if (kind === 'step.started') {
      card.dataset.phase = 'live';
      const move = d.move || d.step || '';
      setLivePhase(move ? `Move ${move}` : 'In session', move ? `कसरत ${move}` : 'सत्र चल रहा');
      markAiUsed('adaptive-pacing');
    } else if (kind === 'pain.scored' || kind === 'call.pain') {
      setLivePhase(`Pain ${d.score ?? '?'}`, `दर्द ${d.score ?? '?'}`);
    } else if (kind === 'stop.keypad' || kind === 'call.ended') {
      card.dataset.phase = kind === 'stop.keypad' ? 'stopped' : 'done';
      setLivePhase(kind === 'stop.keypad' ? 'Stopped with 9' : 'Call ended', kind === 'stop.keypad' ? '9 से रुका' : 'कॉल खत्म');
    }
    const btn = card.querySelector('[data-trace-open]');
    if (btn && callId) {
      btn.hidden = false;
      btn.onclick = () => openTraceDrawer(callId);
    }
  }

  function setLivePhase(en, hi) {
    const el = $('[data-live-phase]');
    if (!el) return;
    el.dataset.en = en;
    el.dataset.hi = hi;
    el.textContent = uiLang() === 'hi' ? hi : en;
  }

  function pushDtmfDot(digit) {
    if (!digit) return;
    const row = $('[data-live-dtmf]');
    if (!row) return;
    const dot = document.createElement('span');
    dot.className = 'a-pill';
    dot.textContent = digit;
    row.appendChild(dot);
    while (row.children.length > 12) row.firstChild.remove();
  }

  function showStop9Badge(ms) {
    const wrap = $('[data-stop9-badge]');
    if (!wrap) return;
    wrap.hidden = false;
    const n = Math.max(0, Math.round(Number(ms) || 24));
    wrap.innerHTML = `<span class="p3-stop9"><span data-en="9 stop" data-hi="9 रोक">9 stop</span> · ${n} ms</span>`;
  }

  function closeTraceDrawer() {
    $('.p3-trace-backdrop')?.classList.remove('is-open');
    $('.p3-trace')?.classList.remove('is-open');
    $('.p3-trace')?.setAttribute('aria-hidden', 'true');
  }

  async function openTraceDrawer(callId) {
    const body = $('[data-trace-body]');
    if (!body) return;
    body.innerHTML = '<p class="a-small a-muted">…</p>';
    $('.p3-trace-backdrop')?.classList.add('is-open');
    const drawer = $('.p3-trace');
    drawer?.classList.add('is-open');
    drawer?.setAttribute('aria-hidden', 'false');
    let trace;
    try {
      trace = await api.get(`/calls/${encodeURIComponent(callId)}/trace`);
    } catch {
      trace = buildDemoTrace(callId);
    }
    const steps = trace.steps || [];
    const guards = trace.guardrail || [];
    const stepHtml = steps
      .map((s) => {
        const text = s.text || s.promptId || '';
        const play = s.clip || s.promptId;
        const audioBtn = play
          ? `<button type="button" class="a-btn a-btn--ghost a-btn--sm" data-sahara-audio="${play}"><span data-en="Play" data-hi="चलाएँ">Play</span></button>`
          : '';
        return `<div class="trace-step"><time class="a-tiny a-muted">${s.t || ''}</time><p>${text}</p>${audioBtn}</div>`;
      })
      .join('');
    const grHtml = guards
      .map(
        (g) =>
          `<div class="gr-item"><span class="gr-decision" data-d="${g.decision}">${g.decision}</span> · <b>${g.rule}</b><p class="a-small a-muted">${g.reason || ''}</p><p class="a-tiny">${g.input || ''}</p></div>`,
      )
      .join('');
    body.innerHTML =
      `<div class="a-row" style="margin-bottom:12px">${featureBadgeHtml('safety-guardrail')}</div>` +
      (stepHtml || '<p class="a-small">No steps logged yet.</p>') +
      '<h3 class="a-h3" style="margin:18px 0 8px"><span data-en="Guardrail audit" data-hi="गार्डरेल ऑडिट">Guardrail audit</span></h3>' +
      (grHtml || '<p class="a-small a-muted">No guardrail events.</p>');
    body.querySelectorAll('[data-sahara-audio]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-sahara-audio');
        const lang = uiLang() === 'hi' ? 'hi' : 'pa';
        if (window.SaharaAudio?.play) window.SaharaAudio.play({ lang, promptId: id });
      });
    });
  }

  function buildDemoTrace(callId) {
    return {
      callId,
      steps: [
        { t: '0:00', text: 'Greeting · नमस्ते पापा जी', promptId: 'greet', clip: 'greet' },
        { t: '0:45', text: 'Arm raises · keypad 1–5', promptId: 'arms' },
        { t: '1:20', text: 'Pain check', promptId: 'pain' },
      ],
      guardrail: [
        { rule: 'red_flag_chest', input: 'seene mein dard', decision: 'stop', reason: 'Chest pain phrase — stop and alert family' },
        { rule: 'pain_slow', input: 'dtmf 4', decision: 'soften', reason: 'Pain 4 — skip intense moves' },
      ],
    };
  }

  function painColor(score) {
    if (score >= 4) return 'var(--stop)';
    if (score >= 3) return '#E0A800';
    return 'var(--call)';
  }

  function paintMinutesChart(svg, series) {
    if (!svg || !series?.length) return;
    const maxMin = 10;
    const w = 532;
    const barW = w / series.length - 4;
    const bars = series
      .map((d, i) => {
        const mins = d.minutes ?? 0;
        const h = (mins / maxMin) * 108;
        const y = 150 - h;
        const x = 34.8 + i * (w / series.length);
        const cls = d.status === 'rest' || mins === 0 ? 'bar rest' : d.best ? 'bar best' : 'bar';
        return `<rect class="${cls}" x="${x}" y="${y}" width="${barW}" height="${Math.max(4, h)}" rx="5"><title>${mins} min</title></rect>`;
      })
      .join('');
    const old = svg.querySelectorAll('rect.bar');
    old.forEach((n) => n.remove());
    const grid = svg.querySelector('g.grid') || svg.firstChild;
    if (grid) grid.insertAdjacentHTML('afterend', bars);
  }

  function paintPainChart(svg, series) {
    if (!svg || !series?.length || !series.some((d) => d.painScore != null)) return;
    const pts = series.filter((d) => d.painScore != null);
    const xs = pts.map((_, i) => 26 + i * 40);
    const yFor = (s) => 130 - ((s - 1) / 4) * 110;
    const path = pts.map((d, i) => `${i ? 'L' : 'M'}${xs[i]},${yFor(d.painScore)}`).join(' ');
    const line = svg.querySelector('path.line');
    if (line) line.setAttribute('d', path);
    svg.querySelectorAll('g.pt').forEach((n) => n.remove());
    pts.forEach((d, i) => {
      const y = yFor(d.painScore);
      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'pt');
      g.innerHTML = `<rect x="${xs[i] - 11}" y="${y - 16}" width="22" height="22" rx="6" fill="${painColor(d.painScore)}"/><text x="${xs[i]}" y="${y}" text-anchor="middle" style="fill:#fff;font-weight:800;font-size:12px">${d.painScore}</text>`;
      svg.appendChild(g);
    });
  }

  function paintStreak(container, series) {
    if (!container || !series?.length) return;
    const spans = $$('.streak span', container.closest('section') || document);
    if (!spans.length) return;
    series.slice(-14).forEach((d, i) => {
      const el = spans[i];
      if (!el) return;
      el.className = d.status === 'rest' || d.minutes === 0 ? 'rest' : '';
      if (i === series.length - 1) el.classList.add('today');
    });
    const num = $('.streak')?.previousElementSibling?.querySelector('.a-num');
    if (num) {
      const done = series.filter((s) => s.minutes > 0 || s.status === 'completed').length;
      num.innerHTML = `${done}<span class="a-muted" style="font-size:18px">/14</span>`;
    }
  }

  function applyDashboard(state) {
    lastState = state;
    elderId = state.elder?.id || elderId;
    if (elderId) localStorage.setItem(ELDER_KEY, elderId);

    const name = state.elder?.callname || 'Papa ji';
    $$('[data-bind="elder.name"]').forEach((el) => {
      el.dataset.en = name;
      el.dataset.hi = name === 'Papa ji' ? 'पापा जी' : name;
      if (el.children.length === 0) el.textContent = uiLang() === 'hi' ? el.dataset.hi : el.dataset.en;
    });

    const next = state.elder?.nextCallAt;
    if (next) {
      const d = new Date(next);
      const pill = $('.d-head .a-pill--call span', document);
      if (pill) {
        const en = `Next call ${d.toLocaleString('en-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`;
        const hi = `अगली कॉल ${d.toLocaleString('hi-IN', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`;
        pill.dataset.en = en;
        pill.dataset.hi = hi;
        pill.textContent = uiLang() === 'hi' ? hi : en;
      }
    }

    if (state.streakDays != null) {
      const streakHead = $('.streak')?.previousElementSibling?.querySelector('.a-num');
      if (streakHead) {
        const done = state.streakDays;
        streakHead.innerHTML = `${done}<span class="a-muted" style="font-size:18px">/14</span>`;
      }
    }

    if (state.program) {
      const rehab = $('[data-rehab]');
      if (rehab) {
        rehab.hidden = false;
        const label = $('[data-prog-label]');
        if (label) label.textContent = pickTri(state.program.title);
        const physio = $('[data-physio-name]');
        if (physio) {
          physio.dataset.en = state.program.clinician + ', PT';
          physio.dataset.hi = state.program.clinician + ', PT';
          physio.textContent = physio.dataset[uiLang() === 'hi' ? 'hi' : 'en'];
        }
        const weekH = rehab.querySelector('.a-h2 span');
        if (weekH) {
          weekH.dataset.en = `Week ${state.program.week} of ${state.program.totalWeeks}`;
          weekH.dataset.hi = `${state.program.totalWeeks} में से हफ़्ता ${state.program.week}`;
          weekH.textContent = uiLang() === 'hi' ? weekH.dataset.hi : weekH.dataset.en;
        }
      }
    }

    const wa = $('[data-wa][data-bind="dashboard.wa"]') || $('[data-wa]');
    if (wa && state.messages?.length) {
      state.messages.slice(-6).forEach((m) => {
        const kind = m.waKind || m.kind;
        if ($$('[data-wa] .wa-msg', document).some((x) => x.dataset.id === m.id)) return;
        prependWaMessage(wa, m.body, {
          warn: kind === 'stop' || kind === 'red_flag',
          kind,
          messageId: m.id,
        });
        const last = wa.querySelector('.wa-msg:last-child');
        if (last) last.dataset.id = m.id;
      });
    }

    const warn = $('[data-bind="dashboard.warning"]') || $('.d-warn');
    if (warn && state.earlyWarning) {
      const h = warn.querySelector('.a-h3 span');
      const p = warn.querySelector('.a-small');
      if (h) h.textContent = pickTri(state.earlyWarning.detail);
      if (p && state.earlyWarning.detail) p.textContent = pickTri(state.earlyWarning.detail);
    }

    const series = state.series14 || state.last14;
    if (series?.length) {
      const svgs = $$('.chart');
      if (svgs[1]) paintMinutesChart(svgs[1], series);
      const rehabSvg = $('[data-rehab] .chart');
      if (rehabSvg) paintPainChart(rehabSvg, series);
      paintStreak($('.streak'), series);
    }
    const weekLine = demoWeekLine();
    const weekVo = $$('[data-voicenote]').find((v) => v.dataset.sayEn?.includes('6 of 7'));
    if (weekVo) {
      weekVo.dataset.sayEn = `This week Papa ji moved on ${weekLine.en}.`;
      weekVo.dataset.sayHi = `इस हफ़्ते पापा जी ने ${weekLine.hi} कसरत की।`;
    }
    $$('.physio-card .tl li span').forEach((el) => {
      if (/12\/14|Adherence/i.test(el.dataset.en || el.textContent)) {
        el.dataset.en = `Adherence ${DEMO_WEEK.sessions}/${DEMO_WEEK.days} mornings · ${DEMO_WEEK.minutes} min week`;
        el.dataset.hi = `नियमितता ${DEMO_WEEK.days} में से ${DEMO_WEEK.sessions} सुबह · हफ़्ते में ${DEMO_WEEK.minutes} मिनट`;
        if (el.children.length === 0) el.textContent = uiLang() === 'hi' ? el.dataset.hi : el.dataset.en;
      }
    });
  }

  async function refreshState() {
    const id = elderId || localStorage.getItem(ELDER_KEY);
    if (!id) return null;
    const state = await api.get(`/state?elderId=${encodeURIComponent(id)}`);
    applyDashboard(state);
    return state;
  }

  function bindAsk() {
    const box = $('[data-ask]');
    if (!box) return;
    const form = $('[data-ask-form]', box);
    if (!form) return;
    const clone = form.cloneNode(true);
    form.replaceWith(clone);
    const log = $('[data-ask-log]', box);
    const input = $('input', clone);
    const submitAsk = async (q) => {
      if (!q.trim()) return;
      const me = document.createElement('div');
      me.className = 'ask-msg me';
      me.textContent = q;
      log.appendChild(me);
      const typing = document.createElement('div');
      typing.className = 'ask-msg bot';
      typing.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
      log.appendChild(typing);
      log.scrollTop = log.scrollHeight;
      try {
        const ans = await api.post('/ask', {
          elderId: elderId || localStorage.getItem(ELDER_KEY),
          question: q,
          lang: uiLang(),
        });
        typing.remove();
        const m = document.createElement('div');
        m.className = 'ask-msg bot';
        const span = document.createElement('span');
        span.textContent = ans.refused ? (uiLang() === 'hi' ? 'मैं दवाइयों या इलाज की सलाह नहीं दे सकती।' : "I can't advise on medicines or treatment.") : ans.answer;
        m.appendChild(span);
        const small = document.createElement('small');
        const n = (ans.sources && ans.sources.length) || 0;
        small.textContent =
          uiLang() === 'hi'
            ? `${n} कॉल से · सहारा डॉक्टर नहीं है`
            : `From ${n} call${n === 1 ? '' : 's'} · Sahara is not a doctor`;
        if (ans.ai) {
          const chip = document.createElement('span');
          chip.className = 'a-tiny a-muted';
          chip.style.display = 'block';
          chip.textContent = `AI · ${ans.ai.mode || ans.mode || 'rules'}${ans.ai.latencyMs ? ` · ${ans.ai.latencyMs} ms` : ''}`;
          m.appendChild(chip);
        }
        m.appendChild(small);
        log.appendChild(m);
        markAiUsed('ask-sahara');
      } catch {
        typing.remove();
      }
      log.scrollTop = log.scrollHeight;
    };
    clone.addEventListener('submit', (e) => {
      e.preventDefault();
      e.stopPropagation();
      submitAsk(input.value);
      input.value = '';
    });
    $$('.ask-sugg button', box).forEach((b) => {
      b.addEventListener(
        'click',
        (e) => {
          e.stopPropagation();
          submitAsk(uiLang() === 'hi' ? b.dataset.qHi : b.dataset.qEn);
        },
        true,
      );
    });
    attachDictation(box, input, 'ask');
  }

  function attachDictation(box, input, purpose) {
    if (!input || input.parentElement?.querySelector('[data-dictate]')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'a-btn a-btn--ghost a-btn--sm';
    btn.dataset.dictate = purpose;
    btn.setAttribute('aria-label', 'Dictate');
    btn.innerHTML =
      '<svg class="ic" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
    const cap = document.createElement('p');
    cap.className = 'a-tiny a-muted';
    cap.dataset.dictateCap = purpose;
    cap.dataset.en = 'Dictation by Wispr Flow';
    cap.dataset.hi = 'Wispr Flow से डिक्टेशन';
    cap.style.display = 'none';
    input.parentElement.insertBefore(btn, input.nextSibling);
    box.appendChild(cap);
    let rec = null;
    let recording = false;
    function showCap(textEn, textHi) {
      cap.style.display = 'block';
      cap.dataset.en = textEn;
      cap.dataset.hi = textHi;
      cap.textContent = uiLang() === 'hi' ? textHi : textEn;
    }

    let webRec = null;
    const langCode = () => (uiLang() === 'hi' ? 'hi-IN' : 'en-IN');

    btn.addEventListener('click', async () => {
      // Wispr mode uses the 16 kHz WAV + JSON path below (the /dictate contract).
      const SR = !navigator.webdriver && speechRecognitionCtor();
      if (dictateMode === 'stub' && SR) {
        if (webRec) {
          webRec.stop();
          return;
        }
        webRec = new SR();
        webRec.lang = langCode();
        webRec.interimResults = false;
        webRec.maxAlternatives = 1;
        webRec.onresult = (ev) => {
          const t = ev.results?.[0]?.[0]?.transcript;
          if (t) input.value = (input.value ? input.value + ' ' : '') + t;
          showCap('Browser dictation (Web Speech)', 'ब्राउज़र डिक्टेशन (Web Speech)');
        };
        webRec.onerror = () =>
          showCap(
            'Dictation needs the Wispr key — type instead',
            'डिक्टेशन के लिए Wispr key चाहिए — टाइप करें',
          );
        webRec.onend = () => {
          webRec = null;
          btn.setAttribute('aria-pressed', 'false');
        };
        btn.setAttribute('aria-pressed', 'true');
        webRec.start();
        return;
      }
      if (dictateMode === 'stub') {
        showCap(
          'Dictation needs the Wispr key — type instead',
          'डिक्टेशन के लिए Wispr key चाहिए — टाइप करें',
        );
        return;
      }
      if (recording && rec) {
        rec.stop(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const proc = ctx.createScriptProcessor(4096, 1, 1);
        const chunks = [];
        let autoStopped = false;
        proc.onaudioprocess = (e) => chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));
        src.connect(proc);
        proc.connect(ctx.destination);
        recording = true;
        btn.setAttribute('aria-pressed', 'true');
        cap.style.display = 'none';
        const stopAt = setTimeout(() => {
          autoStopped = true;
          rec?.stop(true);
        }, 30000);
        rec = {
          stop: async (fromLimit) => {
            clearTimeout(stopAt);
            proc.disconnect();
            stream.getTracks().forEach((t) => t.stop());
            recording = false;
            btn.setAttribute('aria-pressed', 'false');
            if (fromLimit || autoStopped) {
              showCap('Recording stopped at 30 seconds', 'रिकॉर्डिंग 30 सेकंड पर रुकी');
            }
            const wav = floatTo16kWav(chunks, ctx.sampleRate);
            const b64 = await blobToBase64(wav);
            try {
              const r = await api.post('/dictate', {
                audio: b64,
                lang: uiLang(),
                purpose,
              });
              if (r.mode === 'wispr' && r.text) {
                input.value = (input.value ? input.value + ' ' : '') + r.text;
                showCap('Dictation by Wispr Flow', 'Wispr Flow से डिक्टेशन');
              } else if (r.mode === 'stub') {
                showCap(
                  'Dictation needs the Wispr key — type instead',
                  'डिक्टेशन के लिए Wispr key चाहिए — टाइप करें',
                );
              }
            } catch {
              showCap('Dictation failed — try again or type', 'डिक्टेशन नहीं हुआ — फिर कोशिश करें या टाइप करें');
            }
          },
        };
      } catch (err) {
        const denied = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
        showCap(
          denied ? 'Microphone permission denied' : 'Microphone unavailable',
          denied ? 'माइक की अनुमति नहीं मिली' : 'माइक नहीं मिला',
        );
      }
    });
  }

  window.SaharaWav = { floatTo16kWav: (c, r) => floatTo16kWav(c, r), blobToBase64: (b) => blobToBase64(b) };
  function floatTo16kWav(chunks, sampleRate) {
    let len = 0;
    chunks.forEach((c) => (len += c.length));
    const merged = new Float32Array(len);
    let o = 0;
    chunks.forEach((c) => {
      merged.set(c, o);
      o += c.length;
    });
    const ratio = sampleRate / 16000;
    const outLen = Math.floor(merged.length / ratio);
    const pcm = new Int16Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const s = merged[Math.floor(i * ratio)] || 0;
      pcm[i] = Math.max(-32768, Math.min(32767, s * 32768));
    }
    const buf = new ArrayBuffer(44 + pcm.length * 2);
    const v = new DataView(buf);
    const write = (off, str) => {
      for (let i = 0; i < str.length; i++) v.setUint8(off + i, str.charCodeAt(i));
    };
    write(0, 'RIFF');
    v.setUint32(4, 36 + pcm.length * 2, true);
    write(8, 'WAVE');
    write(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);
    v.setUint16(22, 1, true);
    v.setUint32(24, 16000, true);
    v.setUint32(28, 32000, true);
    v.setUint16(32, 2, true);
    v.setUint16(34, 16, true);
    write(36, 'data');
    v.setUint32(40, pcm.length * 2, true);
    let p = 44;
    for (let i = 0; i < pcm.length; i++, p += 2) v.setInt16(p, pcm[i], true);
    return new Blob([buf], { type: 'audio/wav' });
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1]);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
  }

  function disconnectLive() {
    if (liveReconnectTimer) clearTimeout(liveReconnectTimer);
    liveSource?.close();
    liveSource = null;
  }

  function connectLive() {
    disconnectLive();
    const id = elderId || localStorage.getItem(ELDER_KEY);
    if (!id) return;
    const path = liveEndpoint;
    const lastQ = liveLastEventId ? `&lastEventId=${encodeURIComponent(liveLastEventId)}` : '';
    const url = `${API}${path}?elderId=${encodeURIComponent(id)}${lastQ}`;
    liveSource = new EventSource(url);
    setSseStatus('live');
    const onPayload = (ev) => {
      if (ev.lastEventId) liveLastEventId = ev.lastEventId;
      try {
        forwardLiveEvent(JSON.parse(ev.data));
      } catch {
        /* ignore */
      }
    };
    liveSource.addEventListener('call', onPayload);
    ['call.started', 'call.step', 'call.dtmf', 'call.stop9', 'call.pain', 'call.guardrail', 'call.ended', 'whatsapp.queued', 'whatsapp.sent', 'summary.ready', 'state.changed'].forEach((name) => {
      liveSource.addEventListener(name, onPayload);
    });
    let switched = false;
    liveSource.onerror = () => {
      disconnectLive();
      if (path === '/stream' && !switched) {
        switched = true;
        liveEndpoint = '/live';
        connectLive();
        return;
      }
      setSseStatus('reconnect');
      liveReconnectTimer = setTimeout(connectLive, 2800);
    };
  }

  async function syncSetupIfNeeded() {
    const synced = localStorage.getItem(SYNC_KEY);
    const raw = readSetup();
    if (!raw.callname || !raw.ywa) return;
    if (synced === raw.pphone + raw.callname && elderId) return;
    try {
      const res = await api.post('/setup', setupPayload(raw));
      elderId = res.elderId;
      localStorage.setItem(ELDER_KEY, elderId);
      localStorage.setItem(SYNC_KEY, String(raw.pphone) + raw.callname);
      fillSetupDone(res, raw);
    } catch (e) {
      const form = $('[data-setup-step]');
      if (form && e.data?.error) showFieldError(form, typeof e.data.error === 'string' ? e.data.error : JSON.stringify(e.data.error));
    }
  }

  function fillSetupDone(res, raw) {
    const sum = $('[data-summary]');
    if (!sum) return;
    const set = (k, v, hi) => {
      const el = $(`[data-sum=${k}]`, sum);
      if (!el) return;
      el.dataset.en = v;
      el.dataset.hi = hi ?? v;
      el.textContent = uiLang() === 'hi' ? el.dataset.hi : el.dataset.en;
    };
    set('callname', raw.callname, raw.callname === 'Papa ji' ? 'पापा जी' : raw.callname);
    if (raw.pphone) set('pphone', '+91 ' + String(raw.pphone).replace(/(\d{5})(\d{5})/, '$1 $2'));
    const LN = { hi: 'हिन्दी', pa: 'ਪੰਜਾਬੀ', en: 'English' };
    set('lang', LN[raw.lang] || 'हिन्दी');
    const days = raw.days?.length === 7 ? 'Mon–Sun' : (raw.days || []).join(', ');
    set('time', `${raw.time || '7:30 AM'} · ${days}`);
    if (raw.ywa) set('ywa', '+91 ' + String(raw.ywa).replace(/(\d{5})(\d{5})/, '$1 $2'));
    const h = $('[data-done-title]');
    if (h) {
      h.dataset.en = `Sahara will call ${raw.callname} tomorrow at ${raw.time || '7:30 AM'}`;
      h.dataset.hi = `सहारा कल सुबह ${(raw.time || '7:30 AM').replace(' AM', '')} बजे ${raw.callname === 'Papa ji' ? 'पापा जी' : raw.callname} को कॉल करेगी`;
      h.textContent = uiLang() === 'hi' ? h.dataset.hi : h.dataset.en;
    }
  }

  async function initSetupStep4() {
    const form = $('[data-setup-step="4"]');
    if (!form) return;
    form.addEventListener(
      'submit',
      () => {
        setTimeout(() => {
          const raw = readSetup();
          api.post('/setup', setupPayload(raw)).then((res) => {
            elderId = res.elderId;
            localStorage.setItem(ELDER_KEY, elderId);
            localStorage.setItem(SYNC_KEY, String(raw.pphone) + raw.callname);
          }).catch(() => {});
        }, 0);
      },
      true,
    );
  }

  async function initParents() {
    const form = $('[data-parent-settings]');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      const id = elderId || localStorage.getItem(ELDER_KEY);
      if (!id) return;
      const fd = new FormData(form);
      const body = Object.fromEntries(fd.entries());
      try {
        await api.patch(`/elders/${id}`, body);
        const btn = $('[type=submit]', form);
        if (btn?.dataset.toastEn) {
          document.dispatchEvent(
            new CustomEvent('sahara:toast', { detail: { en: btn.dataset.toastEn, hi: btn.dataset.toastHi } }),
          );
        }
      } catch {
        /* keep demo toast from app.js if patch fails */
      }
    }, true);
  }

  function wireVoicenotePlayer(vn, audioUrl) {
    const btn = $('button', vn);
    if (!btn) return;
    const clone = btn.cloneNode(true);
    btn.replaceWith(clone);
    const PLAY =
      '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    const PAUSE =
      '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
    let audio;
    clone.addEventListener('click', (e) => {
      e.stopImmediatePropagation();
      if (!audioUrl) return;
      if (!audio) {
        audio = new Audio(audioUrl);
        audio.addEventListener('ended', () => {
          vn.classList.remove('is-playing');
          clone.innerHTML = PLAY;
        });
      }
      if (!audio.paused) {
        audio.pause();
        vn.classList.remove('is-playing');
        clone.innerHTML = PLAY;
        return;
      }
      audio.play().catch(() => {});
      vn.classList.add('is-playing');
      clone.innerHTML = PAUSE;
    });
  }

  async function initWeekly() {
    const id = elderId || localStorage.getItem(ELDER_KEY);
    if (!id || !location.pathname.includes('weekly-report.html')) return;
    try {
      const r = await api.get(`/summaries/weekly?elderId=${encodeURIComponent(id)}`);
      const stats = r.stats;
      if (stats) {
        const head = $('.d-head .a-h1');
        if (head) {
          const en = `Papa ji's week: ${stats.sessionsDone} of ${Math.max(stats.sessionDays, 7)} mornings, ${stats.minutesTotal} minutes moving`;
          const hi = `पापा जी का हफ़्ता: ${Math.max(stats.sessionDays, 7)} में से ${stats.sessionsDone} सुबह, ${stats.minutesTotal} मिनट कसरत`;
          head.dataset.en = en;
          head.dataset.hi = hi;
          head.textContent = uiLang() === 'hi' ? hi : en;
        }
        const mins = $('[data-bind="weekly.minutes"]');
        if (mins) mins.textContent = String(stats.minutesTotal);
        const mornings = $('[data-bind="weekly.mornings"]');
        if (mornings) mornings.textContent = `${stats.sessionsDone}/${Math.max(stats.sessionDays, 7)}`;
        const pill = $('[data-bind="weekly.calls-pill"]');
        if (pill) {
          const en = `Written from ${stats.sessionsDone} calls`;
          const hi = `${stats.sessionsDone} कॉल से लिखा गया`;
          pill.dataset.en = en;
          pill.dataset.hi = hi;
          pill.textContent = uiLang() === 'hi' ? hi : en;
        }
      }
      if (r.summary?.text) {
        const tEn = pickTri(r.summary.text) || r.summary.text.en;
        const tHi = r.summary.text.hi || tEn;
        const sumEl = $('[data-bind="weekly.summary-text"]');
        if (sumEl) {
          sumEl.dataset.en = r.summary.text.en || tEn;
          sumEl.dataset.hi = r.summary.text.hi || tHi;
          sumEl.textContent = uiLang() === 'hi' ? sumEl.dataset.hi : sumEl.dataset.en;
        }
        const primary = $('[data-voicenote][data-bind="weekly.voice"]') || $('.a-card .vn[data-voicenote]');
        if (primary) {
          primary.dataset.sayEn = r.summary.text.en || tEn;
          primary.dataset.sayHi = r.summary.text.hi || tHi;
        }
        $$('[data-voicenote]').forEach((vn) => {
          if (!vn.dataset.sayEn) vn.dataset.sayEn = r.summary.text.en || tEn;
          if (!vn.dataset.sayHi) vn.dataset.sayHi = r.summary.text.hi || tHi;
        });
        const voiceLab = $('[data-bind="weekly.voice-source"]');
        if (voiceLab) {
          const sarvam = r.audioAvailable;
          voiceLab.dataset.en = sarvam ? 'Voice: Sarvam' : 'Voice: your browser';
          voiceLab.dataset.hi = sarvam ? 'आवाज़: Sarvam' : 'आवाज़: आपका ब्राउज़र';
          voiceLab.textContent = uiLang() === 'hi' ? voiceLab.dataset.hi : voiceLab.dataset.en;
        }
        if (r.audioAvailable && r.summary.id) {
          const url = `/api/v3/summaries/${r.summary.id}/audio`;
          const vn = $('[data-voicenote][data-bind="weekly.voice"]') || $('[data-voicenote]');
          if (vn) wireVoicenotePlayer(vn, url);
        }
      }
    } catch {
      /* stub */
    }
  }

  async function loadDashboardMessages() {
    const id = elderId || localStorage.getItem(ELDER_KEY);
    const wa = $('[data-wa][data-bind="dashboard.wa"]');
    if (!id || !wa) return;
    try {
      const r = await api.get(`/messages?elderId=${encodeURIComponent(id)}`);
      if (!Array.isArray(r.messages) || !r.messages.length) return;
      const body = wa.querySelector('.wa-body') || wa;
      body.querySelectorAll('.wa-msg[data-api]').forEach((n) => n.remove());
      r.messages.slice(-8).forEach((m) => {
        const kind = m.waKind || m.kind;
        prependWaMessage(wa, m.body, {
          kind,
          messageId: m.id,
          waUrl: m.waMeUrl,
          warn: kind === 'stop' || kind === 'red_flag',
        });
        const last = wa.querySelector('.wa-msg:last-child');
        if (last) {
          last.dataset.id = m.id;
          last.dataset.api = '1';
        }
      });
      wa.hidden = false;
    } catch {
      /* keep static demo */
    }
  }

  async function initPhysio() {
    if (!location.pathname.includes('physio.html')) return;
    try {
      const people = await api.get('/clinician/people');
      const tbody = $('[data-patients]');
      if (tbody && Array.isArray(people.patients)) {
        tbody.innerHTML = people.patients
          .map(
            (p) =>
              `<tr tabindex="0"><td><b>${p.name}</b></td><td>${p.program || ''}</td><td>${p.week || ''}</td><td>${p.adherence || ''}</td><td>${p.pain || ''}</td><td>${p.status || ''}</td></tr>`,
          )
          .join('');
      }
    } catch {
      /* demo rows remain */
    }
    const noteForm = $('[data-note-form]');
    if (noteForm) {
      attachDictation(noteForm, $('textarea', noteForm), 'physio_note');
      noteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = $('textarea', noteForm)?.value;
        if (!text) return;
        try {
          await api.post('/clinician/notes', { text, elderId: elderId || localStorage.getItem(ELDER_KEY) });
        } catch {
          /* */
        }
      });
    }
    const planForm = $('[data-plan-form]');
    if (planForm) {
      planForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        /* PATCH when program id known */
        const prog = lastState?.program?.id;
        if (prog) {
          try {
            await api.patch(`/programs/${prog}`, { stub: true });
          } catch {
            /* */
          }
        }
      });
    }
    $$('[data-toast-en]').forEach((btn) => {
      if (btn.textContent?.includes('CSV') || btn.dataset.toastEn?.includes('CSV')) {
        btn.addEventListener('click', async (e) => {
          if (!lastState?.program?.id) return;
          e.preventDefault();
          window.open(`/api/v3/reports/physio/${lastState.program.id}?format=csv`, '_blank');
        });
      }
    });
    const planFormEl = $('[data-plan-form]');
    if (planFormEl && !planFormEl.querySelector('[data-pacing-card]')) {
      const card = document.createElement('div');
      card.className = 'pe-card';
      card.dataset.pacingCard = '1';
      card.innerHTML =
        `<p class="a-label">${featureBadgeHtml('rehab-personalizer')} ${featureBadgeHtml('adaptive-pacing')}</p>` +
        '<p class="a-small" data-en="Next session: seated upper-body, +2 arm raises. Knee lifts stay paused until pain ≤2 for 3 days." data-hi="अगला सत्र: बैठकर ऊपरी शरीर, +2 हाथ ऊपर। घुटने की कसरत तब तक रुकी जब तक 3 दिन दर्द ≤2।">Next session: seated upper-body, +2 arm raises. Knee lifts stay paused until pain ≤2 for 3 days.</p>' +
        '<p class="a-tiny a-muted" data-en="Needs Dr. Neha Mehta review if pain ≥4 twice this week." data-hi="इस हफ़्ते दो बार दर्द ≥4 हो तो डॉ. नेहा मेहता की समीक्षा ज़रूरी।">Needs Dr. Neha Mehta review if pain ≥4 twice this week.</p>';
      planFormEl.prepend(card);
    }
  }

  function wireSaharaAudioVoicenotes() {
    if (!window.SaharaAudio?.play) return;
    $$('[data-voicenote]').forEach((vn) => {
      const btn = $('button', vn);
      if (!btn || btn.dataset.saharaWired) return;
      btn.dataset.saharaWired = '1';
      const clone = btn.cloneNode(true);
      btn.replaceWith(clone);
      clone.addEventListener('click', (e) => {
        e.stopImmediatePropagation();
        const replay = vn.dataset.replay === 'call';
        const src = replay ? '/demo/replay-call.mp3' : null;
        if (src) {
          window.SaharaAudio.play(src, {
            onended: () => vn.classList.remove('is-playing'),
          });
          vn.classList.add('is-playing');
          markAiUsed('sarvam-voice');
          return;
        }
      }, true);
    });
  }

  function wireCallTimelineTrace() {
    const tl = $('main .tl');
    if (!tl || tl.querySelector('[data-trace-open]')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'a-btn a-btn--ghost a-btn--sm';
    btn.dataset.traceOpen = '1';
    btn.innerHTML = '<span data-en="Why did Sahara do that?" data-hi="सहारा ने ऐसा क्यों किया?">Why did Sahara do that?</span>';
    btn.addEventListener('click', () => openTraceDrawer(activeCallId || 'demo-call'));
    tl.parentElement?.appendChild(btn);
  }

  function addVoiceRecorder() {
    if (!location.pathname.includes('dashboard.html')) return;
    const hero = $('.d-hero .vn');
    if (!hero || $('[data-bind="voice-recorder"]')) return;
    const wrap = document.createElement('div');
    wrap.dataset.bind = 'voice-recorder';
    wrap.style.marginTop = '12px';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'a-btn a-btn--ghost a-btn--sm';
    btn.dataset.en = 'Record a 10-second hello';
    btn.dataset.hi = '10 सेकंड का हैलो रिकॉर्ड करें';
    btn.textContent = uiLang() === 'hi' ? btn.dataset.hi : btn.dataset.en;
    wrap.appendChild(btn);
    hero.parentElement.appendChild(wrap);
    let media;
    btn.addEventListener('click', async () => {
      if (media) {
        media.stop();
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const parts = [];
      rec.ondataavailable = (ev) => parts.push(ev.data);
      rec.onstop = async () => {
        const blob = new Blob(parts, { type: 'audio/webm' });
        const b64 = await blobToBase64(blob);
        await api.post('/voice-notes', {
          elderId: elderId || localStorage.getItem(ELDER_KEY),
          audio: b64,
          durationSec: 10,
        });
        stream.getTracks().forEach((t) => t.stop());
        media = null;
      };
      media = rec;
      rec.start();
      setTimeout(() => rec.stop(), 10000);
    });
  }

  async function initLiveStage() {
    if (!location.pathname.includes('live.html')) return;
    const sim = $('[data-sim][data-live-stage]');
    if (sim) sim.dataset.autoplay = '';
    const chip = $('[data-bind="live.rung"]');
    if (chip && healthInfo) {
      const lab = telephonyLabel(telephonyRung);
      chip.textContent = uiLang() === 'hi' ? lab.hi : lab.en;
    }
    const callBtn = $('[data-bind="live.call"]');
    callBtn?.addEventListener('click', async () => {
      const id = elderId || localStorage.getItem(ELDER_KEY);
      const res = await api.post('/calls/start', { elderId: id, carrier: 'auto', reason: 'manual' });
      activeCallId = res.callId;
      telephonyRung = res.carrier || telephonyRung;
      if (res.carrier === 'fake' || res.carrier === 'browser') {
        try {
          const st = await api.post('/telephony/fake/start', { elderId: id });
          activeCallId = st.callId || activeCallId;
        } catch {
          /* */
        }
      }
      forwardLiveEvent({ kind: 'call.ringing', data: {}, callId: activeCallId });
    });
    const resetBtn = $('[data-bind="live.reset"]');
    resetBtn?.addEventListener('click', async () => {
      await api.post('/demo/reset', {});
      activeCallId = null;
      location.reload();
    });
    if (liveKeyHandler) document.removeEventListener('sahara:dtmf', liveKeyHandler);
    liveKeyHandler = async (e) => {
      const digit = e.detail?.digit;
      if (!digit || !activeCallId) return;
      if (telephonyRung !== 'fake' && telephonyRung !== 'browser') return;
      try {
        const out = await api.post(`/telephony/fake/${activeCallId}/input`, { type: 'dtmf', digit });
        (out.events || out.output?.events || []).forEach((ev) => forwardLiveEvent(ev));
        if (out.say || out.output?.say) {
          out.say?.forEach?.((s) => forwardLiveEvent({ kind: 'step.started', data: { text: s.text } }));
          out.output?.say?.forEach?.((s) => forwardLiveEvent({ kind: 'step.started', data: { text: s.text } }));
        }
        if (digit === '9') forwardLiveEvent({ kind: 'stop.keypad', data: { ms: 24 } });
      } catch {
        if (digit === '9') forwardLiveEvent({ kind: 'stop.keypad', data: { ms: 24 } });
      }
    };
    document.addEventListener('sahara:dtmf', liveKeyHandler);
    connectLive();
  }

  function wireSimKeys() {
    document.querySelectorAll('[data-sim][data-live-stage]').forEach((root) => {
      root.addEventListener(
        'click',
        (e) => {
          const key = e.target.closest('[data-key]')?.dataset?.key;
          if (key && /^[0-9]$/.test(key)) {
            document.dispatchEvent(new CustomEvent('sahara:dtmf', { detail: { digit: key, user: true } }));
          }
        },
        true,
      );
    });
  }

  async function boot() {
    const isStage =
      /\bstage=1\b/.test(location.search) || localStorage.getItem(STAGE_KEY) === '1' || location.pathname.includes('live.html');
    const role = location.pathname.includes('physio.html') ? 'clinician' : 'family';
    const sess = await api.post('/demo/session', { role, stage: isStage });
    elderId = sess.elderId || localStorage.getItem(ELDER_KEY);
    if (elderId) localStorage.setItem(ELDER_KEY, elderId);
    healthInfo = await api.get('/health');
    telephonyRung =
      healthInfo.telephony === 'auto' || !healthInfo.telephony
        ? lastState?.modes?.telephony || 'fake'
        : healthInfo.telephony;
    const wispr = healthInfo?.providers?.wispr;
    dictateMode = wispr?.configured && wispr?.stub === false ? 'wispr' : 'stub';
    await loadFeatures();
    mountAppChrome();

    window.Sahara = {
      api,
      elderId,
      health: healthInfo,
      refreshState,
      state: () => lastState,
      features: () => featuresPayload,
      live: { connect: connectLive, disconnect: disconnectLive },
    };

    decorateExistingWa();
    wireSaharaAudioVoicenotes();
    await initSetupStep4();
    if ($('[data-summary]')) await syncSetupIfNeeded();
    if (location.pathname.includes('dashboard.html')) {
      $$('[data-wa]').forEach((w) => w.setAttribute('data-bind', 'dashboard.wa'));
      await refreshState();
      await loadDashboardMessages();
      bindAsk();
      connectLive();
      addVoiceRecorder();
      wireCallTimelineTrace();
    }
    await initParents();
    await initWeekly();
    await initPhysio();
    wireSimKeys();
    await initLiveStage();
    document.documentElement.dataset.saharaApi = 'live';
  }

  async function probe() {
    try {
      await fetchJson(API + '/health', { timeoutMs: 1500 });
      online = true;
      await boot();
    } catch {
      online = false;
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', probe);
  else probe();
})();