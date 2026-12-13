/* Sahara site.js — header/footer injection, theme, language, reveal. Owner: marketing builder. */
(function(){
  'use strict';
  var root=document.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}
  root.classList.remove('no-js');
  if(!document.querySelector('link[rel~="icon"]')){var fi=document.createElement('link');fi.rel='icon';fi.type='image/svg+xml';fi.href='/assets/img/favicon.svg';fi.id='sahara-favicon';document.head.appendChild(fi)}
  try{var qp=new URLSearchParams(location.search);if(qp.get('theme'))store('sahara-theme',qp.get('theme'));if(qp.get('lang'))store('sahara-lang',qp.get('lang'))}catch(e){}
  var t0=store('sahara-theme'); if(t0==='day'||t0==='night') root.dataset.theme=t0; else if(!root.dataset.theme) root.dataset.theme='day';
  var l0=store('sahara-lang'); if(l0==='en'||l0==='hi') root.lang=l0; else if(root.lang!=='hi') root.lang='en';

  var LOGO='<svg class="logo-mark" viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="12" fill="#F6C343" stroke="#14213D" stroke-width="2.5"/><path d="M13 12.5c0-1 .8-1.8 1.8-1.8h2.1c.8 0 1.5.6 1.7 1.4l.7 3c.1.7-.1 1.4-.7 1.8l-1.4 1c1 2.2 2.8 4 5 5l1-1.4c.4-.6 1.1-.8 1.8-.7l3 .7c.8.2 1.4.9 1.4 1.7v2.1c0 1-.8 1.8-1.8 1.8C19.4 28.1 13 21.7 13 12.5z" fill="#14213D"/><circle cx="29" cy="11" r="2.4" fill="#0F7B4F"/></svg>';
  var SUN='<svg class="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
  var MOON='<svg class="i-moon" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z"/><circle cx="17" cy="5" r="1.1" fill="currentColor"/><circle cx="20.5" cy="9" r=".8" fill="currentColor"/></svg>';
  var links=[
    ['home','/index.html','Home','होम',1],['how','/how-it-works.html','How it works','कैसे काम करता है',1],['ai','/ai-features.html','AI features','AI फ़ीचर्स',1],
    ['programs','/programs.html','Programs','प्रोग्राम',1],['video','/app/video-call','Video companion','वीडियो साथी',1],
    ['pricing','/pricing.html','Pricing','क़ीमत',1],['safety','/safety.html','Safety','सुरक्षा',1],['about','/about.html','About','हमारी कहानी',1],
    ['faq','/faq.html','FAQ','सवाल-जवाब',1],['contact','/contact.html','Contact','संपर्क',1],['sep'],
    ['demo','/app/live.html?stage=1','Open live demo','लाइव डेमो खोलें',1],
    ['app','/app/dashboard.html','App','ऐप',0],['calls','/calls/index.html','Calls','कॉल',0]];
  function guessActive(){
    var p=location.pathname;
    if(/video-call/.test(p))return 'video';
    if(/\/app\//.test(p))return 'app'; if(/\/calls\//.test(p))return 'calls';
    for(var i=0;i<links.length;i++){if(links[i][1]&&p.endsWith(links[i][1]))return links[i][0]}
    if(p==='/'||p.endsWith('/'))return 'home'; return '';
  }
  function headerHTML(active,variant){
    var nav=links.map(function(l){
      if(l[0]==='sep')return '<span class="nav-sep mk" aria-hidden="true"></span>';
      return '<a href="'+l[1]+'"'+(l[4]?' class="mk"':'')+(active===l[0]?' aria-current="page"':'')+' data-en="'+l[2]+'" data-hi="'+l[3]+'">'+l[2]+'</a>';
    }).join('');
    return '<a class="skip" href="#main" data-en="Skip to content" data-hi="सामग्री पर जाएँ">Skip to content</a>'+
    '<header class="site-header"'+(variant?' data-variant="'+variant+'"':'')+'><div class="container bar">'+
    '<a class="logo" href="/index.html" aria-label="Sahara home">'+LOGO+'<span>Sahara</span></a>'+
    '<nav class="nav" id="site-nav" aria-label="Main">'+nav+'</nav>'+
    '<div class="tools">'+
      '<span class="mode-pill" data-sahara-mode-pill data-mode="demo" aria-live="polite">Demo</span>'+
      '<button class="tool-btn lang-btn" type="button" data-lang-toggle aria-label="Switch language / भाषा बदलें"><span data-l="en">EN</span>&nbsp;/&nbsp;<span data-l="hi">हिं</span></button>'+
      '<button class="tool-btn theme-btn" type="button" data-theme-toggle aria-label="Toggle day / night">'+SUN+MOON+'</button>'+
      '<button class="tool-btn menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>'+
      '<a class="btn btn--primary btn--sm cta" href="/app/setup-1.html" data-en="Start free trial" data-hi="मुफ़्त ट्रायल शुरू करें">Start free trial</a>'+
    '</div></div></header>';
  }
  function footerHTML(){
    function col(h,hh,items){return '<div><h4 data-en="'+h+'" data-hi="'+hh+'">'+h+'</h4><ul>'+items.map(function(i){return '<li><a href="'+i[0]+'" data-en="'+i[1]+'" data-hi="'+i[2]+'">'+i[1]+'</a></li>'}).join('')+'</ul></div>'}
    return '<footer class="site-footer"><div class="container"><div class="foot-grid">'+
      '<div><a class="logo" href="/index.html">'+LOGO+'<span>Sahara</span></a><p style="margin-top:14px;max-width:34ch;opacity:.85" data-en="A gentle 7:30 AM exercise call for your parents — in Hindi or Punjabi, on any phone. Press 9 and it stops." data-hi="आपके माता-पिता के लिए सुबह 7:30 की प्यारी-सी व्यायाम कॉल — हिंदी या पंजाबी में, किसी भी फ़ोन पर। 9 दबाएँ, तुरंत रुक जाती है।">A gentle 7:30 AM exercise call for your parents — in Hindi or Punjabi, on any phone. Press 9 and it stops.</p></div>'+
      col('Product','प्रोडक्ट',[['/how-it-works.html','How it works','कैसे काम करता है'],['/ai-features.html','AI features','AI फ़ीचर्स'],['/programs.html','Programs · physio & recovery','प्रोग्राम · फ़िज़ियो और रिकवरी'],['/pricing.html','Pricing','क़ीमत'],['/calls/index.html','Call situations','कॉल की स्थितियाँ']])+
      col('Trust','भरोसा',[['/safety.html','Safety & key 9','सुरक्षा और 9 बटन'],['/safety.html#data','Privacy (DPDP)','प्राइवेसी (DPDP)'],['/faq.html','FAQ','सवाल-जवाब']])+
      col('Company','कंपनी',[['/about.html','Our story','हमारी कहानी'],['/contact.html','Contact','संपर्क'],['/app/dashboard.html','Family app','फ़ैमिली ऐप']])+
      '</div><div class="foot-note"><span data-en="Sahara is not a doctor. Gentle seated movement only. In an emergency call 108." data-hi="सहारा डॉक्टर नहीं है। सिर्फ़ बैठकर हल्के व्यायाम। आपात स्थिति में 108 पर कॉल करें।">Sahara is not a doctor. Gentle seated movement only. In an emergency call 108.</span>'+
      '<span data-en="Photos: illustrative (AI-generated)" data-hi="फ़ोटो: उदाहरण (AI-जनित)">Photos: illustrative (AI-generated)</span>'+
      '<span data-en="Made in India for Indian families · Scaler HackOS × Wispr Flow 2026" data-hi="भारतीय परिवारों के लिए, भारत में बना · Scaler HackOS × Wispr Flow 2026">Made in India for Indian families · Scaler HackOS × Wispr Flow 2026</span></div></div>'+
      '<div class="foot-big" aria-hidden="true">सहारा</div></footer>';
  }

  /* ---------- language ---------- */
  var ATTRS=['placeholder','aria-label','alt','title','content'];
  function applyLang(lang,scope){
    scope=scope||document;
    root.lang=lang;
    scope.querySelectorAll('[data-en],[data-hi]').forEach(function(el){var v=el.getAttribute('data-'+lang);if(v!=null)el.textContent=v});
    scope.querySelectorAll('[data-en-html],[data-hi-html]').forEach(function(el){var v=el.getAttribute('data-'+lang+'-html');if(v!=null)el.innerHTML=v});
    ATTRS.forEach(function(a){scope.querySelectorAll('[data-'+lang+'-'+a+']').forEach(function(el){el.setAttribute(a,el.getAttribute('data-'+lang+'-'+a))})});
    document.querySelectorAll('[data-lang-toggle]').forEach(function(b){
      b.setAttribute('aria-pressed',lang==='hi');
      b.querySelectorAll('[data-l]').forEach(function(s){s.classList.toggle('on',s.dataset.l===lang)});
    });
    var tt=document.querySelector('meta[name="title-hi"]');
    if(tt){if(!root.dataset.titleEn)root.dataset.titleEn=document.title;document.title=lang==='hi'?tt.content:root.dataset.titleEn}
  }
  /* ---------- theme ---------- */
  function setTheme(theme,ev){
    if(theme===root.dataset.theme)return;
    var go=function(){root.dataset.theme=theme;store('sahara-theme',theme);document.dispatchEvent(new CustomEvent('sahara:theme',{detail:{theme:theme}}))};
    if(reduce||!ev){go();return}
    if(document.startViewTransition){
      var x=ev.clientX||innerWidth-60,y=ev.clientY||30;
      var r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
      var vt=document.startViewTransition(go);
      vt.ready.then(function(){
        root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+r+'px at '+x+'px '+y+'px)']},{duration:900,easing:'cubic-bezier(.22,1,.36,1)',pseudoElement:'::view-transition-new(root)'});
      }).catch(function(){});
    } else go();
  }
  /* ---------- sky ---------- */
  function buildSky(el){
    if(el.dataset.built)return; el.dataset.built=1;
    var s='<span class="sun"></span><span class="moon"></span><span class="stars">';
    for(var i=0;i<46;i++){var sz=Math.random()<.2?4:2;s+='<i style="left:'+(Math.random()*100).toFixed(1)+'%;top:'+(Math.random()*70).toFixed(1)+'%;width:'+sz+'px;height:'+sz+'px;animation-delay:'+(-Math.random()*3).toFixed(2)+'s"></i>'}
    el.innerHTML=s+'</span>';
  }
  /* ---------- reveal ---------- */
  function initReveal(){
    var els=document.querySelectorAll('.reveal:not(.is-in)');
    if(!('IntersectionObserver' in window)||reduce){els.forEach(function(e){e.classList.add('is-in')});return}
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.12});
    els.forEach(function(e){io.observe(e)});
  }
  window.Sahara={applyLang:function(s){applyLang(root.lang,s)},setTheme:setTheme,initReveal:initReveal,buildSky:buildSky};

  function init(){
    var h=document.querySelector('[data-site-header]');
    if(h&&!h.dataset.done){h.dataset.done=1;h.innerHTML=headerHTML(h.dataset.active||guessActive(),h.dataset.variant||'')}
    var f=document.querySelector('[data-site-footer]');
    if(f&&!f.dataset.done){f.dataset.done=1;f.innerHTML=footerHTML()}
    document.querySelectorAll('.sky').forEach(buildSky);
    applyLang(root.lang);
    document.addEventListener('click',function(e){
      var lt=e.target.closest('[data-lang-toggle]');
      if(lt){var nl=root.lang==='hi'?'en':'hi';store('sahara-lang',nl);applyLang(nl);document.dispatchEvent(new CustomEvent('sahara:lang',{detail:{lang:nl}}));return}
      var tt=e.target.closest('[data-theme-toggle]');
      if(tt){setTheme(root.dataset.theme==='night'?'day':'night',e);return}
      var mb=e.target.closest('.menu-btn');
      if(mb){var hd=mb.closest('.site-header');var o=hd.classList.toggle('is-open');mb.setAttribute('aria-expanded',o);return}
      if(e.target.closest('.nav a')){var hh=document.querySelector('.site-header.is-open');if(hh)hh.classList.remove('is-open')}
    });
    document.addEventListener('keydown',function(e){if(e.key==='Escape'){var hh=document.querySelector('.site-header.is-open');if(hh)hh.classList.remove('is-open')}});
    var hdr=document.querySelector('.site-header');
    if(hdr){var onS=function(){hdr.classList.toggle('is-scrolled',scrollY>8)};onS();addEventListener('scroll',onS,{passive:true})}
    initReveal();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
