/* Sahara motion + illustration kit — kit.js (vanilla, no deps)
   Auto-inits every [data-kit] element on DOMContentLoaded and on DOM insertions.
   API: window.SaharaKit.init(root?) · .svg(name) · .stop(el) · .intro(el) · .reduced  */
(function(){
  'use strict';
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : {matches:false};
  var K = window.SaharaKit = window.SaharaKit || {};
  K.reduced = mq.matches;
  if (mq.addEventListener) mq.addEventListener('change', function(e){ K.reduced = e.matches; });
  var BASE = (function(){ var s=document.currentScript; return s ? s.src.replace(/kit\.js(\?.*)?$/,'') : '/kit/'; })();
  var DEVA = '०१२३४५६७८९', GURU = '੦੧੨੩੪੫੬੭੮੯';
  function toScript(str, script){ var map = script==='deva'?DEVA:script==='guru'?GURU:null; return map ? String(str).replace(/[0-9]/g,function(d){return map[d];}) : String(str); }
  K.digits = toScript;
  function h(tag, cls, html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
  function lang(){ return (document.documentElement.lang||'en').slice(0,2); }
  function pick(el, key){ var l=lang(); return el.getAttribute('data-'+l+'-'+key) || el.getAttribute('data-'+key) || ''; }
  function onView(el, cb, opts){
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ cb(e.isIntersecting, io); }); }, opts||{threshold:.25});
    io.observe(el); return io;
  }
  function once(el, cb, th){ onView(el, function(v, io){ if(v){ io && io.disconnect(); cb(); } }, {threshold: th==null?.3:th}); }

  /* ---------- SVG inliner: <div data-kit-svg="keypad-phone"></div> ---------- */
  var svgCache = {};
  K.svg = function(name){
    if (!svgCache[name]) svgCache[name] = fetch(BASE+'svg/'+name+'.svg').then(function(r){ if(!r.ok) throw new Error('kit svg '+name); return r.text(); });
    return svgCache[name];
  };
  function inlineSvg(el){
    var name = el.getAttribute('data-kit-svg'); if(!name || el.__kitSvg) return; el.__kitSvg = 1;
    return K.svg(name).then(function(txt){
      el.innerHTML = txt; var s = el.querySelector('svg');
      if (s){ s.classList.add('kit-illo'); if(el.hasAttribute('data-float')) s.classList.add('kit-illo--float');
        var t = pick(el,'title'); if(t){ s.setAttribute('role','img'); s.setAttribute('aria-label',t); } else s.setAttribute('aria-hidden','true'); }
      // SMIL micro-motion runs only while the illustration is on screen
      if (s && s.pauseAnimations){ if (K.reduced) s.pauseAnimations(); else onView(el, function(v){ el.classList.toggle('kit-paused', !v); v ? s.unpauseAnimations() : s.pauseAnimations(); }, {threshold:0}); }
      el.dispatchEvent(new CustomEvent('kit:svg', {bubbles:true}));
    }).catch(function(){});
  }

  var C = {}; // component registry

  /* ---------- Ringing phone ---------- */
  C['ringing-phone'] = function(el){
    el.classList.add('kit-ring');
    var dev = el.querySelector('.kit-ring__device');
    if (!dev){ dev = h('div','kit-ring__device'); while(el.firstChild) dev.appendChild(el.firstChild); el.appendChild(dev); }
    if (!dev.children.length){ var holder=h('div'); holder.setAttribute('data-kit-svg', el.getAttribute('data-device')||'keypad-phone'); dev.appendChild(holder); inlineSvg(holder); }
    var rings = h('div','kit-ring__rings','<i></i><i></i><i></i>'); rings.setAttribute('aria-hidden','true'); el.insertBefore(rings, dev);
    var label = null;
    function renderLabel(){
      var caller = pick(el,'caller'); if(!caller) return;
      if(!label){ label = h('div','kit-ring__label'); label.setAttribute('role','status'); el.appendChild(label); }
      var init = el.getAttribute('data-initial') || caller.trim().charAt(0);
      label.innerHTML = '<span class="kit-ring__avatar" aria-hidden="true">'+init+'</span><span>'+caller+'<small>'+pick(el,'sub')+'</small></span>';
    }
    renderLabel(); document.addEventListener('sahara:lang', renderLabel);
    var mode = el.getAttribute('data-ring') || 'auto';
    var ready = function(){ el.classList.add('is-ready'); };
    if (mode === 'hover'){ ready(); el.addEventListener('pointerenter',function(){el.classList.add('is-ringing');}); el.addEventListener('pointerleave',function(){el.classList.remove('is-ringing');}); return; }
    if (mode === 'off' || K.reduced){ ready(); return; }
    onView(el, function(v){ if(v){ setTimeout(ready, 250); el.classList.add('is-ringing'); } else el.classList.remove('is-ringing'); }, {threshold:.2});
  };

  /* ---------- Waveform (canvas, voice-like) ---------- */
  C['waveform'] = function(el){
    el.classList.add('kit-wave');
    var cv = h('canvas'); cv.setAttribute('aria-hidden','true'); el.appendChild(cv);
    var ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio||1), W=0, H=0;
    var n = +el.getAttribute('data-bars') || 36, gap = +el.getAttribute('data-gap') || 3;
    var style = el.getAttribute('data-style') || 'bars'; // bars | mirror | line
    var vals = new Float32Array(n), target = new Float32Array(n), running = false, t0 = performance.now(), raf = 0;
    function color(){ var c = el.getAttribute('data-color'); if(c) return c.indexOf('--')===0 ? getComputedStyle(el).getPropertyValue(c).trim()||'#0F7B4F' : c; return getComputedStyle(el).color || '#0F7B4F'; }
    function size(){ var r = el.getBoundingClientRect(); W=r.width; H=r.height; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); ctx.setTransform(dpr,0,0,dpr,0,0); draw(); }
    // syllable-ish envelope: bursts with pauses, like speech
    function energy(t){
      var state = el.getAttribute('data-state') || 'speaking';
      if (state==='idle') return .06; if (state==='listening') return .12 + .08*Math.sin(t*2.1);
      var syll = Math.max(0, Math.sin(t*7.3)) * .6 + Math.max(0, Math.sin(t*3.1+1)) * .4;
      var phrase = Math.sin(t*.9) > -.55 ? 1 : .12; // pauses between phrases
      return .15 + .85*syll*phrase;
    }
    function step(now){
      var t=(now-t0)/1000, e=energy(t);
      for (var i=0;i<n;i++){
        var x = i/(n-1), bell = Math.exp(-Math.pow((x-.5)*2.2,2));
        if (Math.random()<.35) target[i] = Math.min(1, e*(.35+.65*bell)*(.55+Math.random()*.6));
        vals[i] += (target[i]-vals[i]) * .22;
      }
      draw(); if(running) raf = requestAnimationFrame(step);
    }
    function draw(){
      if(!W) return; ctx.clearRect(0,0,W,H); ctx.fillStyle = ctx.strokeStyle = color();
      var bw = Math.max(2,(W - gap*(n-1))/n), mid = H/2;
      if (style==='line'){ ctx.lineWidth=2.5; ctx.lineCap='round'; ctx.beginPath();
        for (var j=0;j<=n;j++){ var v=vals[Math.min(n-1,j)], xx=j/n*W, yy=mid+Math.sin(j*.9+performance.now()/180)*v*mid*.9; j?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);} ctx.stroke(); return; }
      for (var i=0;i<n;i++){
        var bh = Math.max(bw, vals[i]*H*.94), x = i*(bw+gap), y = style==='bars-bottom' ? H-bh : mid-bh/2;
        ctx.globalAlpha = .55 + .45*vals[i];
        if (ctx.roundRect){ ctx.beginPath(); ctx.roundRect(x,y,bw,bh,bw/2); ctx.fill(); } else ctx.fillRect(x,y,bw,bh);
      }
      ctx.globalAlpha=1;
    }
    for (var i=0;i<n;i++){ vals[i]=target[i]=.12+.25*Math.exp(-Math.pow((i/(n-1)-.5)*2.2,2)); }
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(el); size();
    document.addEventListener('sahara:theme', draw); document.addEventListener('kit:theme', draw);
    if (K.reduced || el.getAttribute('data-state')==='static') return;
    onView(el, function(v){ if(v && !running){ running=true; raf=requestAnimationFrame(step); } else if(!v){ running=false; cancelAnimationFrame(raf); } }, {threshold:0});
  };

  /* ---------- WhatsApp thread ---------- */
  var TICKS = '<svg class="kit-ticks" viewBox="0 0 17 11" aria-hidden="true"><path class="t1" d="M1 6l3.2 3.2L11 2"/><path class="t2" d="M6.2 9.2L7 10l7.5-8"/></svg>';
  C['wa-bubble'] = function(el){
    el.classList.add('kit-wa');
    var title = pick(el,'title');
    if (title && !el.querySelector('.kit-wa__head')){
      var hd = h('div','kit-wa__head','<span class="kit-ring__avatar" aria-hidden="true">'+(el.getAttribute('data-initial')||title.charAt(0))+'</span><span>'+title+'<small>'+(pick(el,'subtitle')||'')+'</small></span>');
      el.insertBefore(hd, el.firstChild);
    }
    var msgs = [].slice.call(el.querySelectorAll('[data-msg]'));
    msgs.forEach(function(m){
      m.classList.add('kit-wa__msg');
      if (m.hasAttribute('data-voice')) buildVoice(m);
      var meta = h('span','kit-wa__meta', (m.getAttribute('data-time')||'') + (m.getAttribute('data-from')==='out' || m.hasAttribute('data-ticks') ? ' '+TICKS : ''));
      m.appendChild(meta);
    });
    var typing = h('div','kit-wa__typing','<i></i><i></i><i></i>'); typing.setAttribute('aria-hidden','true');
    function play(){
      var t = 0, gapMs = +el.getAttribute('data-gap') || 1100;
      msgs.forEach(function(m, i){
        var incoming = m.getAttribute('data-from') !== 'out';
        if (incoming && el.getAttribute('data-typing') !== 'off'){
          setTimeout(function(){ m.parentNode.insertBefore(typing, m); typing.offsetWidth; typing.classList.add('is-on'); }, t);
          t += 900;
          setTimeout(function(){ typing.classList.remove('is-on'); if(typing.parentNode) typing.parentNode.removeChild(typing); }, t);
        }
        setTimeout(function(){ m.classList.add('is-in'); }, t);
        setTimeout(function(){ m.classList.add('is-delivered'); }, t+500);
        setTimeout(function(){ m.classList.add('is-read'); var vp=m.__vnPlay; if(vp && el.hasAttribute('data-autoplay')) vp(); }, t+1300);
        t += gapMs;
      });
      if (el.hasAttribute('data-loop')) setTimeout(function(){ msgs.forEach(function(m){ m.classList.remove('is-in','is-delivered','is-read'); }); setTimeout(play, 600); }, t + (+el.getAttribute('data-loop')||5000));
    }
    if (K.reduced){ msgs.forEach(function(m){ m.classList.add('is-in','is-delivered','is-read'); }); return; }
    once(el, play, .35);
  };
  function buildVoice(m){
    var dur = m.getAttribute('data-voice') || '0:30', p = dur.split(':'), secs = (+p[0])*60 + (+p[1]||0);
    var vn = h('div','kit-vn'), bars = '';
    for (var i=0;i<30;i++){ var v = 25 + Math.round(70*Math.abs(Math.sin(i*1.7)*Math.cos(i*.43))); bars += '<span style="--h:'+v+'%"></span>'; }
    vn.innerHTML = '<button class="kit-vn__play" type="button" aria-label="Play voice note"><svg viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z"/></svg></button><div class="kit-vn__track">'+bars+'<i class="kit-vn__dot"></i></div><span class="kit-vn__time">'+dur+'</span>';
    m.insertBefore(vn, m.firstChild);
    var btn = vn.querySelector('button'), spans = vn.querySelectorAll('.kit-vn__track span'), dot = vn.querySelector('.kit-vn__dot'), track = vn.querySelector('.kit-vn__track'), timeEl = vn.querySelector('.kit-vn__time');
    var playing=false, start=0, prog=0, raf=0, demoLen = Math.min(secs, +m.getAttribute('data-demo-seconds')||6) * 1000;
    var PLAY='<svg viewBox="0 0 14 14"><path d="M3 1.5v11l9-5.5z"/></svg>', PAUSE='<svg viewBox="0 0 14 14"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z"/></svg>';
    function fmt(s){ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+('0'+s%60).slice(-2); }
    function frame(now){
      prog = Math.min(1, (now-start)/demoLen);
      dot.style.transform = 'translateX('+(prog*track.clientWidth)+'px)';
      var k = Math.floor(prog*spans.length); for (var i=0;i<spans.length;i++) spans[i].classList.toggle('on', i<k);
      timeEl.textContent = fmt(prog*secs);
      if (prog<1 && playing) raf=requestAnimationFrame(frame); else if (prog>=1){ playing=false; btn.innerHTML=PLAY; setTimeout(function(){ timeEl.textContent=dur; dot.style.transform=''; for (var i=0;i<spans.length;i++) spans[i].classList.remove('on'); }, 1200); }
    }
    function toggle(){
      if (playing){ playing=false; cancelAnimationFrame(raf); btn.innerHTML=PLAY; btn.setAttribute('aria-label','Play voice note'); return; }
      playing=true; if(prog>=1) prog=0; start = performance.now() - prog*demoLen; btn.innerHTML=PAUSE; btn.setAttribute('aria-label','Pause voice note'); raf=requestAnimationFrame(frame);
    }
    btn.addEventListener('click', toggle); m.__vnPlay = function(){ if(!playing) toggle(); };
  }

  /* ---------- Sky ---------- */
  var CLOUD = '<svg viewBox="0 0 220 80" aria-hidden="true"><defs><linearGradient id="kcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#FFF1D6"/></linearGradient></defs><path fill="url(#kcg)" d="M30 66c-14 0-24-8-24-19s10-19 23-19c3-15 17-25 33-25 13 0 25 7 30 18 5-4 12-6 19-6 16 0 29 11 31 25 2 0 4-1 6-1 13 0 22 7 22 15 0 7-6 12-14 12z"/><path fill="#F2DDB4" opacity=".55" d="M30 66c-10 0-17-4-20-10 6 3 14 4 22 4h146c6 0 11-1 15-3-3 6-9 9-17 9z"/></svg>';
  var BIRD = '<svg viewBox="0 0 26 12" aria-hidden="true"><path d="M1 8C5 3 9 3 13 8c4-5 8-5 12 0" fill="none" stroke="#3A4664" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var GROUND = '<svg class="kit-sky__ground" viewBox="0 0 1440 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">'
   +'<g class="g-day"><path fill="#F4D58A" opacity=".55" d="M0 120c120-30 240-40 360-22s250 10 380-16 260-28 380-8 230 26 320 10v116H0z"/><path fill="#E9C46A" opacity=".45" d="M0 150c160-22 300-12 460 0s300 8 470-12 330-14 510 4v38H0z"/></g>'
   +'<g class="g-night"><path fill="#14213D" d="M0 120c120-30 240-40 360-22s250 10 380-16 260-28 380-8 230 26 320 10v116H0z"/><path fill="#0B1430" d="M0 150c160-22 300-12 460 0s300 8 470-12 330-14 510 4v38H0z"/></g>'
   +'<g fill="#1D2D4E" class="g-night"><path d="M180 132h70v48h-70zM196 116h38l12 16h-62z"/><path d="M1130 124h90v56h-90zM1150 104h50l20 20h-90z"/><path d="M640 138h56v42h-56z"/><circle cx="668" cy="134" r="16"/></g>'
   +'<g class="kit-sky__win"><rect x="200" y="142" width="10" height="12" rx="2"/><rect x="222" y="142" width="10" height="12" rx="2"/><rect x="1148" y="138" width="12" height="14" rx="2"/><rect x="1176" y="138" width="12" height="14" rx="2"/><rect x="1200" y="156" width="10" height="12" rx="2"/><rect x="662" y="150" width="12" height="16" rx="6"/></g></svg>';
  C['sky'] = function(el){
    el.classList.add('kit-sky'); el.setAttribute('aria-hidden','true');
    if (el.hasAttribute('data-fixed')) el.classList.add('kit-sky--fixed');
    var day = h('div','kit-sky__layer kit-sky__day'), night = h('div','kit-sky__layer kit-sky__night');
    var dens = +el.getAttribute('data-density') || 1;
    day.innerHTML = '<div class="kit-sky__sun"><div class="kit-sky__rays"></div></div>';
    var cl = [[ '8%',260,.95,78,-10],[ '22%',180,.75,95,-55],[ '4%',140,.6,120,-30],[ '30%',320,.55,140,-90]];
    cl.slice(0, Math.max(2, Math.round(4*dens))).forEach(function(c){ var d=h('div','kit-sky__cloud',CLOUD); d.style.cssText='top:'+c[0]+';--w:'+c[1]+'px;--o:'+c[2]+';--d:'+c[3]+'s;--dl:'+c[4]+'s;--rx:'+(Math.random()*70)+'vw'; day.appendChild(d); });
    if (!el.hasAttribute('data-no-birds')) [[ '20%',30,-4],[ '24%',30,-5.4],[ '17%',30,-6.1],[ '34%',44,-20]].forEach(function(b){ var d=h('div','kit-sky__bird',BIRD); d.style.cssText='top:'+b[0]+';--d:'+b[1]+'s;--dl:'+b[2]+'s'; day.appendChild(d); });
    night.innerHTML = '<div class="kit-sky__aurora"><i></i><i></i><i></i></div><div class="kit-sky__moon"></div><i class="kit-sky__shoot"></i>';
    var frag = document.createDocumentFragment(), N = Math.round(70*dens), seed = 7;
    function rnd(){ seed = (seed*9301+49297)%233280; return seed/233280; }
    for (var i=0;i<N;i++){ var s=h('i','kit-sky__star'); var sz=rnd()<.12?3:rnd()<.5?2:1.4; s.style.cssText='left:'+(rnd()*100)+'%;top:'+(Math.pow(rnd(),1.6)*78)+'%;--s:'+sz+'px;--d:'+(2+rnd()*4).toFixed(2)+'s;--dl:-'+(rnd()*5).toFixed(2)+'s'; frag.appendChild(s); }
    night.appendChild(frag);
    el.appendChild(day); el.appendChild(night);
    if (el.hasAttribute('data-ground')) el.insertAdjacentHTML('beforeend', GROUND);
    // pause star/cloud animation offscreen to save GPU
    onView(el, function(v){ el.classList.toggle('is-off', !v); }, {threshold:0});
    // only the visible layer animates: pause the hidden one (saves the GPU)
    function layer(){ var night = el.getAttribute('data-mode') ? el.getAttribute('data-mode')==='night' : document.documentElement.dataset.theme==='night';
      setTimeout(function(){ day.classList.toggle('kit-paused', night); }, night?950:0);
      setTimeout(function(){ nightL.classList.toggle('kit-paused', !night); }, night?0:950); }
    var nightL = night; layer(); document.addEventListener('kit:theme', layer);
  };

  /* ---------- Theme toggle button (optional; site.js may own theme) ---------- */
  C['theme-toggle'] = function(el){
    el.classList.add('kit-theme-btn'); el.type='button';
    el.innerHTML = '<span class="kit-theme-btn__stars"><i style="left:22%;top:30%"></i><i style="left:34%;top:62%"></i><i style="left:14%;top:56%"></i><i style="left:44%;top:26%"></i></span><span class="kit-theme-btn__knob"></span><span class="kit-sr">Toggle day and night</span>';
    function sync(){ el.setAttribute('aria-pressed', document.documentElement.dataset.theme==='night'); }
    sync();
    if (el.hasAttribute('data-standalone') || !document.querySelector('[data-theme-toggle]:not([data-kit])')){
      el.addEventListener('click', function(){ var n = document.documentElement.dataset.theme==='night'?'day':'night'; document.documentElement.dataset.theme=n; try{localStorage.setItem('sahara-theme',n);}catch(e){} document.dispatchEvent(new CustomEvent('sahara:theme',{detail:{theme:n}})); sync(); });
    }
    document.addEventListener('sahara:theme', sync);
  };

  /* ---------- Counter ---------- */
  C['counter'] = function(el){
    el.classList.add('kit-counter');
    var to = parseFloat(el.getAttribute('data-to') || el.textContent.replace(/[^\d.]/g,'')) || 0;
    var from = parseFloat(el.getAttribute('data-from')||'0'), dur = +el.getAttribute('data-duration') || 1600;
    var dec = +el.getAttribute('data-decimals') || 0, pre = el.getAttribute('data-prefix')||'', suf = el.getAttribute('data-suffix')||'';
    var group = el.getAttribute('data-group') !== 'off';
    function script(){ var d = el.getAttribute('data-digits') || 'latin'; return d==='auto' ? (lang()==='hi'?'deva':lang()==='pa'?'guru':'latin') : d; }
    function fmt(v){ var s = v.toFixed(dec); if (group){ var p=s.split('.'); s = Number(p[0]).toLocaleString('en-IN') + (p[1]?'.'+p[1]:''); } return pre + toScript(s, script()) + suf; }
    var cur = from; el.textContent = fmt(from); el.setAttribute('aria-label', pre+to+suf);
    document.addEventListener('sahara:lang', function(){ el.textContent = fmt(cur); });
    if (K.reduced){ cur=to; el.textContent = fmt(to); return; }
    once(el, function(){
      var t0 = performance.now();
      (function f(now){ var p = Math.min(1,(now-t0)/dur), e = 1 - Math.pow(1-p, 4); cur = from + (to-from)*e; el.textContent = fmt(cur); if (p<1) requestAnimationFrame(f); else { cur=to; el.textContent=fmt(to);} })(t0);
    }, .6);
  };

  /* ---------- STOP 9 key ---------- */
  K.stop = function(el){
    el.classList.remove('is-stopped'); el.offsetWidth; el.classList.add('is-pressed','is-stopped');
    setTimeout(function(){ el.classList.remove('is-pressed'); }, 160);
    if (navigator.vibrate) try{ navigator.vibrate(30); }catch(e){}
    el.dispatchEvent(new CustomEvent('kit:stop', {bubbles:true}));
    clearTimeout(el.__st); el.__st = setTimeout(function(){ el.classList.remove('is-stopped'); }, +el.getAttribute('data-reset') || 2600);
  };
  C['stop9'] = function(el){
    el.classList.add('kit-stop9');
    if (el.tagName==='BUTTON') el.type='button';
    if (!el.querySelector('.kit-stop9__face')){
      el.innerHTML = '<span class="kit-stop9__face"><span>'+(el.getAttribute('data-digit')||'9')+'</span><small data-en="STOP" data-hi="रुको">'+(lang()==='hi'?'रुको':'STOP')+'</small></span><span class="kit-stop9__status" role="status" aria-live="polite"></span>';
    }
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label','Press 9 to stop the session instantly');
    var st = el.querySelector('.kit-stop9__status');
    function msg(){ st.textContent = lang()==='hi' ? (el.getAttribute('data-hi-status')||'सत्र रुक गया। परिवार को सूचना भेज दी।') : (el.getAttribute('data-status')||'Session stopped. Family notified.'); }
    el.addEventListener('click', function(){ msg(); K.stop(el); });
    if (el.hasAttribute('data-keyboard')) document.addEventListener('keydown', function(e){ if (e.key==='9' && !/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){ msg(); K.stop(el); } });
  };

  /* ---------- Pointer helpers (spring) ---------- */
  var fine = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
  function spring(apply){
    var s = {x:0,y:0,vx:0,vy:0,tx:0,ty:0,raf:0};
    function tick(){
      var k=.12, d=.72; s.vx = (s.vx + (s.tx-s.x)*k)*d; s.vy = (s.vy + (s.ty-s.y)*k)*d; s.x+=s.vx; s.y+=s.vy;
      apply(s.x, s.y);
      if (Math.abs(s.vx)+Math.abs(s.vy)+Math.abs(s.tx-s.x)+Math.abs(s.ty-s.y) > .01) s.raf = requestAnimationFrame(tick); else { s.raf=0; apply(s.tx,s.ty); }
    }
    s.go = function(x,y){ s.tx=x; s.ty=y; if(!s.raf) s.raf=requestAnimationFrame(tick); };
    return s;
  }
  C['tilt'] = function(el){
    el.classList.add('kit-tilt');
    if (!fine || K.reduced) return;
    var max = +el.getAttribute('data-max') || 8, glare = el.hasAttribute('data-glare');
    var g = null; if (glare){ g = h('span','kit-tilt__glare'); el.appendChild(g); }
    var rect = null, sp = spring(function(x,y){ el.style.transform = 'perspective(900px) rotateX('+(-y*max).toFixed(2)+'deg) rotateY('+(x*max).toFixed(2)+'deg)'; });
    el.addEventListener('pointerenter', function(){ rect = el.getBoundingClientRect(); });
    el.addEventListener('pointermove', function(e){ if(!rect) rect = el.getBoundingClientRect(); var x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height; sp.go(x*2-1, y*2-1); if(g){ g.style.setProperty('--gx',x*100+'%'); g.style.setProperty('--gy',y*100+'%'); } });
    el.addEventListener('pointerleave', function(){ rect=null; sp.go(0,0); });
  };
  C['magnetic'] = function(el){
    el.classList.add('kit-magnetic');
    if (!fine || K.reduced) return;
    var str = +el.getAttribute('data-strength') || .35, rect=null;
    el.addEventListener('pointerenter', function(){ rect = el.getBoundingClientRect(); el.classList.add('is-near'); });
    el.addEventListener('pointermove', function(e){ if(!rect) return; var x=e.clientX-(rect.left+rect.width/2), y=e.clientY-(rect.top+rect.height/2); el.style.transform='translate('+(x*str).toFixed(1)+'px,'+(y*str).toFixed(1)+'px)'; });
    el.addEventListener('pointerleave', function(){ rect=null; el.classList.remove('is-near'); el.style.transform=''; });
  };

  /* ---------- Marquee ---------- */
  C['marquee'] = function(el){
    el.classList.add('kit-marquee');
    var track = el.querySelector('.kit-marquee__track');
    if (!track){ track = h('div','kit-marquee__track'); while(el.firstChild) track.appendChild(el.firstChild); el.appendChild(track); }
    if (el.getAttribute('data-gap')) el.style.setProperty('--gap', el.getAttribute('data-gap')+'px');
    var clone = track.cloneNode(true); clone.setAttribute('aria-hidden','true'); [].forEach.call(clone.querySelectorAll('a,button'),function(a){a.tabIndex=-1;}); el.appendChild(clone);
    function speed(){ var px = +el.getAttribute('data-speed') || 60; el.style.setProperty('--dur', (track.scrollWidth/px).toFixed(1)+'s'); }
    speed(); window.addEventListener('load', speed);
  };

  /* ---------- Numeral swap  <span data-kit="numeral" data-n="3"></span> ---------- */
  C['numeral'] = function(el){
    var n = el.getAttribute('data-n') || el.textContent.trim(); el.classList.add('kit-numeral');
    el.innerHTML = '<span>'+n+'</span><span aria-hidden="true">'+toScript(n, el.getAttribute('data-script')||'deva')+'</span>';
    if (K.reduced) return;
    var every = +el.getAttribute('data-every') || 2400;
    onView(el, function(v){ clearInterval(el.__iv); if(v) el.__iv = setInterval(function(){ el.classList.toggle('is-swapped'); }, every); }, {threshold:0});
  };

  /* ---------- Reveal + split text ---------- */
  C['reveal'] = function(el){ if (K.reduced){ el.classList.add('is-in'); return; } if(el.getAttribute('data-delay')) el.style.setProperty('--kd', el.getAttribute('data-delay')+'ms'); once(el, function(){ el.classList.add('is-in'); }, .15); };
  K.split = function(el){
    if (el.__split) return; el.__split=1;
    var words = el.textContent.trim().split(/\s+/), base = +el.getAttribute('data-delay')||0;
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function(w,i){ return '<span class="kit-split" aria-hidden="true"><span style="--kd:'+(base+i*60)+'ms">'+w+'</span></span>'; }).join(' ');
  };
  C['split'] = function(el){ K.split(el); if (!el.closest('[data-kit-intro]')) once(el.querySelector('.kit-split')?el:el, function(){ [].forEach.call(el.querySelectorAll('.kit-split'),function(s){s.classList.add('is-in');}); }, .2); };

  /* ---------- Page-load intro orchestration ---------- */
  K.intro = function(root){
    root = root || document.querySelector('[data-kit-intro]'); if(!root || root.__intro) return; root.__intro = 1;
    var gap = +root.getAttribute('data-kit-intro') || 90, steps = root.querySelectorAll('[data-step]');
    [].forEach.call(steps, function(s,i){ s.style.setProperty('--kd', (s.getAttribute('data-at') || i*gap)+'ms'); });
    [].forEach.call(root.querySelectorAll('[data-split]'), K.split);
    var go = function(){ requestAnimationFrame(function(){ root.classList.add('is-played'); document.documentElement.classList.add('kit-intro-done'); }); };
    if (K.reduced) { root.classList.add('is-played'); return; }
    (document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function(r){setTimeout(r,700);})]) : Promise.resolve()).then(go);
  };

  /* ---------- init ---------- */
  K.init = function(root){
    root = root || document;
    [].forEach.call(root.querySelectorAll('[data-kit]'), function(el){
      if (el.__kit) return; var name = el.getAttribute('data-kit'); if (!C[name]) return;
      el.__kit = 1; try { C[name](el); } catch(err){ console.warn('[kit] '+name, err); }
    });
    [].forEach.call(root.querySelectorAll('[data-kit-svg]'), inlineSvg);
    [].forEach.call(root.querySelectorAll('[data-kit-intro]'), function(r){ K.intro(r); });
  };
  function boot(){
    K.init(document);
    if ('MutationObserver' in window){ var q=0; new MutationObserver(function(){ if(q) return; q=requestAnimationFrame(function(){ q=0; K.init(document); }); }).observe(document.body,{childList:true,subtree:true}); }
    // bridge: if something else flips data-theme without firing the event, still notify kit listeners
    new MutationObserver(function(){ document.dispatchEvent(new CustomEvent('kit:theme',{detail:{theme:document.documentElement.dataset.theme}})); }).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
