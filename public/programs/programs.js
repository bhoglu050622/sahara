/* Sahara · Programs page interactions. Vanilla JS. Owner: programs builder. */
(function(){
  'use strict';
  var doc=document, root=doc.documentElement;
  var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(s,r){return (r||doc).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||doc).querySelectorAll(s))};
  var L=function(){return root.lang==='hi'?'hi':'en'};
  function visible(el,cb,opts){
    if(!('IntersectionObserver' in window)){cb(true);return}
    new IntersectionObserver(function(es){es.forEach(function(e){cb(e.isIntersecting)})},opts||{threshold:.25}).observe(el);
  }

  /* ---------- PICKER ---------- */
  function picker(){
    var pick=$('#pg-pick'); if(!pick) return;
    var tabs=$$('.pg-tab',pick), panels=$$('.pg-panel',pick);
    var lcd=$('.pg-lcd',pick), cueEl=$('.pg-lcd__cue',pick), glossEl=$('.pg-lcd__gloss',pick), nameEl=$('.pg-lcd__name',pick), timeEl=$('.pg-lcd__time',pick), iconUse=$('.pg-lcd__prog use',pick);
    var dots=$$('.pg-dots i',pick), keys=$$('.pg-key',pick), key9=$('.pg-key--9',pick);
    var cur=0, ci=0, timer=null, sec=0, secT=null, inView=false, hold=false, stopped=false;
    function cues(){return $$('.pg-cue',panels[cur])}
    function setKeys(k){
      keys.forEach(function(b){b.classList.remove('is-lit')});
      var lit={pain:['1','2','3','4','5'],yn:['1','2'],'9':['9']}[k]||[];
      keys.forEach(function(b){if(lit.indexOf(b.dataset.k)>-1)b.classList.add('is-lit')});
    }
    function renderCue(i){
      var cs=cues(); if(!cs.length) return; ci=(i+cs.length)%cs.length;
      var li=cs[ci], say=$('.pg-say',li), gl=$('.pg-gloss',li);
      cs.forEach(function(c,n){c.classList.toggle('is-on',n===ci)});
      cueEl.setAttribute('lang',say.getAttribute('lang')||'hi');
      cueEl.textContent='';
      say.textContent.split(/\s+/).forEach(function(w,n){var s=doc.createElement('span');s.className='w';s.style.setProperty('--w',n);s.textContent=w;cueEl.appendChild(s)});
      glossEl.textContent=gl?gl.textContent:'';
      setKeys(li.dataset.key);
      dots.forEach(function(d,n){d.classList.toggle('is-on',n===ci)});
      dots.forEach(function(d,n){d.style.display=n<cs.length?'':'none'});
    }
    function wait(){var li=cues()[ci];var n=li?$('.pg-say',li).textContent.length:60;return 3800+n*38}
    function schedule(){
      clearTimeout(timer);
      if(reduced||!inView||hold||stopped) return;
      timer=setTimeout(function(){renderCue(ci+1);schedule()},wait());
    }
    function clock(){
      clearInterval(secT);
      secT=setInterval(function(){if(stopped||!inView)return;sec++;var m=Math.floor(sec/60),s=sec%60;timeEl.textContent=m+':'+(s<10?'0':'')+s},1000);
    }
    function select(i,focus){
      i=(i+tabs.length)%tabs.length; if(i===cur&&panels[i].hidden===false&&arguments.length>2) return;
      cur=i; var p=panels[i];
      tabs.forEach(function(t,n){var on=n===i;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});
      panels.forEach(function(x,n){x.hidden=n!==i});
      pick.style.setProperty('--pc',p.dataset.color);
      if(iconUse) iconUse.setAttribute('href','/kit/svg/icons.svg#'+p.dataset.icon);
      var ic=$('.pg-lcd__prog .kit-icon',pick); if(ic){ic.style.animation='none';void ic.offsetWidth;ic.style.animation=''}
      setName(); sec=12; timeEl.textContent='0:12'; stopped=false; lcd.dataset.state='live';
      renderCue(0); schedule();
      if(focus) tabs[i].focus();
      if(window.matchMedia('(max-width:760px)').matches){tabs[i].scrollIntoView({block:'nearest',inline:'center',behavior:'smooth'})}
    }
    function setName(){nameEl.textContent=panels[cur].dataset['name'+(L()==='hi'?'Hi':'En')]}
    tabs.forEach(function(t,n){
      t.addEventListener('click',function(){select(n)});
      t.addEventListener('keydown',function(e){
        var k=e.key,m={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1};
        if(m[k]){e.preventDefault();select(n+m[k],true)}else if(k==='Home'){e.preventDefault();select(0,true)}else if(k==='End'){e.preventDefault();select(tabs.length-1,true)}
      });
    });
    panels.forEach(function(p){
      $$('.pg-cue__btn',p).forEach(function(b,n){b.addEventListener('click',function(){renderCue(n);schedule()})});
    });
    ['pointerenter','focusin'].forEach(function(ev){pick.querySelector('.pg-panels').addEventListener(ev,function(){hold=true;clearTimeout(timer)})});
    ['pointerleave','focusout'].forEach(function(ev){pick.querySelector('.pg-panels').addEventListener(ev,function(){hold=false;schedule()})});
    // key 9 demo
    key9.addEventListener('click',function(){
      if(stopped) return; stopped=true; clearTimeout(timer);
      key9.classList.add('is-down'); lcd.dataset.state='stopped';
      setTimeout(function(){key9.classList.remove('is-down')},260);
      setTimeout(function(){stopped=false;lcd.dataset.state='live';renderCue(ci);schedule()},3200);
    });
    doc.addEventListener('keydown',function(e){
      if(e.key==='9'&&inView&&!/input|textarea|select/i.test((e.target.tagName||''))&&!e.ctrlKey&&!e.metaKey){key9.click()}
    });
    doc.addEventListener('sahara:lang',function(){setName();renderCue(ci)});
    visible(pick,function(v){inView=v;if(v)schedule();else clearTimeout(timer)},{threshold:.2});
    // deep link ?p=fracture
    var q=(location.search.match(/[?&]p=([a-z]+)/)||[])[1], idx=-1;
    if(q) panels.forEach(function(p,n){if(p.dataset.program===q)idx=n});
    select(idx>-1?idx:0); clock();
  }

  /* ---------- FLOW ---------- */
  var OUT={
    ok:{en:['Full plan today','Pain 1-2: Sahara runs the plan exactly as your physio wrote it.'],hi:['आज पूरा प्लान','दर्द 1-2: सहारा प्लान वैसे ही चलाता है जैसा आपके फ़िज़ियो ने लिखा।'],tone:'ok'},
    ease:{en:['Eased, inside your physio’s limits','Pain 3: fewer reps and longer rests today. The plan never goes above what was set.'],hi:['हल्का, फ़िज़ियो की सीमा के अंदर','दर्द 3: आज कम गिनती और लंबे आराम। प्लान तय सीमा से ऊपर कभी नहीं जाता।'],tone:'ease'},
    stop:{en:['Exercise paused, physio and family told','Pain 4-5: Papa ji is asked to rest. A note goes to the physio and the family.'],hi:['एक्सरसाइज़ रुकी, फ़िज़ियो और परिवार को सूचना','दर्द 4-5: पापा जी को आराम के लिए कहा जाता है। फ़िज़ियो और परिवार को संदेश जाता है।'],tone:'stop'}
  };
  function flow(){
    var grid=$('.pg-flowgrid'); if(!grid) return;
    var stage=$('#pg-stage'), steps=$$('.pg-step',grid), pks=$$('.pg-pk',grid), out=$('.pg-outcome',grid);
    var s=0, timer=null, inView=false, hold=false, userPk=false, DWELL=6500;
    var lastPain=3;
    function showOutcome(n,pop){
      lastPain=n; var k=n<=2?'ok':n===3?'ease':'stop', o=OUT[k], l=L();
      pks.forEach(function(b){b.setAttribute('aria-pressed',+b.dataset.p===n)});
      out.dataset.tone=o.tone; $('.pg-outcome__t',out).textContent=o[l][0]; $('.pg-outcome__d',out).textContent=o[l][1];
      if(pop){out.classList.remove('is-pop');void out.offsetWidth;out.classList.add('is-pop')}
    }
    pks.forEach(function(b){b.addEventListener('click',function(){userPk=true;showOutcome(+b.dataset.p,true);schedule(14000)})});
    function go(i,fromUser){
      s=(i+steps.length)%steps.length; stage.dataset.s=s;
      steps.forEach(function(b,n){b.setAttribute('aria-current',n===s?'step':'false')});
      grid.classList.remove('is-auto'); void grid.offsetWidth; if(!reduced&&inView&&!fromUser) grid.classList.add('is-auto');
      if(s===2){userPk=false;pks.forEach(function(b){b.setAttribute('aria-pressed','false')});out.dataset.tone='ok';$('.pg-outcome__t',out).textContent='';$('.pg-outcome__d',out).textContent='';
        setTimeout(function(){if(s===2&&!userPk)showOutcome(3,true)},reduced?0:1100)}
      schedule(fromUser?14000:DWELL);
    }
    function schedule(ms){
      clearTimeout(timer); if(reduced||!inView||hold) return;
      grid.style.setProperty('--dwell',ms+'ms');
      timer=setTimeout(function(){go(s+1)},ms);
    }
    steps.forEach(function(b,n){b.addEventListener('click',function(){go(n,true)})});
    grid.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){hold=true;clearTimeout(timer);grid.classList.remove('is-auto')}});
    grid.addEventListener('pointerleave',function(){hold=false;go(s)});
    visible(grid,function(v){inView=v;if(v)go(s);else{clearTimeout(timer);grid.classList.remove('is-auto')}},{threshold:.35});
    doc.addEventListener('sahara:lang',function(){if(out.dataset.tone&&$('.pg-outcome__t',out).textContent)showOutcome(lastPain,false)});
    go(0,true);
  }

  /* ---------- MORE ---------- */
  function more(){
    // A: missed call
    var a=$('#pg-mc'); if(a){
      var busy=false;
      $('.pg-mc__btn',a).addEventListener('click',function(){
        if(busy) return; busy=true; a.dataset.state='miss';
        setTimeout(function(){a.dataset.state='back'},1700);
        setTimeout(function(){a.dataset.state='idle';busy=false},6200);
      });
    }
    // B: voice note
    var b=$('#pg-vn'); if(b){
      var bars=$$('.pg-vn__wave i',b), play=$('.pg-vn__play',b), order=$$('.pg-order li',b), t0=0, raf=null, playing=false, DUR=7000;
      bars.forEach(function(x,n){x.style.setProperty('--n',n)});
      function setOrder(n){order.forEach(function(o,i){o.classList.toggle('is-on',i===n)})}
      function frame(now){
        var p=Math.min(1,(now-t0)/DUR); var k=Math.floor(p*bars.length);
        bars.forEach(function(x,i){x.classList.toggle('is-done',i<k)});
        if(p<1){raf=requestAnimationFrame(frame)}else{playing=false;b.classList.remove('is-play');setOrder(1);setTimeout(function(){setOrder(2)},1300);setTimeout(function(){bars.forEach(function(x){x.classList.remove('is-done')});setOrder(0)},3600)}
      }
      play.addEventListener('click',function(){
        if(playing){cancelAnimationFrame(raf);playing=false;b.classList.remove('is-play');return}
        playing=true;b.classList.add('is-play');setOrder(0);t0=performance.now();bars.forEach(function(x){x.classList.remove('is-done')});
        if(reduced){bars.forEach(function(x){x.classList.add('is-done')});playing=false;b.classList.remove('is-play');setOrder(2);return}
        raf=requestAnimationFrame(frame);
      });
    }
    // C: weather
    var c=$('#pg-wx'); if(c){
      $$('.pg-wx__seg button',c).forEach(function(btn){btn.addEventListener('click',function(){
        c.dataset.state=btn.dataset.w; $$('.pg-wx__seg button',c).forEach(function(x){x.setAttribute('aria-pressed',x===btn)});
      })});
    }
    // D: festival
    var d=$('#pg-fs'); if(d){
      var ft=$$('.pg-fs__tabs button',d);
      ft.forEach(function(btn,n){
        btn.addEventListener('click',function(){d.dataset.state=btn.dataset.f;ft.forEach(function(x){x.setAttribute('aria-selected',x===btn)})});
        btn.addEventListener('keydown',function(e){var m={ArrowRight:1,ArrowLeft:-1}[e.key];if(m){e.preventDefault();var t=ft[(n+m+ft.length)%ft.length];t.click();t.focus()}});
      });
    }
    // E: medicine
    var e=$('#pg-med'); if(e){
      var mk=$$('.pg-mk',e);
      mk.forEach(function(btn){btn.addEventListener('click',function(){e.dataset.state=btn.dataset.a;mk.forEach(function(x){x.classList.toggle('is-on',x===btn)})})});
    }
    // F: memory
    var f=$('#pg-mem'); if(f){
      $$('.pg-mk',f).forEach(function(btn){btn.addEventListener('click',function(){
        $$('.pg-mk',f).forEach(function(x){x.classList.toggle('is-on',x===btn)});f.classList.add('is-answered');
      })});
    }
    // clinic board dot index
    $$('.pg-wk').forEach(function(w){$$('i',w).forEach(function(i,n){i.style.setProperty('--n',n)})});
  }

  function init(){picker();flow();more()}
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init);else init();
})();
