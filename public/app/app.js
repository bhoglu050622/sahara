/* Sahara app screens — behaviour. Owner: app builder. Works with /shared/site.js (theme, lang, reveal) and degrades without it. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const L = () => (root.lang === 'hi' ? 'hi' : 'en');
  const pick = (el, k = '') => el.getAttribute(`data-${L()}${k}`) || el.getAttribute(`data-en${k}`) || '';
  const KEY = 'sahara-setup';
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...store.get(), ...o })); } catch {} } };
  const mk = (tag, cls, en, hi) => { const n = document.createElement(tag); if (cls) n.className = cls; if (en != null) { n.dataset.en = en; n.dataset.hi = hi ?? en; n.textContent = L() === 'hi' ? (hi ?? en) : en; } return n; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- language refresh for things site.js doesn't own (placeholders on late nodes, svg text) ---- */
  function relang(scope = document) {
    $$('[data-en]', scope).forEach(el => { if (el.children.length === 0) el.textContent = pick(el); });
    $$('[data-en-placeholder]', scope).forEach(el => el.placeholder = pick(el, '-placeholder'));
    $$('[data-en-aria-label]', scope).forEach(el => el.setAttribute('aria-label', pick(el, '-aria-label')));
    $$('[data-en-html]', scope).forEach(el => el.innerHTML = pick(el, '-html'));
  }
  document.addEventListener('sahara:lang', () => setTimeout(() => relang(), 0));
  new MutationObserver(() => relang()).observe(root, { attributes: true, attributeFilter: ['lang'] });
  // If shared layer is absent, provide minimal toggles.
  setTimeout(() => {
    if (!$('[data-site-header] *')) {
      $$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => { root.dataset.theme = root.dataset.theme === 'night' ? 'day' : 'night'; localStorage.setItem('sahara-theme', root.dataset.theme); }));
      $$('[data-lang-toggle]').forEach(b => b.addEventListener('click', () => { root.lang = L() === 'hi' ? 'en' : 'hi'; localStorage.setItem('sahara-lang', root.lang); }));
    }
  }, 600);
  if (L() === 'hi') relang();

  /* ---- reveal (own observer; harmless if shared also adds .is-in) ---- */
  root.classList.add('js-reveal');
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal, .chart, .streak, [data-wa]').forEach(el => io.observe(el));
  // WhatsApp messages appear one by one when the phone scrolls into view
  const waIO = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { showWA(en.target); waIO.unobserve(en.target); } }), { threshold: .2 });
  function showWA(wa) { $$('.wa-msg', wa).forEach((m, i) => { m.classList.remove('is-shown'); setTimeout(() => m.classList.add('is-shown'), reduce ? 0 : 250 + i * 650); }); }
  $$('[data-wa]').forEach(w => { if (!w.closest('[hidden]')) waIO.observe(w); });

  /* ---- toast ---- */
  let toastEl;
  function toast(en, hi) {
    toastEl ??= Object.assign(document.createElement('div'), { role: 'status' });
    toastEl.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%) translateY(20px);background:var(--neel);color:var(--chalk);padding:14px 22px;border-radius:999px;font-weight:600;box-shadow:var(--shadow-lg);z-index:60;opacity:0;transition:all .4s cubic-bezier(.22,1,.36,1);max-width:90vw;text-align:center';
    document.body.append(toastEl);
    toastEl.textContent = '✓  ' + (L() === 'hi' ? hi : en);
    requestAnimationFrame(() => { toastEl.style.opacity = 1; toastEl.style.transform = 'translateX(-50%)'; });
    clearTimeout(toast.t); toast.t = setTimeout(() => { toastEl.style.opacity = 0; toastEl.style.transform = 'translateX(-50%) translateY(20px)'; }, 2600);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-toast-en]');
    if (b && b.type !== 'submit') { e.preventDefault(); toast(b.dataset.toastEn, b.dataset.toastHi); }
    const d = e.target.closest('[data-dismiss]');
    if (d) { const c = d.closest('.a-card'); c.style.transition = 'opacity .4s, transform .4s'; c.style.opacity = .35; c.style.transform = 'scale(.98)'; d.disabled = true; toast('Marked as seen. Sahara keeps watching.', 'देख लिया। सहारा नज़र रखती रहेगी।'); }
    if (e.target.closest('[data-print]')) window.print();
    const a = e.target.closest('a[href="#"]'); if (a) { e.preventDefault(); toast('Demo: this would open in the full app', 'डेमो: यह पूरे ऐप में खुलेगा'); }
  });

  /* ---- voice notes: animated playback + real speech where the browser has a voice ---- */
  let playing = null;
  function stopVN(vn) { if (!vn) return; cancelAnimationFrame(vn._raf); vn.classList.remove('is-playing'); $$('.bars i', vn).forEach(i => i.classList.remove('on')); $('time', vn).textContent = fmt(+vn.dataset.dur); $('button', vn).innerHTML = PLAY; try { speechSynthesis.cancel(); } catch {} if (playing === vn) playing = null; }
  const PLAY = '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE = '<svg class="ic" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
  const fmt = s => `0:${String(Math.max(0, Math.round(s))).padStart(2, '0')}`;
  $$('[data-voicenote]').forEach(vn => {
    $('button', vn).addEventListener('click', () => {
      if (playing === vn) return stopVN(vn);
      stopVN(playing); playing = vn;
      const dur = +vn.dataset.dur, bars = $$('.bars i', vn), t0 = performance.now();
      vn.classList.add('is-playing'); $('button', vn).innerHTML = PAUSE;
      try {
        const text = L() === 'hi' ? vn.dataset.sayHi : vn.dataset.sayEn;
        const u = new SpeechSynthesisUtterance(text); const want = /[\u0A00-\u0A7F]/.test(text) ? 'pa' : (L() === 'hi' ? 'hi' : 'en-IN');
        const v = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(want.toLowerCase())) || speechSynthesis.getVoices().find(v => v.lang.startsWith('hi'));
        if (v) { u.voice = v; u.lang = v.lang; } u.rate = .92; speechSynthesis.speak(u);
      } catch {}
      const step = now => { const p = Math.min(1, (now - t0) / (dur * 1000)); bars.forEach((b, i) => b.classList.toggle('on', i / bars.length <= p)); $('time', vn).textContent = fmt(dur * (1 - p)); if (p < 1) vn._raf = requestAnimationFrame(step); else stopVN(vn); };
      vn._raf = requestAnimationFrame(step);
    });
  });

  /* ---- situations switcher ---- */
  const tabs = $$('[data-sit]');
  function selectSit(btn, focus) {
    tabs.forEach(b => { const on = b === btn; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; const p = $('#' + b.getAttribute('aria-controls')); p.hidden = !on; p.classList.toggle('is-active', on); if (on) { stopVN(playing); $$('[data-wa]', p).forEach(showWA); $$('.reveal', p).forEach(r => r.classList.add('is-in')); } });
    if (focus) btn.focus(); history.replaceState(null, '', '#' + btn.dataset.sit);
  }
  tabs.forEach((b, i) => { b.addEventListener('click', () => selectSit(b)); b.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); selectSit(tabs[(i + d + tabs.length) % tabs.length], true); } }); });
  if (tabs.length) { const h = location.hash.slice(1); selectSit(tabs.find(b => b.dataset.sit === h) || tabs[0]); }

  /* ---- Ask Sahara (demo answers grounded in the demo calls) ---- */
  const ANS = [
    [/week|hafta|हफ़्ता|हफ्ता/i, 'This week Papa ji moved on 6 of 7 mornings, 54 minutes in total. Thursday was his best day (10 min, cheerful). Friday he chose rest.', 'इस हफ़्ते पापा जी ने 7 में से 6 सुबह कसरत की, कुल 54 मिनट। गुरुवार सबसे अच्छा रहा (10 मिनट, खुश)। शुक्रवार उन्होंने आराम चुना।', '6 calls'],
    [/knee|ghut|घुट/i, 'He mentioned knee pain on Tue, Sat and Mon, always "thoda" (mild). Since knee lifts were paused, the last 4 mornings had no knee mentions. Worth a mention to his doctor.', 'उन्होंने मंगल, शनि और सोम को घुटने का दर्द बताया, हमेशा "थोड़ा"। घुटने की कसरत रोकने के बाद पिछली 4 सुबह कोई ज़िक्र नहीं। डॉक्टर को बताना अच्छा रहेगा।', '3 calls'],
    [/tomorrow|kal|कल|routine|plan/i, 'Tomorrow 7:30 AM in Hindi: 10 minutes of seated upper-body moves, with 2 extra arm raises. Knee lifts stay paused.', 'कल सुबह 7:30, हिन्दी में: 10 मिनट बैठकर ऊपरी शरीर की कसरत, 2 बार ज़्यादा हाथ ऊपर। घुटने की कसरत अभी बंद।', 'plan'],
    [/happy|mood|khush|खुश|मूड|sound/i, 'Mostly calm and cheerful. Brightest on Sunday when he talked about his grandson; a little tired on Tuesday after sleeping late. This is from his voice tone, not a diagnosis.', 'ज़्यादातर शांत और खुश। रविवार को पोते की बात पर सबसे खुश; मंगलवार को देर से सोने के बाद थोड़े थके। यह आवाज़ के अंदाज़ से है, निदान नहीं।', '7 calls'],
    [/pain|dard|दर्द|chest|seena|सीन/i, 'No chest pain, dizziness or falls were mentioned this month. If they ever are, Sahara stops the call and alerts you immediately.', 'इस महीने सीने में दर्द, चक्कर या गिरने का कोई ज़िक्र नहीं। अगर कभी हुआ, सहारा कॉल रोककर आपको तुरंत बताएगी।', '30 calls'],
  ];
  $$('[data-ask]').forEach(box => {
    const log = $('[data-ask-log]', box), form = $('[data-ask-form]', box), input = $('input', form);
    const ask = (q) => {
      if (!q.trim()) return;
      log.append(mk('div', 'ask-msg me', q, q));
      const typing = Object.assign(document.createElement('div'), { className: 'ask-msg bot', innerHTML: '<span class="typing"><i></i><i></i><i></i></span>' });
      log.append(typing); log.scrollTop = log.scrollHeight;
      const hit = ANS.find(a => a[0].test(q));
      setTimeout(() => {
        typing.remove();
        const m = document.createElement('div'); m.className = 'ask-msg bot';
        if (hit) { m.append(mk('span', '', hit[1], hit[2])); m.append(mk('small', '', 'From ' + hit[3] + ' · Sahara is not a doctor', hit[3].replace('calls', 'कॉल').replace('plan', 'योजना') + ' से · सहारा डॉक्टर नहीं है')); }
        else m.append(mk('span', '', "I can answer about Papa ji's moves, pain mentions, mood and schedule. Try: 'Is his knee better?'", "मैं पापा जी की कसरत, दर्द, मूड और समय के बारे में बता सकती हूँ। पूछें: 'क्या घुटना ठीक है?'"));
        log.append(m); log.scrollTop = log.scrollHeight;
      }, reduce ? 50 : 900);
    };
    form.addEventListener('submit', e => { e.preventDefault(); ask(input.value); input.value = ''; });
    $$('.ask-sugg button', box).forEach(b => b.addEventListener('click', () => ask(L() === 'hi' ? b.dataset.qHi : b.dataset.qEn)));
  });

  /* ---- countdown to next 7:30 AM IST ---- */
  $$('[data-countdown]').forEach(el => {
    const [H, M] = el.dataset.countdown.split(':').map(Number);
    const tick = () => {
      const now = new Date(), ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
      const tgt = new Date(ist); tgt.setHours(H, M, 0, 0); if (tgt <= ist) tgt.setDate(tgt.getDate() + 1);
      let s = Math.floor((tgt - ist) / 1000); const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60); s -= m * 60;
      $('[data-cd=h]', el).textContent = String(h).padStart(2, '0'); $('[data-cd=m]', el).textContent = String(m).padStart(2, '0'); $('[data-cd=s]', el).textContent = String(s).padStart(2, '0');
    };
    tick(); setInterval(tick, 1000);
  });

  /* ---- parent settings save ---- */
  $$('[data-parent-settings]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const b = $('[type=submit]', f); toast(b.dataset.toastEn, b.dataset.toastHi); }));
  $$('[data-edit-parent]').forEach(b => b.addEventListener('click', () => { const f = $('[data-parent-settings]'); f?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); f?.animate([{ boxShadow: '0 0 0 0 var(--haldi)' }, { boxShadow: '0 0 0 8px transparent' }], 700); }));

  /* ---- setup flow ---- */
  const form = $('[data-setup-step]');
  if (form) {
    const step = +form.dataset.setupStep, saved = store.get();
    // restore
    [...form.elements].forEach(el => {
      if (!el.name || !(el.name in saved) || el.type === 'file') return;
      const v = saved[el.name];
      if (el.type === 'radio') el.checked = el.value === v;
      else if (el.type === 'checkbox') el.checked = Array.isArray(v) ? v.includes(el.value) : !!v;
      else el.value = v;
    });
    // defaults that make the demo feel ready
    const def = { 1: { rel: 'Son' }, 2: { callname: 'Papa ji', ptype: 'keypad', program: 'daily' }, 3: { lang: 'hi', time: '7:30 AM', days: DAYS() } }[step] || {};
    function DAYS() { return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']; }
    Object.entries(def).forEach(([k, v]) => { if (k in saved) return; $$(`[name="${k}"]`, form).forEach(el => { if (el.type === 'checkbox') el.checked = v.includes(el.value); else if (el.type === 'radio') el.checked = el.value === v; }); });
    // progress bar animates from previous step
    const bar = $('.s-progress i'); if (bar) { const to = bar.dataset.pct; bar.style.width = Math.max(0, to - 25) + '%'; requestAnimationFrame(() => setTimeout(() => bar.style.width = to + '%', 80)); }
    if (sessionStorage.getItem('sahara-dir') === 'back') { $('.s-panel')?.classList.add('is-back'); sessionStorage.removeItem('sahara-dir'); }
    // phone fields: digits only
    $$('input[inputmode=numeric]', form).forEach(i => i.addEventListener('input', () => { i.value = i.value.replace(/\D/g, '').slice(0, 10); }));
    // voice line follows language choice
    const lines = { hi: '“नमस्ते पापा जी, चलिए आज का हल्का व्यायाम शुरू करें…”', pa: '“ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ, ਚਲੋ ਹੌਲੀ ਹੌਲੀ ਸ਼ੁਰੂ ਕਰੀਏ…”', en: '“Namaste Papa ji, shall we start today\'s gentle exercise?”' };
    const vl = $('[data-voice-line]'), vn = $('[data-voicenote]', form);
    const syncVoice = () => { const l = form.elements.lang?.value; if (vl && l) { vl.textContent = lines[l]; if (vn) { vn.dataset.sayHi = vn.dataset.sayEn = lines[l].replace(/[“”…]/g, ''); } } };
    form.addEventListener('change', syncVoice); syncVoice();
    // program → clinician block
    const clin = $('[data-clinician]');
    const syncProg = () => { if (!clin) return; const v = form.elements.program?.value; const show = !!v && v !== 'daily'; if (clin.hidden === show) { clin.hidden = !show; } $$('input,textarea', clin).forEach(i => i.disabled = !show); };
    form.addEventListener('change', syncProg); syncProg();
    const pf = $('[data-planfile]'); pf?.addEventListener('change', () => { const n = $('[data-upname]'); if (pf.files[0]) { n.dataset.en = n.dataset.hi = '✓ ' + pf.files[0].name; n.textContent = n.dataset.en; } });
    if (saved.planfile) { const n = $('[data-upname]'); if (n) { n.dataset.en = n.dataset.hi = '✓ ' + saved.planfile; n.textContent = n.dataset.en; } }
    // gentle note on step 4
    const gentle = $('[data-gentle]');
    const syncGentle = () => gentle && gentle.classList.toggle('is-on', $$('input[value=yes]:checked', form).length > 0);
    form.addEventListener('change', syncGentle); syncGentle();
    // clear error on change
    form.addEventListener('input', e => e.target.closest('.s-field')?.classList.remove('is-invalid'));
    form.addEventListener('change', e => e.target.closest('.s-field')?.classList.remove('is-invalid'));

    const validate = () => {
      const bad = [];
      $$('.s-field', form).filter(f => !f.closest('[hidden]')).forEach(f => {
        let ok = true;
        const ins = $$('input', f).filter(i => i.type !== 'file');
        const radios = ins.filter(i => i.type === 'radio'), checks = ins.filter(i => i.type === 'checkbox'), texts = ins.filter(i => !['radio', 'checkbox'].includes(i.type));
        texts.forEach(i => { if (!i.checkValidity() || !i.value.trim()) ok = false; });
        if (radios.length) { const names = [...new Set(radios.map(r => r.name))]; if (names.some(n => !radios.some(r => r.name === n && r.checked))) ok = false; }
        if (checks.length && f.dataset.field === 'days' && !checks.some(c => c.checked)) ok = false;
        if (checks.length && f.dataset.field === 'consent' && !checks.every(c => c.checked)) ok = false;
        f.classList.toggle('is-invalid', !ok); if (!ok) { bad.push(f); f.style.animation = 'none'; f.offsetHeight; f.style.animation = ''; }
      });
      return bad;
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = validate();
      if (bad.length) { (bad[0].querySelector('input:not([type=radio]):not([type=checkbox])') || bad[0].querySelector('input'))?.focus({ preventScroll: true }); bad[0].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return; }
      const data = {};
      [...form.elements].forEach(el => {
        if (!el.name) return;
        if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
        else if (el.type === 'checkbox') { if (el.name === 'days') { (data.days ??= []); if (el.checked) data.days.push(el.value); } else data[el.name] = el.checked; }
        else if (el.type === 'file') { if (el.files[0]) data[el.name] = el.files[0].name; }
        else data[el.name] = el.value.trim();
      });
      if (data.program === 'daily') { delete data.cname; delete data.cwa; }
      [...form.elements].forEach(el => { if (el.disabled && el.name) delete data[el.name]; });
      store.set(data);
      const panel = $('.s-panel'); panel.style.transition = 'opacity .3s, transform .3s'; panel.style.opacity = 0; panel.style.transform = 'translateX(-24px)';
      setTimeout(() => location.href = step < 4 ? `/app/setup-${step + 1}.html` : '/app/setup-done.html', reduce ? 0 : 280);
    });
    $$('[data-back]').forEach(a => a.addEventListener('click', () => sessionStorage.setItem('sahara-dir', 'back')));
  }

  /* ---- setup done: fill summary from saved answers + confetti ---- */
  const sum = $('[data-summary]');
  if (sum) {
    const s = store.get(), LN = { hi: 'हिन्दी', pa: 'ਪੰਜਾਬੀ', en: 'English' };
    const name = s.callname || 'Papa ji', time = s.time || '7:30 AM';
    const days = s.days && s.days.length && s.days.length < 7 ? s.days.join(', ') : 'Mon–Sun';
    const set = (k, v, hi) => { const el = $(`[data-sum=${k}]`, sum); if (el) { el.dataset.en = v; el.dataset.hi = hi ?? v; el.textContent = pick(el); } };
    const HN = { 'Papa ji': 'पापा जी', 'Papa': 'पापा', 'Maa': 'माँ', 'Biji': 'बीजी', 'Dadi': 'दादी', 'Nanaji': 'नानाजी' }, DH = { Mon: 'सोम', Tue: 'मंगल', Wed: 'बुध', Thu: 'गुरु', Fri: 'शुक्र', Sat: 'शनि', Sun: 'रवि' };
    set('callname', name, HN[name]); if (s.pphone) set('pphone', '+91 ' + s.pphone.replace(/(\d{5})(\d{5})/, '$1 $2')); set('lang', LN[s.lang] || 'हिन्दी'); set('time', `${time} · ${days}`, `सुबह ${time.replace(' AM', '')} · ${days === 'Mon–Sun' ? 'सोम–रवि' : s.days.map(d => DH[d]).join(', ')}`); if (s.ywa) set('ywa', '+91 ' + s.ywa.replace(/(\d{5})(\d{5})/, '$1 $2'));
    const h = $('[data-done-title]'); if (h) { h.dataset.en = `Sahara will call ${name} tomorrow at ${time}`; h.dataset.hi = `सहारा कल सुबह ${time.replace(' AM', '')} बजे ${HN[name] || name} को कॉल करेगी`; h.textContent = pick(h); }
    $$('[data-reset]').forEach(a => a.addEventListener('click', () => {}));
    if (!reduce) { const c = document.createElement('div'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true'); const cols = ['#F6C343', '#0F7B4F', '#14213D', '#FFEFD3']; for (let i = 0; i < 60; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = cols[i % 4]; p.style.animationDelay = Math.random() * .6 + 's'; p.style.animationDuration = 1.8 + Math.random() * 1.6 + 's'; c.append(p); } document.body.append(c); setTimeout(() => c.remove(), 4200); }
  }

  /* ---- personalisation from setup (falls back to Papa ji demo) ---- */
  const PROG = { daily: ['Daily movement', 'रोज़ की हल्की कसरत'], physio: ['Physio home plan', 'फ़िज़ियो का घरेलू प्लान'], fracture: ['After accident / fracture', 'चोट या फ्रैक्चर के बाद'], surgery: ['After surgery (knee / hip / spine)', 'सर्जरी के बाद (घुटना / कूल्हा / रीढ़)'], stroke: ['Stroke recovery', 'स्ट्रोक से रिकवरी'], fall: ['Fall prevention', 'गिरने से बचाव'], arthritis: ['Arthritis & back pain', 'गठिया और कमर दर्द'], heart: ['Heart & lung recovery', 'दिल और फेफड़ों की रिकवरी'], diabetes: ['Diabetes & BP', 'डायबिटीज़ और बीपी'] };
  const page = document.body.dataset.page;
  const S = store.get(); const qp = new URLSearchParams(location.search);
  if (['dashboard', 'situations', 'weekly-report', 'parents', 'empty'].includes(page)) {
    const HN = { 'Papa ji': 'पापा जी', Papa: 'पापा', Maa: 'माँ', Biji: 'बीजी', Dadi: 'दादी', Nanaji: 'नानाजी' };
    const LN = { hi: ['Hindi', 'हिन्दी'], pa: ['Punjabi', 'पंजाबी'], en: ['English', 'अंग्रेज़ी'] };
    const rep = [];
    if (S.callname && S.callname !== 'Papa ji' && !(page === 'parents' && S.callname === 'Biji')) rep.push(['Papa ji', S.callname, 'पापा जी', HN[S.callname] || S.callname]);
    if (S.city && !/^ludhiana$/i.test(S.city)) rep.push(['Ludhiana', S.city, 'लुधियाना', S.city]);
    if (S.time && S.time !== '7:30 AM') rep.push(['7:30 AM', S.time, 'सुबह 7:30', 'सुबह ' + S.time.replace(' AM', '')], ['at 7:30', 'at ' + S.time.replace(' AM', ''), '7:30 पर', S.time.replace(' AM', '') + ' पर']);
    if (S.lang && S.lang !== 'hi') rep.push(['Hindi', LN[S.lang][0], 'हिन्दी', LN[S.lang][1]]);
    if (rep.length) {
      const sw = (str, lang) => rep.reduce((a, r) => a.split(lang === 'hi' ? r[2] : r[0]).join(lang === 'hi' ? r[3] : r[1]), str);
      const scope = $('main') || document.body; const sub = $('.a-subbar');
      [scope, sub].filter(Boolean).forEach(sc => {
        $$('*', sc).forEach(el => {
          ['en', 'hi'].forEach(lg => { ['', '-html', '-placeholder', '-aria-label'].forEach(k => { const a = `data-${lg}${k}`; if (el.hasAttribute(a)) el.setAttribute(a, sw(el.getAttribute(a), lg)); }); });
          ['data-say-en', 'data-say-hi', 'data-q-en', 'data-q-hi'].forEach(a => { if (el.hasAttribute(a)) el.setAttribute(a, sw(el.getAttribute(a), a.endsWith('hi') ? 'hi' : 'en')); });
        });
      });
      relang();
      if (S.pphone) $$('a[href^="tel:+91942"]').forEach(a => a.href = 'tel:+91' + S.pphone);
    }
  }
  /* ---- rehab programme on dashboard ---- */
  const rehab = $('[data-rehab]');
  if (rehab) {
    const prog = qp.get('program') || S.program || 'daily';
    if (prog !== 'daily' && PROG[prog]) {
      rehab.hidden = false; requestAnimationFrame(() => rehab.classList.add('is-in'));
      const lab = $('[data-prog-label]', rehab); lab.dataset.en = PROG[prog][0]; lab.dataset.hi = PROG[prog][1];
      if (S.cname) { const n = $('[data-physio-name]', rehab); n.dataset.en = n.dataset.hi = S.cname; }
      relang(rehab);
    }
  }
  /* ---- physio view ---- */
  $$('[data-patients] tr').forEach(tr => {
    const sel = () => { $$('[data-patients] tr').forEach(r => r.classList.toggle('is-sel', r === tr)); const h = $('[data-sel-name]'); const prog = tr.children[1].firstElementChild; h.dataset.en = `${tr.dataset.patient} · ${prog.dataset.en}`; h.dataset.hi = `${tr.dataset.patientHi} · ${prog.dataset.hi}`; h.textContent = pick(h); h.animate([{ opacity: .2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 350); };
    tr.addEventListener('click', sel); tr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sel(); } });
  });
  $$('[data-stepper]').forEach(st => st.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const o = $('output', st); o.value = o.textContent = Math.max(1, Math.min(50, +o.textContent + +b.dataset.d)); }));
  $$('[data-plan-form]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const b = $('[type=submit]', f); toast(b.dataset.toastEn, b.dataset.toastHi); }));
  $$('[data-note-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const v = f.note.value.trim(); if (!v) return f.note.focus();
    const li = document.createElement('li'); li.className = 'is-new'; const tm = document.createElement('time'); tm.textContent = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); const sp = document.createElement('span'); sp.textContent = v; li.append(tm, sp);
    $('[data-notes]').prepend(li); f.reset(); toast('Note saved', 'नोट सेव हुआ');
  }));
})();
