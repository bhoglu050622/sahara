/* Marketing interactions. Owner: marketing builder. */
(function(){
  'use strict';
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function L(){return document.documentElement.lang==='hi'?'hi':'en'}
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

  /* ---- hero orchestration ---- */
  function hero(){
    var scene=$('.hero-scene'); if(!scene)return;
    var phone=$('.kphone',scene), counts=$$('.call-card .count b',scene), clock=$('[data-call-clock]',scene);
    scene.classList.add('play');
    if(reduce){counts.forEach(function(b){b.classList.add('on')});return}
    phone.classList.add('is-ringing');
    setTimeout(function(){phone.classList.remove('is-ringing')},1900);
    var i=0;
    setInterval(function(){counts.forEach(function(b,j){b.classList.toggle('on',j<=i%counts.length)});i++},900);
    var s=194; setInterval(function(){s++;if(clock)clock.textContent='0'+Math.floor(s/60)+':'+('0'+s%60).slice(-2)},1000);
    setInterval(function(){phone.classList.add('is-ringing');setTimeout(function(){phone.classList.remove('is-ringing')},1900)},9000);
  }

  /* ---- keypad demo ---- */
  var KEYS={
    '1':{en:['Haan ji — ready!','Moving on to arm raises'],hi:['हाँ जी — तैयार!','अब हाथ ऊपर उठाएँगे'],cls:'flash-ok'},
    '2':{en:['Rest today','No problem. See you tomorrow, 7:30'],hi:['आज आराम','कोई बात नहीं। कल 7:30 पर मिलते हैं'],cls:''},
    '3':{en:['Repeating, slower…','“Haath… dheere… upar…”'],hi:['फिर से, धीरे…','“हाथ… धीरे… ऊपर…”'],cls:''},
    '0':{en:['Calling Rohit…','Your son is being connected'],hi:['रिया को कॉल…','आपकी बेटी से जोड़ रहे हैं'],cls:''},
    '9':{en:['STOPPED','Call ended. Family WhatsApped in 4s.'],hi:['रुक गया','कॉल बंद। परिवार को 4 सेकंड में WhatsApp।'],cls:'flash-stop'}
  };
  function keypad(){
    var dev=$('.device'); if(!dev)return;
    var scr=$('.screen',dev), main=$('.s-main',scr), sub=$('.s-sub',scr);
    function press(k){
      var d=KEYS[k]; if(!d)return;
      var b=$('.key[data-k="'+k+'"]',dev); if(b){b.classList.add('pressed');setTimeout(function(){b.classList.remove('pressed')},140)}
      scr.className='screen '+d.cls; main.textContent=d[L()][0]; sub.textContent=d[L()][1];
      $$('.key-legend li').forEach(function(li){li.classList.toggle('on',li.dataset.k===k)});
      if(navigator.vibrate&&k==='9')navigator.vibrate(60);
    }
    dev.addEventListener('click',function(e){var b=e.target.closest('.key');if(b)press(b.dataset.k)});
    $$('.key-legend li').forEach(function(li){li.addEventListener('click',function(){press(li.dataset.k)})});
    document.addEventListener('keydown',function(e){if(e.target.closest&&e.target.closest('input,textarea'))return;var r=dev.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0&&KEYS[e.key])press(e.key)});
  }

  /* ---- Ask Sahara ---- */
  var QA={
    week:{en:['How was Papa ji this week?','Papa ji completed 6/7 mornings — 54 minutes moving. Thursday was his strongest day (all 3 moves, “bahut accha laga”). He mentioned mild knee stiffness once, on Monday.',['Mon–Sun calls','6 of 7']],
          hi:['पापा जी का यह हफ़्ता कैसा रहा?','पापा जी ने 7 में से 6 सुबह पूरी कीं — कुल 54 मिनट। गुरुवार सबसे अच्छा दिन रहा (तीनों मूव, “बहुत अच्छा लगा”)। सोमवार को एक बार घुटने में हल्की जकड़न बताई।',['सोम–रवि कॉल','7 में 6']]},
    knee:{en:['Did he mention knee pain?','Once — Monday 7:36 AM he said “ghutne mein thoda kheechav”. Sahara switched to ankle circles. No pain reported since.',['Mon 7:36 AM','transcript']],
          hi:['क्या घुटने के दर्द का ज़िक्र किया?','एक बार — सोमवार सुबह 7:36 पर कहा “घुटने में थोड़ा खिंचाव”। सहारा ने टखने घुमाने वाला मूव कराया। उसके बाद दर्द नहीं बताया।',['सोम 7:36','ट्रांसक्रिप्ट']]},
    happy:{en:['When is he happiest?','On days he talks about the garden. His voice energy was highest Thursday and Saturday — both mornings he mentioned the tulsi plant.',['voice energy','2 calls']],
           hi:['वे सबसे ख़ुश कब होते हैं?','जिस दिन वे बगीचे की बात करते हैं। गुरुवार और शनिवार को आवाज़ में सबसे ज़्यादा ऊर्जा थी — दोनों दिन तुलसी के पौधे का ज़िक्र किया।',['आवाज़ की ऊर्जा','2 कॉल']]},
    skip:{en:['Did he skip any day?','Wednesday — he said “aaj nahi, mehmaan aaye hain”, pressed 2 to rest, and was back on Thursday.',['Wed 7:31 AM','key 2']],
          hi:['क्या कोई दिन छोड़ा?','बुधवार — कहा “आज नहीं, मेहमान आए हैं”, आराम के लिए 2 दबाया, और गुरुवार को फिर जुड़े।',['बुध 7:31','बटन 2']]}
  };
  function ask(){
    var box=$('.ask'); if(!box)return;
    var log=$('.ask-log',box), busy=false;
    function run(key){
      if(busy)return; busy=true; var d=QA[key][L()];
      var q=document.createElement('div');q.className='ask-q';q.textContent=d[0];log.appendChild(q);
      var t=document.createElement('div');t.className='ask-a typing';t.innerHTML='<i></i><i></i><i></i>';log.appendChild(t);
      while(log.children.length>6)log.removeChild(log.firstChild);
      setTimeout(function(){
        t.className='ask-a';t.innerHTML='';var p=document.createElement('div');t.appendChild(p);
        var src=document.createElement('div');src.className='src';
        src.innerHTML='<span class="chip chip--call">'+(L()==='hi'?'स्रोत: ':'From: ')+d[2][0]+'</span><span class="chip">'+d[2][1]+'</span>';
        var words=d[1].split(' '),i=0;
        var iv=setInterval(function(){p.textContent=words.slice(0,++i).join(' ');if(i>=words.length){clearInterval(iv);t.appendChild(src);busy=false}},reduce?0:38);
      },reduce?0:700);
    }
    box.addEventListener('click',function(e){var b=e.target.closest('[data-q]');if(b)run(b.dataset.q)});

  }

  /* ---- Big 9 ---- */
  function big9(){
    var b=$('.big9'); if(!b)return; var toast=$('.stop-toast');
    b.addEventListener('click',function(){
      b.classList.add('pressed');setTimeout(function(){b.classList.remove('pressed')},160);
      if(toast){toast.classList.remove('show');void toast.offsetWidth;toast.classList.add('show');clearTimeout(b._t);b._t=setTimeout(function(){toast.classList.remove('show')},3800)}
    });
  }

  /* ---- pricing billing ---- */
  function billing(){
    var bt=$$('.billing button'); if(!bt.length)return;
    bt.forEach(function(b){b.addEventListener('click',function(){
      var yr=b.dataset.billing==='annual';
      bt.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
      $$('[data-price]').forEach(function(el){var m=+el.dataset.price;el.textContent='₹'+(yr?Math.round(m*10/12):m)});
      $$('[data-billnote]').forEach(function(el){el.textContent=el.getAttribute('data-'+(yr?'a':'m')+'-'+L())});
      document.documentElement.dataset.billing=yr?'annual':'monthly';
    })});
    function notes(){var yr=document.documentElement.dataset.billing==='annual';$$('[data-billnote]').forEach(function(el){el.textContent=el.getAttribute('data-'+(yr?'a':'m')+'-'+L())})}
    document.addEventListener('sahara:lang',notes);notes();
  }
  /* ---- cost calc ---- */
  function calc(){
    var r=$('#calls-range'); if(!r)return; var out=$('#calc-out'),per=$('#calc-per');
    function up(){var days=+r.value;var v=(299/days);out.textContent='₹'+v.toFixed(0);per.textContent=days+(L()==='hi'?' सुबह / महीना':' mornings / month')}
    r.addEventListener('input',up);document.addEventListener('sahara:lang',up);up();
  }
  /* ---- how-it-works step player ---- */
  function steps(){
    var wrap=$('[data-steps]'); if(!wrap)return;
    var tabs=$$('[data-step]',wrap), panes=$$('[data-pane]',wrap), idx=0, timer;
    function show(i){idx=i;tabs.forEach(function(t,j){t.setAttribute('aria-selected',j===i)});panes.forEach(function(p,j){p.hidden=j!==i})}
    tabs.forEach(function(t,i){t.addEventListener('click',function(){clearInterval(timer);show(i)})});
    show(0);
    if(!reduce)timer=setInterval(function(){show((idx+1)%tabs.length)},6000);
  }


  /* ---- premium motion layer (transform/translate/opacity only; reduced-motion safe) ---- */
  function motion(){
    var root=document.documentElement;
    var prog=$('.scroll-progress');
    var tl=$('[data-timeline]'), steps=tl?$$('.tstep',tl):[];
    var scene=$('[data-parallax-scene]'), layers=scene?$$('[data-depth]',scene):[];
    var story=$('[data-scrollstory]'), par=$$('[data-parallax]');
    var mx=0,my=0,tx=0,ty=0,ticking=false,hasFine=matchMedia('(pointer:fine)').matches;
    function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
    function frame(){
      ticking=false;
      var sy=window.scrollY,H=Math.max(1,document.documentElement.scrollHeight-innerHeight);
      if(prog)prog.style.setProperty('--sp',(sy/H).toFixed(4));
      if(!reduce){
        if(scene){
          var r=scene.getBoundingClientRect(),vis=r.bottom>0&&r.top<innerHeight;
          if(vis){
            var sc=clamp(sy/600,0,1);
            layers.forEach(function(l){var d=+l.dataset.depth;l.style.setProperty('--tx',(mx*d).toFixed(1)+'px');l.style.setProperty('--ty',(my*d*.7-sc*d*2.2).toFixed(1)+'px')});
          }
        }
        par.forEach(function(el){var r=el.getBoundingClientRect();if(r.bottom<-100||r.top>innerHeight+100)return;var k=+el.dataset.parallax||.08;el.style.setProperty('--py',(((r.top+r.height/2)-innerHeight/2)*-k).toFixed(1)+'px')});
        if(story){var r2=story.getBoundingClientRect();var p=clamp(1-(r2.top+r2.height*.2)/innerHeight,0,1);story.style.setProperty('--s9',(.86+.18*p).toFixed(3))}
      }
      if(tl){
        var r3=tl.getBoundingClientRect();var p3=reduce?1:clamp((innerHeight*.78-r3.top)/(r3.height+innerHeight*.1),0,1);
        tl.style.setProperty('--tp',p3.toFixed(3));
        steps.forEach(function(st,i){st.classList.toggle('is-lit',reduce||p3>=(i/(steps.length))+.04)});
      }
    }
    function req(){if(!ticking){ticking=true;requestAnimationFrame(frame)}}
    addEventListener('scroll',req,{passive:true});addEventListener('resize',req);
    if(scene&&hasFine&&!reduce){
      var hero=scene.closest('.hero')||scene;
      hero.addEventListener('pointermove',function(e){var r=hero.getBoundingClientRect();mx=((e.clientX-r.left)/r.width-.5)*2;my=((e.clientY-r.top)/r.height-.5)*2;req()});
      hero.addEventListener('pointerleave',function(){mx=0;my=0;req()});
    }
    /* magnetic CTAs */
    if(hasFine&&!reduce){
      document.addEventListener('pointermove',function(e){
        var b=e.target.closest&&e.target.closest('.btn--primary,.btn--lg');
        $$('.btn.is-mag').forEach(function(x){if(x!==b){x.classList.remove('is-mag');x.style.setProperty('--mx','0px');x.style.setProperty('--my','0px')}});
        if(!b)return;var r=b.getBoundingClientRect();
        b.classList.add('is-mag');
        b.style.setProperty('--mx',(((e.clientX-r.left)/r.width-.5)*10).toFixed(1)+'px');
        b.style.setProperty('--my',(((e.clientY-r.top)/r.height-.5)*8).toFixed(1)+'px');
      });
    }
    /* mobile sticky CTA */
    if(!$('.m-cta')){
      var m=document.createElement('div');m.className='m-cta';
      m.innerHTML='<a class="btn btn--primary btn--lg" href="/app/setup-1.html" data-en="Start 7 free mornings" data-hi="7 सुबह मुफ़्त शुरू करें">'+(L()==='hi'?'7 सुबह मुफ़्त शुरू करें':'Start 7 free mornings')+'</a>';
      document.body.appendChild(m);
      var hero2=$('.hero')||$('.page-hero'),band=$('.cta-band');
      var io=new IntersectionObserver(function(){
        var heroOut=hero2?hero2.getBoundingClientRect().bottom<80:true;
        var bandIn=band?band.getBoundingClientRect().top<innerHeight:false;
        m.classList.toggle('show',heroOut&&!bandIn);
      },{threshold:[0,.01,.5,1]});
      if(hero2)io.observe(hero2);if(band)io.observe(band);
      addEventListener('scroll',function(){var h=hero2?hero2.getBoundingClientRect().bottom<80:true;var b=band?band.getBoundingClientRect().top<innerHeight:false;m.classList.toggle('show',h&&!b)},{passive:true});
      if(window.Sahara&&Sahara.applyLang)Sahara.applyLang(m);
    }
    frame();
  }

  function init(){hero();keypad();ask();big9();billing();calc();steps();motion()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
