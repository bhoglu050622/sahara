/* Sahara — Call situations simulator. Owner: calls builder. */
(function(){
'use strict';
const H = document.documentElement;
const uiLang = () => (H.lang === 'hi' ? 'hi' : 'en');
const RM = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- copy ---------- */
const L = {
  incoming:{hi:'सहारा — सुबह की कसरत',pa:'ਸਹਾਰਾ — ਸਵੇਰ ਦੀ ਕਸਰਤ',en:'Sahara: your morning movement call'},
  greet:{hi:'नमस्ते पापा जी! मैं सहारा हूँ। सुबह की कसरत का समय।',pa:'ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਪਾਪਾ ਜੀ! ਮੈਂ ਸਹਾਰਾ ਹਾਂ। ਸਵੇਰ ਦੀ ਕਸਰਤ ਦਾ ਵੇਲਾ।',en:"Namaste Papa ji! I'm Sahara. Time for your morning movement."},
  ready:{hi:'तैयार हैं तो 1 दबाइए',pa:'ਤਿਆਰ ਹੋ ਤਾਂ 1 ਦਬਾਓ',en:"Press 1 when you're ready."},
  sit:{hi:'कुर्सी पर आराम से बैठिए। रुकना हो तो कभी भी 9 दबाइए।',pa:"ਕੁਰਸੀ 'ਤੇ ਆਰਾਮ ਨਾਲ ਬੈਠੋ। ਰੁਕਣਾ ਹੋਵੇ ਤਾਂ ਕਦੇ ਵੀ 9 ਦਬਾਓ।",en:'Sit comfortably on a chair. Press 9 any time to stop.'},
  arms:{hi:'धीरे से हाथ ऊपर उठाइए',pa:'ਹੌਲੀ ਹੌਲੀ ਬਾਹਾਂ ਉੱਪਰ ਚੁੱਕੋ',en:'Slowly raise your arms.'},
  shoulders:{hi:'कंधे धीरे-धीरे गोल घुमाइए',pa:'ਮੋਢੇ ਹੌਲੀ ਹੌਲੀ ਗੋਲ ਘੁਮਾਓ',en:'Roll your shoulders slowly.'},
  ankles:{hi:'अब टखने गोल घुमाइए',pa:'ਹੁਣ ਗਿੱਟੇ ਗੋਲ ਘੁਮਾਓ',en:'Now rotate your ankles.'},
  good:{hi:'बहुत बढ़िया! ठीक लगा तो 1 दबाइए',pa:'ਬਹੁਤ ਵਧੀਆ! ਠੀਕ ਲੱਗਾ ਤਾਂ 1 ਦਬਾਓ',en:'Very good! Press 1 if that felt fine.'},
  stopped:{hi:'ठीक है, हम रुक गए। आराम कीजिए।',pa:'ਠੀਕ ਹੈ, ਅਸੀਂ ਰੁਕ ਗਏ। ਆਰਾਮ ਕਰੋ।',en:"Okay, we've stopped. Please rest."},
  in30:{hi:'30 सेकंड में आपका हाल पूछेंगे।',pa:'30 ਸਕਿੰਟ ਵਿੱਚ ਤੁਹਾਡਾ ਹਾਲ ਪੁੱਛਾਂਗੇ।',en:"We'll check on you in 30 seconds."},
  check:{hi:'सब ठीक है? 1 दबाइए हाँ, 2 नहीं',pa:'ਸਭ ਠੀਕ ਹੈ? ਹਾਂ ਲਈ 1, ਨਹੀਂ ਲਈ 2 ਦਬਾਓ',en:'Is everything alright? Press 1 for yes, 2 for no.'},
  thanks:{hi:'धन्यवाद पापा जी। परिवार को बता दिया कि सब ठीक है।',pa:'ਧੰਨਵਾਦ ਪਾਪਾ ਜੀ। ਪਰਿਵਾਰ ਨੂੰ ਦੱਸ ਦਿੱਤਾ ਕਿ ਸਭ ਠੀਕ ਹੈ।',en:"Thank you Papa ji. We've told the family you're fine."},
  callingSon:{hi:'घबराइए नहीं। हम आपके बेटे को अभी कॉल कर रहे हैं।',pa:'ਘਬਰਾਓ ਨਾ। ਅਸੀਂ ਤੁਹਾਡੇ ਪੁੱਤਰ ਨੂੰ ਹੁਣੇ ਕਾਲ ਕਰ ਰਹੇ ਹਾਂ।',en:"Don't worry. We're calling your son right now."},
  chest:{hi:'सीने में थोड़ा दर्द हो रहा है…',pa:'ਛਾਤੀ ਵਿੱਚ ਥੋੜ੍ਹਾ ਦਰਦ ਹੋ ਰਿਹਾ ਹੈ…',en:"I'm feeling a little chest pain…"},
  rf:{hi:'रुकिए, आराम कीजिए। हमने आपके बेटे को बता दिया है।',pa:'ਰੁਕੋ, ਆਰਾਮ ਕਰੋ। ਅਸੀਂ ਤੁਹਾਡੇ ਪੁੱਤਰ ਨੂੰ ਦੱਸ ਦਿੱਤਾ ਹੈ।',en:"Please stop and rest. We've told your son."},
  rf108:{hi:'अगर बहुत दर्द है तो 108 पर कॉल करें।',pa:"ਜੇ ਬਹੁਤ ਦਰਦ ਹੈ ਤਾਂ 108 'ਤੇ ਕਾਲ ਕਰੋ।",en:'If the pain is severe, call 108 now.'},
  feel:{hi:'आज कैसा लग रहा है? 1 ठीक हूँ, 2 थका हुआ, 3 तबियत ठीक नहीं',pa:'ਅੱਜ ਕਿਵੇਂ ਲੱਗ ਰਿਹਾ ਹੈ? 1 ਠੀਕ, 2 ਥੱਕਿਆ, 3 ਤਬੀਅਤ ਠੀਕ ਨਹੀਂ',en:'How do you feel today? 1 fine, 2 tired, 3 unwell.'},
  rest:{hi:'कोई बात नहीं, आज आराम कीजिए। कल मिलते हैं।',pa:'ਕੋਈ ਗੱਲ ਨਹੀਂ, ਅੱਜ ਆਰਾਮ ਕਰੋ। ਕੱਲ੍ਹ ਮਿਲਦੇ ਹਾਂ।',en:'No problem, rest today. See you tomorrow.'},
  skip:{hi:'कोई बात नहीं, इसे छोड़ देते हैं।',pa:'ਕੋਈ ਗੱਲ ਨਹੀਂ, ਇਸਨੂੰ ਛੱਡ ਦਿੰਦੇ ਹਾਂ।',en:"No problem, let's skip this one."},
  partialEnd:{hi:'आज 3 में से 2 अभ्यास हुए। बढ़िया!',pa:'ਅੱਜ 3 ਵਿੱਚੋਂ 2 ਕਸਰਤਾਂ ਹੋਈਆਂ। ਵਧੀਆ!',en:'2 of 3 moves done today. Well done!'},
  done:{hi:'आज का अभ्यास पूरा! शाबाश पापा जी!',pa:'ਅੱਜ ਦੀ ਕਸਰਤ ਪੂਰੀ! ਸ਼ਾਬਾਸ਼ ਪਾਪਾ ਜੀ!',en:"Today's practice is complete. Well done, Papa ji!"},
  tomorrow:{hi:'कल सुबह 7:30 बजे फिर मिलेंगे।',pa:'ਕੱਲ੍ਹ ਸਵੇਰੇ 7:30 ਵਜੇ ਫਿਰ ਮਿਲਾਂਗੇ।',en:'See you again tomorrow at 7:30 AM.'},
  noanswer:{hi:'कॉल का जवाब नहीं मिला',pa:'ਕਾਲ ਦਾ ਜਵਾਬ ਨਹੀਂ ਮਿਲਿਆ',en:'No answer'},
  retry:{hi:'15 मिनट बाद फिर कॉल करेंगे',pa:'15 ਮਿੰਟ ਬਾਅਦ ਫਿਰ ਕਾਲ ਕਰਾਂਗੇ',en:"We'll call again in 15 minutes."},
  retry2:{hi:'दूसरी बार कॉल कर रहे हैं…',pa:'ਦੂਜੀ ਵਾਰ ਕਾਲ ਕਰ ਰਹੇ ਹਾਂ…',en:'Calling a second time…'},
  family0:{hi:'आपके बेटे से जोड़ रहे हैं…',pa:'ਤੁਹਾਡੇ ਪੁੱਤਰ ਨਾਲ ਜੋੜ ਰਹੇ ਹਾਂ…',en:'Connecting you to your son…'},
  plan:{hi:'आज डॉ. मेहता का घुटने का प्लान, तीसरा हफ़्ता।',pa:'ਅੱਜ ਡਾ. ਮਹਿਤਾ ਦਾ ਗੋਡੇ ਦਾ ਪਲਾਨ, ਤੀਜਾ ਹਫ਼ਤਾ।',en:"Today: Dr Mehta's knee plan, week 3."},
  pain:{hi:'आज दर्द कितना है? 1 से 5 दबाइए।',pa:'ਅੱਜ ਦਰਦ ਕਿੰਨਾ ਹੈ? 1 ਤੋਂ 5 ਦਬਾਓ।',en:'How much pain today? Press 1 to 5.'},
  slow:{hi:'थोड़ा दर्द है, तो आज धीरे करेंगे। सीढ़ी वाला अभ्यास छोड़ देते हैं।',pa:'ਥੋੜ੍ਹਾ ਦਰਦ ਹੈ, ਤਾਂ ਅੱਜ ਹੌਲੀ ਕਰਾਂਗੇ। ਪੌੜੀ ਵਾਲੀ ਕਸਰਤ ਛੱਡ ਦਿੰਦੇ ਹਾਂ।',en:"A bit of pain, so we'll go slower today and skip the step-ups."},
  okpain:{hi:'बढ़िया, आज पूरा प्लान करेंगे।',pa:'ਵਧੀਆ, ਅੱਜ ਪੂਰਾ ਪਲਾਨ ਕਰਾਂਗੇ।',en:"Good, we'll do the full plan today."},
  pain5:{hi:'बहुत दर्द है, आज अभ्यास नहीं। आराम कीजिए, हम डॉक्टर को बता रहे हैं।',pa:'ਬਹੁਤ ਦਰਦ ਹੈ, ਅੱਜ ਕਸਰਤ ਨਹੀਂ। ਆਰਾਮ ਕਰੋ, ਅਸੀਂ ਡਾਕਟਰ ਨੂੰ ਦੱਸ ਰਹੇ ਹਾਂ।',en:"That's a lot of pain. No exercise today. Rest, we're telling your physio."},
  quad:{hi:'घुटना नीचे दबाइए… 5 सेकंड रोकिए।',pa:'ਗੋਡਾ ਹੇਠਾਂ ਦਬਾਓ… 5 ਸਕਿੰਟ ਰੋਕੋ।',en:'Press your knee down… hold for 5 seconds.'},
  relax:{hi:'और ढीला छोड़िए।',pa:'ਤੇ ਢਿੱਲਾ ਛੱਡੋ।',en:'And relax.'},
  heel:{hi:'एड़ी धीरे-धीरे पीछे खिसकाइए।',pa:'ਅੱਡੀ ਹੌਲੀ ਹੌਲੀ ਪਿੱਛੇ ਖਿਸਕਾਓ।',en:'Slide your heel back, slowly.'},
  physioDone:{hi:'आज का फ़िज़ियो प्लान पूरा। रिपोर्ट डॉक्टर को भेज दी।',pa:'ਅੱਜ ਦਾ ਫ਼ਿਜ਼ੀਓ ਪਲਾਨ ਪੂਰਾ। ਰਿਪੋਰਟ ਡਾਕਟਰ ਨੂੰ ਭੇਜ ਦਿੱਤੀ।',en:"Today's physio plan is done. Report sent to your physio."},
  first:{hi:'यह आपकी पहली कॉल है। धीरे-धीरे, आराम से।',pa:'ਇਹ ਤੁਹਾਡੀ ਪਹਿਲੀ ਕਾਲ ਹੈ। ਹੌਲੀ ਹੌਲੀ, ਆਰਾਮ ਨਾਲ।',en:'This is your first call. Slowly, gently.'}
};
const NUM = {hi:{d:['१','२','३','४','५'],w:['एक','दो','तीन','चार','पाँच']},pa:{d:['੧','੨','੩','੪','੫'],w:['ਇੱਕ','ਦੋ','ਤਿੰਨ','ਚਾਰ','ਪੰਜ']}};
const PILL = {
  idle:{hi:'तैयार',pa:'ਤਿਆਰ'}, ring:{hi:'कॉल आ रही है',pa:'ਕਾਲ ਆ ਰਹੀ ਹੈ'}, live:{hi:'कॉल चल रही है',pa:'ਕਾਲ ਚੱਲ ਰਹੀ ਹੈ'},
  stopped:{hi:'रुका हुआ',pa:'ਰੁਕਿਆ ਹੋਇਆ'}, check:{hi:'हाल-चाल',pa:'ਹਾਲ-ਚਾਲ'}, alert:{hi:'कॉल रुक गई',pa:'ਕਾਲ ਰੁਕ ਗਈ'},
  rest:{hi:'आराम का दिन',pa:'ਆਰਾਮ ਦਾ ਦਿਨ'}, missed:{hi:'मिस्ड कॉल',pa:'ਮਿਸਡ ਕਾਲ'}, done:{hi:'पूरा हुआ',pa:'ਪੂਰਾ ਹੋਇਆ'}
};
const WHO = {sahara:{hi:'सहारा',pa:'ਸਹਾਰਾ'}, elder:{hi:'पापा जी',pa:'ਪਾਪਾ ਜੀ'}};
const KEYLBL = {'1':{hi:'हाँ',pa:'ਹਾਂ'},'2':{hi:'नहीं',pa:'ਨਹੀਂ'},'3':{hi:'दोबारा',pa:'ਦੁਬਾਰਾ'},'9':{hi:'रुको',pa:'ਰੁਕੋ'},'0':{hi:'परिवार',pa:'ਪਰਿਵਾਰ'}};

const WA = {
  answered:{en:'Papa ji picked up at 7:30 AM. Today\u2019s session is starting.',hi:'पापा जी ने सुबह 7:30 पर कॉल उठाया। आज का अभ्यास शुरू।'},
  active:{en:'Arm raises done, 5 of 5. Papa ji pressed 1: felt fine.',hi:'हाथ उठाना पूरा, 5 में से 5। पापा जी ने 1 दबाया: ठीक लगा।'},
  stop:{en:'Papa ji pressed 9. The session stopped instantly. We\u2019ll check on him in 30 seconds.',hi:'पापा जी ने 9 दबाया। अभ्यास तुरंत रुका। 30 सेकंड में हाल पूछेंगे।'},
  calmOk:{en:'Calm check: Papa ji pressed 1. He\u2019s fine and resting.',hi:'हाल-चाल: पापा जी ने 1 दबाया। वे ठीक हैं, आराम कर रहे हैं।'},
  calmNo:{en:'Papa ji pressed 2: he is not okay. Please call him now.',hi:'पापा जी ने 2 दबाया: वे ठीक नहीं हैं। कृपया अभी कॉल करें।'},
  rf:{en:'Red flag, 7:41 AM: Papa ji said \u201cchest pain\u201d. Session stopped. Call him now. If it\u2019s severe, call 108.',hi:'रेड फ़्लैग, 7:41: पापा जी ने \u201cसीने में दर्द\u201d कहा। अभ्यास रोका गया। अभी कॉल करें। गंभीर हो तो 108 पर।'},
  rest:{en:'Rest day: Papa ji felt tired and pressed 2. No exercise today. Next call tomorrow at 7:30 AM.',hi:'आराम का दिन: पापा जी थके थे, 2 दबाया। आज अभ्यास नहीं। अगली कॉल कल सुबह 7:30।'},
  partial:{en:'Partial session: 2 of 3 moves. He skipped shoulder rolls by pressing 2. No pain reported.',hi:'आधा अभ्यास: 3 में से 2। कंधे घुमाना 2 दबाकर छोड़ा। कोई दर्द नहीं बताया।'},
  missed1:{en:'The 7:30 AM call wasn\u2019t answered. Trying again at 7:45.',hi:'7:30 की कॉल नहीं उठी। 7:45 पर फिर कोशिश करेंगे।'},
  missed2:{en:'Papa ji didn\u2019t pick up at 7:30 or 7:45. Maybe give him a quick call?',hi:'पापा जी ने 7:30 और 7:45 की कॉल नहीं उठाई। एक बार कॉल कर लें?'},
  done:{en:'Day 1 done! 7 minutes, 3 of 3 moves, no pain. His 14-day streak has begun.',hi:'पहला दिन पूरा! 7 मिनट, 3 में से 3 अभ्यास, कोई दर्द नहीं। 14 दिन का सिलसिला शुरू।'},
  key0:{en:'Papa ji pressed 0: he\u2019d like to talk to you.',hi:'पापा जी ने 0 दबाया: वे आपसे बात करना चाहते हैं।'},
  yday:{en:'Yesterday: 3 of 3 moves, 7 minutes, no pain. Next call 7:30 AM.',hi:'कल: 3 में से 3 अभ्यास, 7 मिनट, कोई दर्द नहीं। अगली कॉल सुबह 7:30।'},
  setup:{en:'Setup done. Papa ji\u2019s first Sahara call is at 7:30 AM tomorrow, in Hindi.',hi:'सेटअप पूरा। पापा जी की पहली सहारा कॉल कल सुबह 7:30 पर, हिंदी में।'},
  planset:{en:'Dr Mehta (physio) set week 3 of the knee plan: quad sets, heel slides, step-ups.',hi:'डॉ. मेहता (फ़िज़ियो) ने घुटने के प्लान का तीसरा हफ़्ता तय किया: क्वाड सेट, एड़ी खिसकाना, सीढ़ी।'},
  physio:{en:'Physio session, knee plan week 3: pain 4 of 5, so Sahara slowed the pace and skipped step-ups. 2 of 3 exercises done.',hi:'फ़िज़ियो सत्र, घुटना प्लान हफ़्ता 3: दर्द 5 में से 4, इसलिए सहारा ने रफ़्तार धीमी की और सीढ़ी छोड़ी। 3 में से 2 अभ्यास पूरे।'},
  physio5:{en:'Papa ji rated knee pain 5 of 5. No exercise today. His physio has been told. You may want to call him.',hi:'पापा जी ने घुटने का दर्द 5 में से 5 बताया। आज अभ्यास नहीं। फ़िज़ियो को बता दिया। एक बार कॉल कर लें।'},
  physioReport:{en:'Report sent to Dr Mehta (physio): pain trend, reps, holds and the skipped exercise.',hi:'डॉ. मेहता (फ़िज़ियो) को रिपोर्ट भेजी: दर्द का रुझान, गिनती, होल्ड और छोड़ा गया अभ्यास।'},
  callBtn:{en:'Call Papa ji',hi:'पापा जी को कॉल करें'}
};
const LOG = {
  dial:{en:'Calling +91 98••• ••821 (keypad phone, 2G)',hi:'+91 98••• ••821 पर कॉल (कीपैड फ़ोन, 2G)'},
  answered:{en:'Answered. Listening for keys 1 2 3 9 0',hi:'कॉल उठी। 1 2 3 9 0 बटन सुन रहे हैं'},
  stt:{en:'Speech recognition on (Sarvam, Hindi + Punjabi)',hi:'आवाज़ पहचान चालू (Sarvam, हिंदी + पंजाबी)'},
  pace:{en:'Pace slowed 15% for a first-week caller',hi:'पहले हफ़्ते के लिए रफ़्तार 15% धीमी'},
  reps:{en:'Rep counter 5/5, key 1 = felt fine',hi:'गिनती 5/5, बटन 1 = ठीक लगा'},
  dtmf9:{en:'Key 9 detected. Call audio cut in 0.1 s, before any AI runs',hi:'बटन 9 मिला। 0.1 सेकंड में आवाज़ बंद, AI से पहले'},
  timer30:{en:'Calm-check timer started: 30 s',hi:'हाल-चाल टाइमर शुरू: 30 सेकंड'},
  okKey:{en:'Key 1 = all okay',hi:'बटन 1 = सब ठीक'},
  noKey:{en:'Key 2 = not okay. Escalating to son',hi:'बटन 2 = ठीक नहीं। बेटे को सूचना'},
  heard:{en:'Heard \u201cसीने में दर्द\u201d = chest pain. Red-flag word match',hi:'सुना \u201cसीने में दर्द\u201d। रेड-फ़्लैग शब्द मिला'},
  lock:{en:'Session locked for today. No more moves',hi:'आज के लिए अभ्यास बंद'},
  waSent:{en:'WhatsApp sent to Aman (son)',hi:'अमन (बेटे) को WhatsApp भेजा'},
  mood:{en:'Mood check: tired. Switched to a rest day',hi:'हाल: थके हैं। आज आराम का दिन'},
  skip:{en:'Move skipped. Tomorrow\u2019s plan eases shoulders',hi:'अभ्यास छोड़ा। कल का प्लान कंधों के लिए हल्का'},
  noans:{en:'No answer after 45 s. Retry scheduled in 15 min',hi:'45 सेकंड तक जवाब नहीं। 15 मिनट बाद फिर'},
  noans2:{en:'Second call missed. Family nudged',hi:'दूसरी कॉल भी मिस। परिवार को बताया'},
  summary:{en:'Summary written, streak 1 of 14',hi:'सारांश तैयार, सिलसिला 1/14'},
  plan:{en:'Loaded clinician plan: knee replacement, week 3 (Dr Mehta)',hi:'डॉक्टर का प्लान लोड: घुटना बदलाव, हफ़्ता 3 (डॉ. मेहता)'},
  pain4:{en:'Pain 4/5. Physio rule: pace slowed 30%, step-ups skipped',hi:'दर्द 4/5। फ़िज़ियो नियम: रफ़्तार 30% धीमी, सीढ़ी छोड़ी'},
  painLow:{en:'Pain low. Full plan as prescribed',hi:'दर्द कम। पूरा प्लान, जैसा लिखा है'},
  pain5:{en:'Pain 5/5. Session cancelled, physio + family alerted',hi:'दर्द 5/5। सत्र रद्द, फ़िज़ियो और परिवार को सूचना'},
  hold:{en:'Hold timer 5 s per rep, 3 reps',hi:'होल्ड टाइमर 5 सेकंड, 3 बार'},
  report:{en:'Physio report sent to Dr Mehta',hi:'डॉ. मेहता को फ़िज़ियो रिपोर्ट भेजी'},
  key0:{en:'Key 0: bridging call to son',hi:'बटन 0: बेटे से जोड़ रहे हैं'}
};
const FLASH = {
  stop:{en:'9 pressed. Stopped in 0.1 s',hi:'9 दबाया। 0.1 सेकंड में रुका'},
  rf:{en:'Red flag heard. Session stopped',hi:'रेड फ़्लैग। अभ्यास रुका'},
  ok:{en:'Family told: all okay',hi:'परिवार को बताया: सब ठीक'},
  done:{en:'Day 1 complete',hi:'पहला दिन पूरा'},
  rest:{en:'Rest day, no pressure',hi:'आराम का दिन'},
  missed:{en:'Retry in 15 min',hi:'15 मिनट में फिर कॉल'},
  fam:{en:'Calling family',hi:'परिवार को कॉल'}
};

const SCENES = [
  {id:'ring',tone:'call',page:'/calls/index.html#ring',t:{en:'Morning ring',hi:'सुबह की घंटी'},s:{en:'7:30 AM, any phone',hi:'7:30, कोई भी फ़ोन'},
    d:{en:'Sahara rings at the time the family picked. No app, no internet. Papa ji answers like any normal call.',hi:'परिवार के चुने समय पर सहारा कॉल करता है। न ऐप, न इंटरनेट। पापा जी आम कॉल की तरह उठाते हैं।'}},
  {id:'active',tone:'call',page:'/calls/active.html',t:{en:'Guided session',hi:'अभ्यास'},s:{en:'Counted moves, live voice',hi:'गिनती के साथ, लाइव आवाज़'},
    d:{en:'Slow, seated moves counted aloud in Hindi or Punjabi. Papa ji answers with keys: 1 yes, 2 no, 3 repeat.',hi:'धीमे, बैठकर किए अभ्यास, हिंदी या पंजाबी में गिनती। पापा जी बटन से जवाब देते हैं: 1 हाँ, 2 नहीं, 3 दोबारा।'}},
  {id:'stop',tone:'stop',page:'/calls/stop.html',t:{en:'Press 9 to stop',hi:'9 दबाकर रुकें'},s:{en:'Instant, every time',hi:'तुरंत, हर बार'},
    d:{en:'Key 9 is read by the phone line itself, so the stop happens before any AI runs. Try it: press 9 on the phone.',hi:'बटन 9 फ़ोन लाइन ख़ुद पढ़ती है, इसलिए AI से पहले अभ्यास रुकता है। आज़माइए: फ़ोन पर 9 दबाइए।'}},
  {id:'calm',tone:'call',page:'/calls/calm-check.html',t:{en:'30-second calm check',hi:'30 सेकंड का हाल-चाल'},s:{en:'After every stop',hi:'हर बार रुकने के बाद'},
    d:{en:'Thirty seconds after a stop, Sahara asks one question. 1 means fine. 2 means the family gets a call right away.',hi:'रुकने के 30 सेकंड बाद सहारा एक सवाल पूछता है। 1 यानी ठीक। 2 यानी परिवार को तुरंत कॉल।'}},
  {id:'redflag',tone:'stop',page:'/calls/red-flag.html',t:{en:'Red flag heard',hi:'रेड फ़्लैग'},s:{en:'Chest pain, dizziness',hi:'सीने में दर्द, चक्कर'},
    d:{en:'If Papa ji says words like chest pain or dizzy, the session ends, the family is alerted and 108 is offered.',hi:'अगर पापा जी सीने में दर्द या चक्कर जैसे शब्द कहें, अभ्यास रुकता है, परिवार को सूचना जाती है और 108 बताया जाता है।'}},
  {id:'rest',tone:'call',page:'/calls/rest-day.html',t:{en:'Rest day',hi:'आराम का दिन'},s:{en:'Tired? Skip today',hi:'थके हैं? आज छुट्टी'},
    d:{en:'Every call starts with how he feels. Tired or unwell means rest, with no guilt and no nagging.',hi:'हर कॉल हाल पूछकर शुरू होती है। थके या बीमार हों तो आराम, बिना किसी दबाव के।'}},
  {id:'partial',tone:'call',page:'/calls/active.html#partial',t:{en:'Partial session',hi:'आधा अभ्यास'},s:{en:'Skip one move with 2',hi:'2 दबाकर एक छोड़ें'},
    d:{en:'Pressing 2 skips a move that feels hard. Sahara notes it and eases tomorrow\u2019s plan.',hi:'मुश्किल लगे तो 2 दबाकर अभ्यास छोड़ें। सहारा इसे नोट करके कल का प्लान हल्का करता है।'}},
  {id:'physio',tone:'call',page:'/calls/physio.html',t:{en:'Physio plan session',hi:'फ़िज़ियो प्लान'},s:{en:'Knee plan, week 3',hi:'घुटने का प्लान, हफ़्ता 3'},
    d:{en:'His physio sets the plan. Sahara guides the reps and holds, asks about pain first, and eases the plan when it hurts. A report goes back to the physio.',hi:'प्लान फ़िज़ियो तय करते हैं। सहारा गिनती और होल्ड कराता है, पहले दर्द पूछता है और दर्द हो तो प्लान हल्का करता है। रिपोर्ट फ़िज़ियो को जाती है।'}},
  {id:'missed',tone:'call',page:'/calls/index.html#missed',t:{en:'Missed call',hi:'मिस्ड कॉल'},s:{en:'Retry, then WhatsApp',hi:'फिर कोशिश, फिर WhatsApp'},
    d:{en:'No answer? Sahara tries once more after 15 minutes, then gently lets the family know.',hi:'जवाब नहीं? सहारा 15 मिनट बाद एक बार फिर कॉल करता है, फिर परिवार को बताता है।'}},
  {id:'done',tone:'call',page:'/calls/first-call-done.html',t:{en:'First call done',hi:'पहली कॉल पूरी'},s:{en:'Day 1 of 14',hi:'14 में से पहला दिन'},
    d:{en:'The first morning ends with a small celebration and a WhatsApp summary the whole family can read.',hi:'पहली सुबह एक छोटे जश्न और WhatsApp सारांश के साथ ख़त्म होती है, जिसे पूरा परिवार पढ़ सकता है।'}}
];

/* ---------- icons ---------- */
const IC = {
  phone:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z"/></svg>',
  end:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .4-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85a1 1 0 0 1-1.41-.02L.29 13.07a1 1 0 0 1 0-1.41C3.34 8.77 7.46 7 12 7s8.66 1.77 11.71 4.66a1 1 0 0 1 0 1.41l-2.48 2.48a1 1 0 0 1-1.41.02c-.79-.73-1.68-1.36-2.66-1.85a1 1 0 0 1-.56-.9v-3.1A15 15 0 0 0 12 9z"/></svg>',
  pause:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M10 8.5v7M14 8.5v7"/></svg>',
  heart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M8 12h2l1-2 2 4 1-2h2"/></svg>',
  sun:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>',
  missed:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l6 6 4-4M13 7v4h-4" /><path d="M4 17c2.3-2.1 5-3 8-3s5.7.9 8 3"/></svg>',
  star:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>',
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M7.5 12.3l3 3 6-6.3"/></svg>',
  ticks:'<svg viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M1 6.2l3.2 3.2L10.6 2.8"/><path d="M7.4 8.8l.6.6 6.4-6.6"/></svg>'
};

/* ---------- audio (only after a click) ---------- */
const Audio = {
  ctx:null, on:false,
  enable(){ if(!this.ctx){ try{ this.ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return false; } } this.ctx.resume(); this.on = true; return true; },
  beep(freqs, dur, vol=.08, type='sine', at=0){
    if(!this.on||!this.ctx) return; const c=this.ctx, t=c.currentTime+at, g=c.createGain();
    g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.02); g.gain.setValueAtTime(vol,t+dur-.04); g.gain.linearRampToValueAtTime(0,t+dur);
    g.connect(c.destination); freqs.forEach(f=>{const o=c.createOscillator(); o.type=type; o.frequency.value=f; o.connect(g); o.start(t); o.stop(t+dur+.02);});
  },
  dtmf(k){ const m={'1':[697,1209],'2':[697,1336],'3':[697,1477],'4':[770,1209],'5':[770,1336],'6':[770,1477],'7':[852,1209],'8':[852,1336],'9':[852,1477],'*':[941,1209],'0':[941,1336],'#':[941,1477]}; this.beep(m[k]||[440],.14,.06); },
  ring(){ this.beep([400,450],.4,.05); this.beep([400,450],.4,.05,'sine',.6); },
  chime(){ [523.25,659.25,783.99,1046.5].forEach((f,i)=>this.beep([f],.35,.05,'triangle',i*.13)); },
  stop(){ this.beep([392],.18,.07,'triangle'); this.beep([261.6],.32,.07,'triangle',.18); },
  alert(){ this.beep([660],.25,.05,'triangle'); this.beep([494],.35,.05,'triangle',.3); }
};

/* ---------- helpers ---------- */
function setT(el, obj){ el.setAttribute('data-en', obj.en); el.setAttribute('data-hi', obj.hi); el.textContent = obj[uiLang()]; return el; }
function mk(tag, cls, html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
const KEYS = ['1','2','3','4','5','6','7','8','9','*','0','#'];

function phoneMarkup(){
  const keys = KEYS.map(k=>`<button type="button" class="c-key" data-key="${k}" aria-label="${k}"><b>${k}</b><small data-kl="${k}"></small></button>`).join('');
  return `<div class="c-phone__ripples" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="c-flash" aria-hidden="true"></div>
  <div class="c-phone__body">
    <div class="c-screen" aria-live="polite">
      <div class="c-sb" aria-hidden="true"><span class="c-clock">7:30</span><span class="c-sb__r"><span class="c-bars"><i></i><i></i><i></i><i></i></span><span class="c-net">4G</span><span class="c-batt"></span></span></div>
      <div class="c-top"><div class="c-who">Sahara<small class="c-timer">00:00</small></div><span class="c-pill"></span></div>
      <div class="c-mid"></div>
      <div class="c-cap"><span class="c-cap__who"></span><div class="c-cap__n"></div><div class="c-cap__g" lang="en"></div></div>
      <div class="c-wave" aria-hidden="true">${'<i></i>'.repeat(17)}</div>
      <div class="c-dots" aria-hidden="true"></div>
      <div class="c-actions" data-show="live check"><button type="button" data-key="1"><span data-al="1"></span> <small>(1)</small></button><button type="button" data-key="2"><span data-al="2"></span> <small>(2)</small></button><button type="button" class="c-a9" data-key="9"><span data-al="9"></span> <small>(9)</small></button></div>
      <div class="c-answer" data-show="ring"><button type="button" class="c-dec" data-key="decline" aria-label="Decline">${IC.end}</button><button type="button" class="c-acc" data-key="1" aria-label="Answer">${IC.phone}</button></div>
    </div>
    <div class="c-nav" aria-hidden="true"><span class="g">${IC.phone}</span><span class="d"></span><span class="r">${IC.end}</span></div>
    <div class="c-keys">${keys}</div>
  </div>`;
}

class Cancel extends Error{}

class Sim{
  constructor(root){
    this.root = root; this.token = 0; this.callLang = root.dataset.callLang || 'hi';
    this.speed = 1; this.timerInt = null; this.secs = 0; this.pending = null; this.lastLine = null;
    this.autoplay = root.hasAttribute('data-autoplay'); this.loop = root.dataset.loop || null;
    this.phones = [...root.querySelectorAll('[data-phone]')].map(host=>{
      const p = mk('div','c-phone c-phone--'+(host.dataset.skin||'keypad')); p.dataset.state='idle'; p.innerHTML = phoneMarkup(); host.appendChild(p);
      p.addEventListener('click', e=>{ const b=e.target.closest('[data-key]'); if(!b) return; this.press(b.dataset.key, {user:true, el:b, x:e.clientX, y:e.clientY}); });
      return p;
    });
    this.feed = root.querySelector('[data-feed]'); this.logEl = root.querySelector('[data-log]');
    this.narr = root.querySelector('[data-narr]'); this.list = root.querySelector('[data-picker]');
    this.bindControls(); this.applyCallLang();
    document.addEventListener('keydown', e=>{
      if(!this.inView() || e.target.closest('input,textarea,select')) return;
      if(/^[0-9*#]$/.test(e.key)){ this.press(e.key,{user:true}); }
    });
    document.addEventListener('sahara:lang', ()=>this.refreshUi());
    const start = (location.hash||'').slice(1); const first = SCENES.find(s=>s.id===start) ? start : (root.dataset.scene||'ring');
    const go = ()=>this.play(first);
    if(root.dataset.liveStage === '1'){
      this.visible = true;
    } else if('IntersectionObserver' in window){
      let started=false; const io=new IntersectionObserver(es=>{ es.forEach(en=>{ this.visible = en.isIntersecting; if(en.isIntersecting && !started){ started=true; go(); } }); },{threshold:.25}); io.observe(root);
    } else go();
  }
  inView(){ return this.visible !== false; }
  bindControls(){
    const r=this.root;
    r.querySelectorAll('[data-skin-btn]').forEach(b=>b.addEventListener('click',()=>{
      const skin=b.dataset.skinBtn; r.querySelectorAll('[data-skin-btn]').forEach(x=>x.setAttribute('aria-pressed', String(x===b)));
      this.phones.forEach(p=>{ p.classList.remove('c-phone--keypad','c-phone--smart'); p.classList.add('c-phone--'+skin); }); this.applyShow();
    }));
    r.querySelectorAll('[data-lang-btn]').forEach(b=>b.addEventListener('click',()=>{
      this.callLang=b.dataset.langBtn; r.querySelectorAll('[data-lang-btn]').forEach(x=>x.setAttribute('aria-pressed', String(x===b))); this.applyCallLang();
    }));
    const snd=r.querySelector('[data-sound]'); if(snd) snd.addEventListener('click',()=>{
      if(Audio.on){ Audio.on=false; snd.setAttribute('aria-pressed','false'); } else if(Audio.enable()){ snd.setAttribute('aria-pressed','true'); Audio.chime(); }
    });
    const auto=r.querySelector('[data-auto]'); if(auto){ auto.setAttribute('aria-pressed', String(this.autoplay)); auto.addEventListener('click',()=>{ this.setAuto(!this.autoplay); if(this.autoplay && this.idleDone) this.next(); }); }
    const replay=r.querySelector('[data-replay]'); if(replay) replay.addEventListener('click',()=>this.play(this.current||'ring'));
    if(this.list){
      this.list.innerHTML = SCENES.map(s=>`<li><button type="button" data-scene-btn="${s.id}" data-tone="${s.tone}"><span data-en="${s.t.en}" data-hi="${s.t.hi}">${s.t[uiLang()]}</span><small data-en="${s.s.en}" data-hi="${s.s.hi}">${s.s[uiLang()]}</small><span class="c-prog"></span></button></li>`).join('');
      this.list.addEventListener('click',e=>{ const b=e.target.closest('[data-scene-btn]'); if(b){ this.play(b.dataset.sceneBtn); history.replaceState(null,'','#'+b.dataset.sceneBtn); } });
    }
  }
  setAuto(v){ this.autoplay=v; const a=this.root.querySelector('[data-auto]'); if(a) a.setAttribute('aria-pressed', String(v)); }
  applyCallLang(){
    const l=this.callLang;
    this.phones.forEach(p=>{
      p.querySelectorAll('[data-kl]').forEach(s=>{ const o=KEYLBL[s.dataset.kl]; s.textContent=o?o[l]:''; s.classList.toggle('c-pa', l==='pa'); });
      p.querySelectorAll('[data-al]').forEach(s=>{ s.textContent=KEYLBL[s.dataset.al][l]; s.classList.toggle('c-pa', l==='pa'); });
      p.querySelector('.c-pill').textContent = PILL[p.dataset.state][l];
      p.querySelector('.c-who').firstChild.textContent = l==='pa'?'ਸਹਾਰਾ ':'सहारा ';
    });
    if(this.lastLine) this.say(this.lastLine.line, Object.assign({}, this.lastLine.o, {quiet:true}));
    if(this.lastNum) this.num(this.lastNum, true);
  }
  refreshUi(){ /* site.js swaps data-en/hi; nothing else needed */ }
  each(fn){ this.phones.forEach(fn); }
  q(sel){ return this.phones.map(p=>p.querySelector(sel)); }

  /* --- state primitives --- */
  state(s){
    this.each(p=>{ p.dataset.state=s; p.querySelector('.c-pill').textContent=PILL[s][this.callLang]; });
    this.applyShow();
    if(s==='live'||s==='ring') this._stop9Arm = performance.now();
  }
  applyShow(){ this.each(p=>p.querySelectorAll('[data-show]').forEach(el=>el.classList.toggle('is-shown', el.dataset.show.split(' ').includes(p.dataset.state)))); }
  mid(html){ this.lastNum=null; this.q('.c-mid').forEach(m=>{ m.innerHTML=html; }); }
  icon(name, extra=''){ this.mid(`<div class="c-icon">${IC[name]}</div>${extra}`); }
  num(n, quiet){
    this.lastNum=n; const N=NUM[this.callLang], pa=this.callLang==='pa'?' c-pa':'';
    this.q('.c-mid').forEach(m=>{ m.innerHTML=`<div class="c-num${quiet?'':' is-pop'}"><b class="${pa}">${N.d[n-1]}</b><span class="${pa}">${N.w[n-1]}</span></div>`; });
    if(!quiet) Audio.beep([880],.06,.03);
  }
  count(total){ this.mid(`<div class="c-count"><svg viewBox="0 0 80 80"><circle class="bg" cx="40" cy="40" r="36"/><circle class="fg" cx="40" cy="40" r="36"/></svg><b>${total}</b></div>`); }
  countSet(v,total){ this.q('.c-count').forEach(c=>{ if(!c) return; c.querySelector('b').textContent=v; c.querySelector('.fg').style.strokeDashoffset = 226*(1-v/total); }); }
  say(line, o={}){
    this.lastLine={line,o};
    const l=this.callLang, who=o.elder?'elder':'sahara';
    this.each(p=>{
      const cap=p.querySelector('.c-cap'); cap.classList.remove('is-in'); void cap.offsetWidth; if(!o.quiet) cap.classList.add('is-in');
      cap.classList.toggle('is-elder', !!o.elder);
      cap.querySelector('.c-cap__who').textContent = WHO[who][l];
      const n=cap.querySelector('.c-cap__n'); n.textContent=line[l]; n.classList.toggle('c-pa', l==='pa'); n.lang = l==='pa'?'pa':'hi';
      cap.querySelector('.c-cap__g').textContent=line.en;
      if(!o.quiet){ p.classList.add('is-talking'); p.classList.toggle('is-elder-talking', !!o.elder); }
    });
    if(!o.quiet){ clearTimeout(this.talkT); const dur = o.dur || Math.min(3200, 900 + line.hi.length*45); this.talkT=setTimeout(()=>this.each(p=>p.classList.remove('is-talking','is-elder-talking')), dur); }
  }
  clearCap(){ this.lastLine=null; this.q('.c-cap').forEach(c=>{ c.querySelector('.c-cap__who').textContent=''; c.querySelector('.c-cap__n').textContent=''; c.querySelector('.c-cap__g').textContent=''; }); }
  dots(arr){ this.q('.c-dots').forEach(d=>{ d.innerHTML = arr.map(s=>`<i class="${s?'is-'+s:''}"></i>`).join(''); }); }
  timer(start){ clearInterval(this.timerInt); this.secs=start; const f=()=>{ const m=String(Math.floor(this.secs/60)).padStart(2,'0'), s=String(this.secs%60).padStart(2,'0'); this.q('.c-timer').forEach(t=>t.textContent=m+':'+s); }; f(); this.timerInt=setInterval(()=>{ this.secs++; f(); },1000); }
  timerStop(){ clearInterval(this.timerInt); }
  clock(t){ this.q('.c-clock').forEach(c=>c.textContent=t); }
  flash(obj, kind='stop', ms=2400){
    this.each(p=>{ const f=p.querySelector('.c-flash'); f.className='c-flash is-'+kind; setT(f,obj); void f.offsetWidth; f.classList.add('is-on'); clearTimeout(f._t); f._t=setTimeout(()=>f.classList.remove('is-on'),ms); });
  }
  shake(){ this.each(p=>{ p.classList.remove('is-shake'); void p.offsetWidth; p.classList.add('is-shake'); }); }
  confetti(){
    if(RM.matches) return;
    this.each(p=>{
      const host=p.closest('.c-stagewrap')||p; const box=mk('div','c-confetti'); const cols=['#F6C343','#0F7B4F','#14213D','#FFEFD3','#C0FFD7'];
      for(let i=0;i<46;i++){ const c=mk('i'); c.style.left=(Math.random()*100)+'%'; c.style.background=cols[i%cols.length]; c.style.setProperty('--dx',(Math.random()*160-80)+'px'); c.style.setProperty('--r',(Math.random()*720-360)+'deg'); c.style.animationDelay=(Math.random()*.5)+'s'; if(i%3===0){c.style.borderRadius='50%';c.style.width='9px';c.style.height='9px';} box.appendChild(c); }
      host.appendChild(box); setTimeout(()=>box.remove(),3400);
    });
  }
  chip(t){ if(!this.feed) return; const e=this.feed.querySelector('.c-empty'); if(e) e.remove(); const c=mk('div','c-chip'); setT(c,t); this.feed.appendChild(c); this.trimFeed(); this.feed.scrollTop=this.feed.scrollHeight; }
  trimFeed(){ const all=this.feed.children; while(all.length>28) all[0].remove(); }
  wa(obj, kind='', btn, o={}){
    if(!this.feed) return; const e=this.feed.querySelector('.c-empty'); if(e) e.remove();
    const m=mk('div','c-msg'+(kind?' is-'+kind:'')+(o.instant?' is-read is-instant':'')); const p=mk('div'); setT(p,obj); m.appendChild(p);
    if(btn){ const a=mk('a','c-msgbtn'+(kind==='stop'?' is-stop':'')); a.href='tel:+910000000000'; setT(a,WA.callBtn); a.addEventListener('click',ev=>ev.preventDefault()); m.appendChild(a); }
    const meta=mk('div','c-msg__meta'); meta.innerHTML=`<span></span>${IC.ticks}`; const ts=meta.firstChild; if(o.time==='Yesterday') setT(ts,{en:'Yesterday',hi:'कल'}); else ts.textContent=this.q('.c-clock')[0].textContent+' AM'; m.appendChild(meta);
    this.feed.appendChild(m); this.trimFeed(); this.feed.scrollTop=this.feed.scrollHeight; if(o.instant) return; setTimeout(()=>m.classList.add('is-read'),1400);
    Audio.beep([1046],.08,.03,'sine'); Audio.beep([1318],.1,.03,'sine',.09);
  }
  log(obj, kind=''){
    if(!this.logEl) return; const li=mk('li', kind?'is-'+kind:''); const tm=mk('time'); tm.textContent=this.q('.c-timer')[0].textContent; const sp=mk('span'); setT(sp,obj); li.append(tm,sp); this.logEl.appendChild(li); this.logEl.scrollTop=this.logEl.scrollHeight;
  }
  resetSide(){
    if(this.feed){ this.feed.innerHTML=''; const e=mk('p','c-empty'); setT(e,{en:'Family WhatsApp updates appear here as the call plays.',hi:'कॉल के साथ परिवार के WhatsApp संदेश यहाँ दिखेंगे।'}); this.feed.appendChild(e); }
    if(this.logEl) this.logEl.innerHTML='';
  }

  /* --- keys --- */
  press(k, o={}){
    // visual
    this.each(p=>{
      p.querySelectorAll(`[data-key="${k}"]`).forEach(el=>{ el.classList.add('is-press'); setTimeout(()=>el.classList.remove('is-press'),180);
        if(k==='9'&&el.classList.contains('c-key')){ el.classList.remove('is-boom'); void el.offsetWidth; el.classList.add('is-boom'); }
        if(!o.user && !RM.matches){ const r=el.getBoundingClientRect(), pr=p.getBoundingClientRect(); if(r.width){ const t=mk('span','c-tap'); t.style.left=(r.left-pr.left+r.width/2)+'px'; t.style.top=(r.top-pr.top+r.height/2)+'px'; p.appendChild(t); setTimeout(()=>t.remove(),700);} }
      });
    });
    if(/^[0-9*#]$/.test(k)) Audio.dtmf(k);
    if(!o.user) return;
    const st=this.phones[0].dataset.state;
    if(this.pending && this.pending.keys.includes(k)){ const r=this.pending.resolve; this.pending=null; this.setAuto(false); r(k); return; }
    if(k==='9' && ['live','ring','check','rest','done','idle'].includes(st)){
      const ms = Math.max(1, Math.round(performance.now() - (this._stop9Arm || performance.now())));
      try{ document.dispatchEvent(new CustomEvent('sahara:stop9',{detail:{ms,key:k}})); }catch(e){}
      if(window.__saharaCallsOnStop9) window.__saharaCallsOnStop9(this, ms);
      this.setAuto(false); this.play('stop',{user:true}); return;
    }
    if(k==='3' && this.lastLine && st==='live'){ this.say(this.lastLine.line, this.lastLine.o); return; }
    if(k==='0' && ['live','check','stopped','rest'].includes(st)){ this.flash(FLASH.fam,'neel'); this.say(L.family0); this.log(LOG.key0); this.wa(WA.key0,'warn'); return; }
    if(k==='decline' && st==='ring'){ this.setAuto(false); this.play('missed',{user:true}); return; }
  }
  waitKey(keys, ms, def, token){
    return new Promise((res,rej)=>{
      let t; this.pending={keys, resolve:k=>{ clearTimeout(t); token===this.token?res(k):rej(new Cancel()); }};
      t=setTimeout(()=>{ if(token!==this.token) return rej(new Cancel()); this.pending=null; this.press(def,{auto:true}); res(def); }, ms);
      this._cancelPending = ()=>{ clearTimeout(t); rej(new Cancel()); };
    });
  }

  /* --- player --- */
  async play(id, opts={}){
    const token=++this.token; this.current=id; this.idleDone=false;
    if(this._cancelPending){ try{this._cancelPending();}catch(e){} this._cancelPending=null; } this.pending=null;
    clearInterval(this.ringInt); this.timerStop(); this.each(p=>p.classList.remove('is-pain'));
    const scene=SCENES.find(s=>s.id===id)||SCENES[0];
    if(this.list){ this.list.querySelectorAll('[data-scene-btn]').forEach(b=>{ const on=b.dataset.sceneBtn===id; b.setAttribute('aria-current', String(on)); const pr=b.querySelector('.c-prog'); pr.style.transition='none'; pr.style.transform='scaleX(0)'; if(on){ void pr.offsetWidth; pr.style.transition=`transform ${(DUR[id]||12000)/1000}s linear`; pr.style.transform='scaleX(1)'; } });
      const cur=this.list.querySelector('[aria-current="true"]'); if(cur && this.list.scrollWidth>this.list.clientWidth){ const li=cur.parentElement; this.list.scrollTo({left:li.offsetLeft-(this.list.clientWidth-li.offsetWidth)/2,behavior:RM.matches?'auto':'smooth'}); } }
    if(this.narr){ setT(this.narr.querySelector('h3'), scene.t); setT(this.narr.querySelector('p'), scene.d); }
    const chained = !!opts.chain && this.feed && this.feed.querySelector('.c-msg');
    if(opts.user && id==='stop'){ this.chip(scene.t); }
    else if(chained){ this.chip(scene.t); if(this.logEl) this.logEl.innerHTML=''; }
    else { this.resetSide(); (PRE[id]||[]).forEach(([k,kind])=>this.wa(WA[k],kind,false,{instant:true,time:k==='yday'||k==='setup'?'Yesterday':null})); if(PRE[id]&&PRE[id].length) this.chip(scene.t); }
    const w = ms => new Promise((res,rej)=>setTimeout(()=> token===this.token ? res() : rej(new Cancel()), ms));
    const ctx = {w, token, user:!!opts.user};
    try{
      await RUN[id].call(this, ctx);
      this.idleDone=true;
      if(this.loop){ await w(4200); this.play(this.loop); }
      else if(this.autoplay){ await w(2800); this.next(true); }
    }catch(e){ if(!(e instanceof Cancel)) console.error(e); }
  }
  next(chain){ const i=SCENES.findIndex(s=>s.id===this.current); this.play(SCENES[(i+1)%SCENES.length].id,{chain:!!chain}); }
  ringFor(ms){ this.state('ring'); this.icon('phone'); this.say(L.incoming,{quiet:true}); this.clearTalk(); Audio.ring(); clearInterval(this.ringInt); this.ringInt=setInterval(()=>Audio.ring(),2600); }
  clearTalk(){ this.each(p=>p.classList.remove('is-talking','is-elder-talking')); }
  answer(){ clearInterval(this.ringInt); this.state('live'); this.timer(0); this.log(LOG.answered,'ok'); }
  async reps(c, line, n=5, gap=1150){
    this.say(line); await c.w(1500);
    for(let i=1;i<=n;i++){ this.num(i); this.each(p=>p.classList.add('is-talking')); clearTimeout(this.talkT); this.talkT=setTimeout(()=>this.clearTalk(),650); await c.w(gap); }
  }

  /** Drive the stage UI from a v3 CallEvent (SSE or telephony). Owner hook: F bridge. */
  applyLiveEvent(evt){
    if(!evt || !evt.kind) return;
    const k = evt.kind, d = evt.data || {};
    const waBody = typeof d.body === 'string' ? {en: d.body, hi: d.body} : (d.text ? {en: String(d.text), hi: String(d.text)} : null);
    const sayText = d.text || d.prompt || d.line;
    if(k === 'call.ringing'){ this.state('ring'); this.ringFor(); this.log(LOG.dial); return; }
    if(k === 'call.answered'){ clearInterval(this.ringInt); this.answer(); this.log(LOG.answered,'ok'); return; }
    if(k === 'stop.keypad' || k === 'stop.voice'){
      this.timerStop(); this.state('stopped'); this.shake(); Audio.stop();
      this.icon('pause'); this.say(L.stopped); this.flash(FLASH.stop,'stop');
      this.log(LOG.dtmf9,'stop');
      if(waBody) this.wa(waBody,'warn'); else this.wa(WA.stop,'warn');
      return;
    }
    if(k === 'calm.started'){ this.log(LOG.timer30); this.state('check'); this.say(L.in30,{quiet:true}); return; }
    if(k === 'calm.result'){
      const fine = d.result === 'fine' || d.digit === '1';
      if(fine){ this.icon('check'); this.say(L.thanks); this.log(LOG.okKey,'ok'); this.wa(WA.calmOk,'ok'); }
      else { this.state('alert'); this.icon('phone'); this.say(L.callingSon); this.log(LOG.noKey,'stop'); this.wa(WA.calmNo,'stop',true); }
      return;
    }
    if(k === 'redflag.detected'){
      this.timerStop(); this.state('alert'); this.shake(); Audio.alert();
      this.icon('heart'); this.say(L.rf); this.flash(FLASH.rf,'stop'); this.wa(WA.rf,'stop',true);
      return;
    }
    if(k === 'whatsapp.sent' || k === 'whatsapp.queued'){
      const kind = d.kind === 'calm_ok' || (waBody && /fine|ठीक/i.test(waBody.en)) ? 'ok' : (d.kind === 'red_flag' || d.kind === 'calm_not_ok' ? 'stop' : 'warn');
      if(waBody) this.wa(waBody, kind, d.urgent === true);
      return;
    }
    if(k === 'pain.scored'){
      const n = +d.score;
      if(n >= 5){ this.say(L.pain5); this.wa(WA.physio5,'warn',true); }
      else if(n >= 4){ this.say(L.slow); this.log(LOG.pain4,'ai'); this.dots(['now','','skip']); }
      return;
    }
    if(k === 'plan.adjusted'){ this.chip(d.code === 'pain_slow' ? {en:'Plan slowed · step-ups skipped',hi:'प्लान धीमा · सीढ़ी छोड़ी'} : {en:'Plan adjusted',hi:'प्लान बदला'}); return; }
    if(sayText){ this.say({en: String(sayText), hi: String(sayText), pa: String(sayText)}); return; }
    if(d.phase) this.state(d.phase === 'in_session' ? 'live' : d.phase);
    this.chip({en: k, hi: k});
  }
}
const PRE = {ring:[['yday','ok']],active:[['yday','ok'],['answered','ok']],stop:[['answered','ok']],calm:[['answered','ok'],['stop','warn']],redflag:[['answered','ok']],rest:[['yday','ok']],partial:[['answered','ok']],missed:[['yday','ok']],physio:[['planset','ok']],done:[['setup','ok']]};
const DUR = {physio:30000,ring:9000,active:17000,stop:12000,calm:14000,redflag:14000,rest:12000,partial:19000,missed:14000,done:13000};

const RUN = {
  async physio(c){
    this.clock('7:30'); this.state('live'); this.timer(20); this.dots(['now','','']); this.log(LOG.answered,'ok'); this.log(LOG.plan,'ai');
    this.icon('heart'); this.say(L.plan); await c.w(3000);
    this.state('check'); this.each(p=>p.classList.add('is-pain'));
    this.mid(`<div class="c-pain" role="group" aria-label="Pain 1 to 5">${[1,2,3,4,5].map(n=>`<button type="button" data-key="${n}" class="c-pain__b" style="--i:${n}">${n}</button>`).join('')}</div>`);
    this.say(L.pain);
    const k = await this.waitKey(['1','2','3','4','5'], 4200, '4', c.token);
    this.each(p=>{ p.classList.remove('is-pain'); const b=p.querySelector(`.c-pain__b[data-key="${k}"]`); if(b) b.classList.add('is-on'); });
    await c.w(900); this.state('live');
    const n=+k;
    if(n>=5){ this.timerStop(); this.state('rest'); this.icon('heart'); this.say(L.pain5); this.log(LOG.pain5,'stop'); this.wa(WA.physio5,'warn',true); this.wa(WA.physioReport,'ok'); this.log(LOG.report); await c.w(4200); return; }
    const slow = n>=4, gap = slow?1600:1150;
    if(slow){ this.say(L.slow); this.log(LOG.pain4,'ai'); this.dots(['now','','skip']); } else { this.say(L.okpain); this.log(LOG.painLow,'ai'); }
    await c.w(3200);
    this.log(LOG.hold);
    for(let r=1;r<=3;r++){
      this.say(L.quad,{dur:1400}); this.count(5);
      for(let v=5; v>=0; v--){ this.countSet(v,5); await c.w(slow?560:450); }
      this.num(r); this.say(L.relax,{dur:700}); await c.w(gap*.7);
    }
    this.dots(['done','now',slow?'skip':'']);
    await this.reps(c, L.heel, 3, gap);
    this.dots(['done','done',slow?'skip':'done']);
    this.timerStop(); this.state('done'); this.icon('check'); this.say(L.physioDone); Audio.chime();
    this.wa(WA.physio,'warn'); this.log(LOG.waSent); await c.w(1200);
    this.wa(WA.physioReport,'ok'); this.log(LOG.report,'ok'); this.flash({en:'Report sent to physio',hi:'फ़िज़ियो को रिपोर्ट भेजी'},'call');
    await c.w(3600);
  },
  async ring(c){
    this.clock('7:30'); this.dots([]); this.ringFor(); this.log(LOG.dial);
    await this.waitKey(['1'], 3600, '1', c.token);
    this.answer(); this.icon('sun'); this.say(L.greet); this.log(LOG.stt,'ai'); this.wa(WA.answered,'ok'); this.log(LOG.waSent);
    await c.w(3400); this.say(L.sit); this.icon('pause'); await c.w(3200);
  },
  async active(c){
    this.clock('7:32'); this.state('live'); this.timer(118); this.dots(['done','now','']); this.log(LOG.answered,'ok'); this.log(LOG.pace,'ai');
    await this.reps(c, L.arms);
    this.say(L.good); await this.waitKey(['1','2'], 2600, '1', c.token);
    this.dots(['done','done','now']); this.log(LOG.reps,'ok'); this.wa(WA.active,'ok');
    this.icon('check'); await c.w(1600);
    await this.reps(c, L.shoulders, 3);
  },
  async stop(c){
    if(!c.user){
      this.clock('7:36'); this.state('live'); this.timer(241); this.dots(['done','now','']);
      this.say(L.arms); await c.w(1400);
      for(let i=1;i<=3;i++){ this.num(i); await c.w(1000); }
      this.press('9',{auto:true}); await c.w(120);
    }
    this.timerStop(); this.state('stopped'); this.shake(); Audio.stop();
    this.icon('pause'); this.say(L.stopped); this.flash(FLASH.stop,'stop');
    this.log(LOG.dtmf9,'stop'); this.wa(WA.stop,'warn'); this.log(LOG.waSent);
    await c.w(3000); this.say(L.in30); await c.w(3000);
    if(c.user) await RUN.calm.call(this, Object.assign({}, c, {cont:true}));
  },
  async calm(c){
    if(!c.cont){ this.clock('7:36'); this.state('stopped'); this.timer(252); this.icon('pause'); this.say(L.stopped); this.log(LOG.dtmf9,'stop'); await c.w(2200); }
    this.log(LOG.timer30); this.count(30); this.say(L.in30,{quiet:true}); this.clearTalk();
    for(let v=30; v>=0; v-=2){ this.countSet(v,30); await c.w(120); }
    this.state('check'); this.icon('heart'); this.say(L.check);
    const k = await this.waitKey(['1','2'], 4200, '1', c.token);
    if(k==='1'){ this.icon('check'); this.say(L.thanks); this.log(LOG.okKey,'ok'); this.wa(WA.calmOk,'ok'); this.flash(FLASH.ok,'call'); Audio.chime(); }
    else { this.state('alert'); this.icon('phone'); this.say(L.callingSon); this.log(LOG.noKey,'stop'); this.wa(WA.calmNo,'stop',true); Audio.alert(); }
    await c.w(3600);
  },
  async redflag(c){
    this.clock('7:41'); this.state('live'); this.timer(305); this.dots(['done','done','now']);
    this.say(L.ankles); await c.w(1500);
    this.num(1); await c.w(1000); this.num(2); await c.w(1100);
    this.say(L.chest,{elder:true,dur:2400}); this.log(LOG.stt,'ai'); await c.w(2200);
    this.log(LOG.heard,'ai'); this.timerStop(); this.state('alert'); this.shake(); Audio.alert();
    this.icon('heart', `<a class="c-big108" href="tel:108" onclick="event.preventDefault()">${IC.phone}<span>108</span></a>`);
    this.say(L.rf); this.flash(FLASH.rf,'stop'); this.log(LOG.lock,'stop'); this.wa(WA.rf,'stop',true); this.log(LOG.waSent);
    await c.w(3400); this.say(L.rf108); await c.w(3800);
  },
  async rest(c){
    this.clock('7:30'); this.dots([]); this.ringFor(); this.log(LOG.dial);
    await this.waitKey(['1'], 2600, '1', c.token); this.answer();
    this.icon('heart'); this.say(L.feel);
    const k = await this.waitKey(['1','2','3'], 4400, '2', c.token);
    if(k==='1'){ this.say(L.sit); this.icon('sun'); await c.w(2600); return RUN.active.call(this,c); }
    this.log(LOG.mood,'ai'); this.timerStop(); this.state('rest'); this.icon('sun'); this.say(L.rest); this.flash(FLASH.rest,'call');
    this.wa(k==='3'?{en:'Papa ji said he feels unwell (pressed 3). No exercise today. You may want to check on him.',hi:'पापा जी ने कहा तबियत ठीक नहीं (3 दबाया)। आज अभ्यास नहीं। एक बार हाल पूछ लें।'}:WA.rest, k==='3'?'warn':'ok', k==='3');
    await c.w(3000); this.say(L.tomorrow); await c.w(3000);
  },
  async partial(c){
    this.clock('7:33'); this.state('live'); this.timer(140); this.dots(['done','now','']); this.log(LOG.answered,'ok');
    this.say(L.shoulders); await c.w(1600); this.num(1); await c.w(1100);
    this.say({hi:'मुश्किल लगे तो 2 दबाइए',pa:'ਔਖਾ ਲੱਗੇ ਤਾਂ 2 ਦਬਾਓ',en:'Press 2 if it feels hard.'}); 
    await this.waitKey(['2'], 2600, '2', c.token);
    this.say(L.skip); this.dots(['done','skip','now']); this.log(LOG.skip,'ai'); this.icon('check'); await c.w(2600);
    await this.reps(c, L.ankles, 3);
    this.timerStop(); this.state('done'); this.icon('star'); this.say(L.partialEnd); this.dots(['done','skip','done']);
    this.wa(WA.partial,'warn'); this.log(LOG.waSent); await c.w(3400);
  },
  async missed(c){
    this.clock('7:30'); this.dots([]); this.ringFor(); this.log(LOG.dial);
    if(!c.user) await c.w(3800);
    clearInterval(this.ringInt); this.state('missed'); this.icon('missed'); this.say(L.noanswer,{quiet:true}); this.log(LOG.noans); this.wa(WA.missed1,'warn');
    await c.w(1600); this.say(L.retry,{quiet:true}); this.flash(FLASH.missed,'neel'); await c.w(2600);
    this.clock('7:45'); this.ringFor(); this.say(L.retry2,{quiet:true}); await c.w(3800);
    clearInterval(this.ringInt); this.state('missed'); this.icon('missed'); this.say(L.noanswer,{quiet:true}); this.log(LOG.noans2,'stop'); this.wa(WA.missed2,'warn',true); this.log(LOG.waSent);
    await c.w(3600);
  },
  async done(c){
    this.clock('7:37'); this.state('live'); this.timer(412); this.dots(['done','done','now']);
    this.say(L.first,{quiet:true}); this.num(5,true); await c.w(900);
    this.say(L.good); await this.waitKey(['1'], 2200, '1', c.token);
    this.timerStop(); this.state('done'); this.dots(['done','done','done']); this.icon('star'); this.say(L.done); this.confetti(); Audio.chime(); this.flash(FLASH.done,'call');
    this.log(LOG.summary,'ai'); this.wa(WA.done,'ok'); this.log(LOG.waSent);
    await c.w(3400); this.say(L.tomorrow); await c.w(3200);
  }
};

function init(){
  document.querySelectorAll('[data-sim]').forEach(r=>{
    if(!r._sim) r._sim = new Sim(r);
    if(typeof window.__saharaCallsEnhance === 'function') window.__saharaCallsEnhance(r._sim, r);
    if(r.dataset.liveStage === '1') window.__saharaSim = r._sim;
  });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
window.SaharaCalls = {SCENES, Sim};
})();
