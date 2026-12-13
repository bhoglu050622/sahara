/* Sahara info pages: safety, about, faq, contact. Owner: info builder. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lang = function () { return document.documentElement.lang === 'hi' ? 'hi' : 'en'; };
  var t = function (en, hi) { return lang() === 'hi' ? hi : en; };

  function whenVisible(el, cb, opts) {
    if (!('IntersectionObserver' in window)) { cb(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); cb(); } });
    }, opts || { threshold: 0.35 });
    io.observe(el);
  }
  function inView(el, cb) { // reports visibility continuously
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { cb(es[0].isIntersecting); }, { threshold: 0.25 }).observe(el);
  }

  /* ================= SAFETY ================= */
  function initSafety() {
    var demo = $('[data-demo="key9"]');
    if (demo) {
      var cues = $$('.i-cue', demo), ci = 0, timer = $('[data-timer]', demo), secs = 4 * 60 + 12;
      var replay = $('[data-replay]', demo), key9 = $('[data-key9]', demo);
      var visible = false, touched = false, tick = null, autoT = null;
      function fmt(s) { return ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + (s % 60)).slice(-2); }
      function startLoop() {
        stopLoop();
        tick = setInterval(function () {
          if (!visible || demo.dataset.state !== 'live') return;
          secs++; timer.textContent = fmt(secs);
          if (secs % 3 === 0) { cues[ci].classList.remove('on'); ci = (ci + 1) % cues.length; cues[ci].classList.add('on'); }
        }, 1000);
      }
      function stopLoop() { clearInterval(tick); }
      function stop(auto) {
        if (demo.dataset.state === 'stopped') return;
        if (!auto) touched = true;
        clearTimeout(autoT);
        key9.classList.add('is-down'); setTimeout(function () { key9.classList.remove('is-down'); }, 220);
        demo.dataset.state = 'stopped'; replay.hidden = false;
        if (navigator.vibrate && !auto) { try { navigator.vibrate(30); } catch (e) {} }
      }
      function reset() {
        demo.dataset.state = 'live'; replay.hidden = true; secs = 4 * 60 + 12; timer.textContent = fmt(secs);
        cues.forEach(function (c, i) { c.classList.toggle('on', i === 0); }); ci = 0; touched = true;
      }
      key9.addEventListener('click', function () { stop(false); });
      replay.addEventListener('click', reset);
      $$('.i-key[data-key]', demo).forEach(function (k) {
        k.addEventListener('pointerdown', function () { k.classList.add('is-down'); });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { k.addEventListener(ev, function () { k.classList.remove('is-down'); }); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key !== '9' || e.ctrlKey || e.metaKey || e.altKey) return;
        var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
        if (visible) stop(false);
      });
      inView(demo, function (v) {
        visible = v;
        if (!v) { clearTimeout(autoT); autoT = null; return; }
        if (!touched && demo.dataset.state === 'live' && !autoT) {
          autoT = setTimeout(function () { if (!touched && visible) stop(true); }, reduce ? 800 : 4500);
        }
      });
      startLoop();
    }
    /* words */
    var wl = $('[data-words]');
    if (wl) {
      var ws = $$('[data-word]', wl), wi = 0, wv = false;
      inView(wl, function (v) { wv = v; });
      ws.forEach(function (w) { w.addEventListener('mouseenter', function () { ws.forEach(function (x) { x.classList.remove('is-heard'); }); w.classList.add('is-heard'); }); });
      ws[0].classList.add('is-heard');
      if (!reduce) setInterval(function () {
        if (!wv) return;
        ws[wi].classList.remove('is-heard'); wi = (wi + 1) % ws.length; ws[wi].classList.add('is-heard');
      }, 1700);
    }
    /* 30s check */
    var calm = $('[data-calm]');
    if (calm) {
      var n = $('[data-count]', calm), left = 30;
      whenVisible(calm, function () {
        calm.classList.add('is-run');
        if (!reduce) setInterval(function () { left = left <= 0 ? 30 : left - 1; n.textContent = left; }, 1000);
        else n.textContent = '30';
      }, { threshold: 0.3 });
      $$('[data-ans]', calm).forEach(function (b) {
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          calm.dataset.answer = b.dataset.ans;
          $$('[data-ans]', calm).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        });
      });
      setTimeout(function () { if (!calm.dataset.answer) { calm.dataset.answer = '1'; } }, 600);
    }
    /* sub-nav active */
    var links = $$('.i-subnav a[data-phase]');
    if (links.length && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle('is-on', a.dataset.phase === e.target.dataset.phaseSec); });
        });
      }, { rootMargin: '-35% 0px -55% 0px' });
      $$('[data-phase-sec]').forEach(function (s) { io.observe(s); });
    }
  }

  /* ================= ABOUT ================= */
  function initAbout() {
    var chat = $('[data-chat]');
    if (chat) {
      $$('[data-delay-ms]', chat).forEach(function (m) { m.style.setProperty('--d', m.dataset.delayMs); });
      whenVisible(chat, function () { chat.classList.add('is-live'); }, { threshold: 0.3 });
    }
  }

  /* ================= FAQ ================= */
  function initFaq() {
    var list = $('[data-qlist]'); if (!list) return;
    var items = $$('.i-q', list), search = $('#faq-search'), cats = $$('.i-cat'), empty = $('[data-empty]');
    var nEl = $('[data-count] [data-n]'), all = $('[data-toggle-all]'), cat = 'all';
    function setOpen(q, open) {
      q.classList.toggle('is-open', open);
      $('.i-q__btn', q).setAttribute('aria-expanded', String(open));
    }
    items.forEach(function (q) {
      $('.i-q__btn', q).addEventListener('click', function () {
        var o = !q.classList.contains('is-open'); setOpen(q, o);
        if (o && history.replaceState) history.replaceState(null, '', '#' + q.id);
        syncAll();
      });
    });
    var btns = items.map(function (q) { return $('.i-q__btn', q); });
    list.addEventListener('keydown', function (e) {
      var vis = btns.filter(function (b) { return !b.closest('.i-q').classList.contains('is-hidden'); });
      var i = vis.indexOf(document.activeElement); if (i < 0) return;
      var k = e.key, to = null;
      if (k === 'ArrowDown') to = vis[(i + 1) % vis.length];
      else if (k === 'ArrowUp') to = vis[(i - 1 + vis.length) % vis.length];
      else if (k === 'Home') to = vis[0];
      else if (k === 'End') to = vis[vis.length - 1];
      if (to) { e.preventDefault(); to.focus(); }
    });
    function hay(q) {
      if (!q._h) q._h = $$('[data-en]', q).map(function (n) { return (n.dataset.en + ' ' + n.dataset.hi); }).join(' ').toLowerCase();
      return q._h;
    }
    function filter() {
      var term = (search.value || '').trim().toLowerCase(), shown = 0;
      items.forEach(function (q) {
        var okCat = cat === 'all' || q.dataset.cat === cat;
        var okTxt = !term || hay(q).indexOf(term) > -1;
        var show = okCat && okTxt; q.classList.toggle('is-hidden', !show); if (show) shown++;
      });
      nEl.textContent = shown; empty.hidden = shown !== 0; syncAll();
    }
    function syncAll() {
      var vis = items.filter(function (q) { return !q.classList.contains('is-hidden'); });
      var allOpen = vis.length && vis.every(function (q) { return q.classList.contains('is-open'); });
      all.dataset.en = allOpen ? 'Close all' : 'Open all'; all.dataset.hi = allOpen ? 'सब बंद करें' : 'सब खोलें';
      all.textContent = all.dataset[lang()]; all.dataset.state = allOpen ? 'open' : 'closed';
      all.hidden = vis.length === 0;
    }
    all.addEventListener('click', function () {
      var open = all.dataset.state !== 'open';
      items.forEach(function (q) { if (!q.classList.contains('is-hidden')) setOpen(q, open); }); syncAll();
    });
    search.addEventListener('input', filter);
    cats.forEach(function (c) {
      c.addEventListener('click', function () {
        cat = c.dataset.cat; cats.forEach(function (x) { var on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); }); filter();
      });
    });
    document.addEventListener('sahara:lang', function () { filter(); });
    $$('[data-jump]').forEach(function (l) {
      l.addEventListener('click', function (e) {
        var q = document.getElementById(l.dataset.jump); if (!q) return; e.preventDefault();
        if (q.classList.contains('is-hidden')) { search.value = ''; cat = 'all'; cats.forEach(function (x) { var on = x.dataset.cat === 'all'; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); }); filter(); }
        setOpen(q, true); syncAll(); if (history.replaceState) history.replaceState(null, '', '#' + q.id);
        q.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); $('.i-q__btn', q).focus({ preventScroll: true });
      });
    });
    var h = location.hash && $(location.hash.replace(/[^#\w-]/g, ''));
    if (h && h.classList && h.classList.contains('i-q')) { setOpen(h, true); setTimeout(function () { h.scrollIntoView({ block: 'center' }); }, 250); }
    else if (items[0]) setOpen(items[0], true);
    filter();
  }

  /* ================= CONTACT ================= */
  function initContact() {
    var form = $('[data-form]'); if (!form) return;
    var success = $('[data-success]'), msg = $('#c-msg'), cnt = $('[data-msgcount]');
    var errs = {};
    var rules = {
      'c-name': function (v) { return v.trim().length >= 2 ? '' : ['Please enter your name.', 'कृपया अपना नाम लिखिए।']; },
      'c-wa': function (v) {
        var d = v.replace(/[\s\-()]/g, '').replace(/^(\+?91|0)/, '');
        if (!v.trim()) return ['Please enter your WhatsApp number.', 'कृपया अपना WhatsApp नंबर लिखिए।'];
        return /^[6-9]\d{9}$/.test(d) ? '' : ['Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.', '6, 7, 8 या 9 से शुरू होने वाला 10 अंकों का भारतीय मोबाइल नंबर लिखिए।'];
      },
      'c-msg': function (v) { return v.trim().length >= 10 ? '' : ['Please write a few words (at least 10 characters) so we can help.', 'कृपया कुछ शब्द लिखिए (कम से कम 10 अक्षर) ताकि हम मदद कर सकें।']; },
      'c-ok': function (v, el) { return el.checked ? '' : ['Please tick the box so we can reply on WhatsApp.', 'कृपया बॉक्स चुनिए ताकि हम WhatsApp पर जवाब दे सकें।']; }
    };
    function show(id) {
      var wrap = $('[data-field="' + id + '"]'), p = $('#' + id + '-e'), el = $('#' + id), e = errs[id];
      if (!wrap || !p) return;
      if (e) { p.textContent = t(e[0], e[1]); p.hidden = false; wrap.classList.add('is-bad'); wrap.classList.remove('is-ok'); el.setAttribute('aria-invalid', 'true'); }
      else { p.hidden = true; wrap.classList.remove('is-bad'); if (el.value || el.checked) wrap.classList.add('is-ok'); el.removeAttribute('aria-invalid'); }
    }
    function check(id) { var el = $('#' + id); errs[id] = rules[id](el.value || '', el) || null; show(id); return !errs[id]; }
    Object.keys(rules).forEach(function (id) {
      var el = $('#' + id);
      el.addEventListener('blur', function () { if (el.value || errs[id] !== undefined) check(id); });
      el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', function () { if (errs[id]) check(id); });
    });
    $('#c-wa').addEventListener('input', function (e) { e.target.value = e.target.value.replace(/[^\d\s+\-()]/g, ''); });
    msg.addEventListener('input', function () { cnt.textContent = msg.value.length + '/600'; });
    document.addEventListener('sahara:lang', function () { Object.keys(errs).forEach(show); fillSuccess(); });
    function fillSuccess() {
      var name = $('#c-name').value.trim().split(/\s+/)[0] || '', wa = $('#c-wa').value.trim();
      var el = $('[data-success-text]'); if (!el) return;
      el.textContent = t('Thanks' + (name ? ', ' + name : '') + '. In the real product we would reply on WhatsApp at +91 ' + wa + ' within one working day.',
        'धन्यवाद' + (name ? ', ' + name : '') + '। असली उत्पाद में हम एक कार्यदिवस के भीतर +91 ' + wa + ' पर WhatsApp से जवाब देते।');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = null;
      Object.keys(rules).forEach(function (id) { if (!check(id) && !bad) bad = id; });
      if (bad) { $('#' + bad).focus(); return; }
      var btn = $('.i-submit', form); btn.classList.add('is-sending');
      setTimeout(function () {
        btn.classList.remove('is-sending'); fillSuccess();
        form.hidden = true; success.hidden = false; success.classList.remove('is-shown'); void success.offsetWidth; success.classList.add('is-shown'); success.focus({ preventScroll: true });
        success.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }, reduce ? 0 : 900);
    });
    $('[data-again]').addEventListener('click', function () {
      form.reset(); errs = {}; cnt.textContent = '0/600';
      $$('.i-field', form).forEach(function (f) { f.classList.remove('is-ok', 'is-bad'); });
      $$('.i-err', form).forEach(function (p) { p.hidden = true; });
      success.hidden = true; form.hidden = false; $('#c-name').focus();
    });
  }

  function boot() {
    var page = document.body.dataset.page;
    if (page === 'safety') initSafety();
    else if (page === 'about') initAbout();
    else if (page === 'faq') initFaq();
    else if (page === 'contact') initContact();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
