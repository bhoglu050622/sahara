import {
  classifyUtterance,
  reduceSandboxState,
  pickFallbackReply,
  initialSandboxState,
} from "./v4-safety-machine.mjs";

const root = document.getElementById("judge-sandbox");
if (!root) {
  /* other app pages omit the sandbox */
} else {
  const $ = (s, r = root) => r.querySelector(s);
  const langSel = $("#sandbox-lang");
  const phraseInput = $("[data-sandbox-text]");
  const micBtn = $("[data-sandbox-mic]");
  const micNote = $("[data-sandbox-speech-hint]");
  const startBtn = $("[data-sandbox-start]");
  const sendBtn = $("[data-sandbox-send]");
  const bargeEl = $('[data-testid="sandbox-bargein-ms"]');
  const calmEl = $('[data-testid="sandbox-calm-check"]');
  const replyEl = $("[data-sandbox-reply]");
  const waFeed = $('[data-testid="sandbox-whatsapp-card"]');
  const physioLog = $('[data-testid="sandbox-physio-log"]');

  let machineState = initialSandboxState();
  let calmTimer = null;
  let calmLeft = 0;
  let bargeT0 = 0;
  let recognition = null;
  let listening = false;

  const langKey = () => {
    const v = langSel?.value || "hi-IN";
    if (v === "pa-IN") return "pa";
    if (v === "en-IN") return "en";
    return "hi";
  };

  const apiLang = () => langSel?.value || "hi-IN";

  const istTime = () =>
    new Date().toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

  const telemetry = (detail) => {
    window.dispatchEvent(new CustomEvent("sahara:telemetry", { detail }));
  };

  const showBargeIn = (ms) => {
    if (bargeEl) bargeEl.textContent = String(Math.round(ms));
    telemetry({ kind: "bargeIn", ms: Math.round(ms) });
  };

  const stopGuideAudio = () => {
    try {
      speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  };

  const startGuideAudio = () => {
    stopGuideAudio();
    const text = pickFallbackReply("exercising", langKey());
    const u = new SpeechSynthesisUtterance(text);
    const lk = langKey();
    const want = lk === "pa" ? "pa" : lk === "hi" ? "hi" : "en";
    const voices = speechSynthesis.getVoices();
    const v =
      voices.find((x) => x.lang.toLowerCase().startsWith(want)) ||
      voices.find((x) => x.lang.startsWith("hi"));
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.rate = 0.92;
    speechSynthesis.speak(u);
  };

  const clearCalmTimer = () => {
    if (calmTimer) clearInterval(calmTimer);
    calmTimer = null;
    calmLeft = 0;
    if (calmEl) calmEl.hidden = true;
  };

  const runCalmCountdown = (seconds) => {
    clearCalmTimer();
    calmLeft = seconds;
    if (!calmEl) return;
    calmEl.hidden = false;
    const tick = () => {
      calmEl.textContent = String(calmLeft);
      if (calmLeft <= 0) {
        clearCalmTimer();
        machineState = "idle";
      }
      calmLeft -= 1;
    };
    tick();
    calmTimer = setInterval(tick, 1000);
  };

  const appendWa = (text, urgent) => {
    if (!waFeed) return;
    const bubble = document.createElement("div");
    bubble.className = "js-wa-bubble";
    if (urgent) bubble.style.background = "#FFF3E0";
    const time = document.createElement("span");
    time.className = "js-wa-time";
    time.textContent = istTime();
    bubble.append(time, document.createTextNode(text));
    waFeed.prepend(bubble);
  };

  const appendPhysio = (line) => {
    if (!physioLog) return;
    const li = document.createElement("li");
    li.textContent = `${istTime()} · ${line}`;
    physioLog.prepend(li);
  };

  const offlineSideEffects = (intent, utterance) => {
    if (intent === "halt_safety") {
      appendWa(
        "Papa ji stopped exercise — pain or dizziness on the call (demo). Please check on him.",
        true,
      );
      appendPhysio(`Voice halt: “${utterance.slice(0, 80)}” · calm check · flagged for Dr. Neha Mehta`);
    } else if (intent === "reschedule") {
      appendWa("Papa ji asked to try again tomorrow. Rest day logged (demo).", false);
      appendPhysio("Reschedule requested — gentle rest today");
    } else if (intent === "language_punjabi") {
      appendPhysio("Language switch: Punjabi replies from here");
    }
  };

  const applyInterrupt = async (utterance, channel) => {
    const text = utterance.trim();
    if (!text) return;

    if (machineState === "idle" && text !== "__start_exercise__") {
      machineState = "exercising";
    }

    const { intent } = classifyUtterance(text);
    const reduced = reduceSandboxState(machineState, { intent, utterance: text });
    machineState = reduced.state;

    const localReply = pickFallbackReply(reduced.replyKey, langKey());
    if (replyEl) replyEl.textContent = localReply;

    if (text !== "__start_exercise__") offlineSideEffects(intent, text);

    if (reduced.calmSecondsLeft) runCalmCountdown(reduced.calmSecondsLeft);
    else if (intent !== "halt_safety") clearCalmTimer();

    const t0 = performance.now();
    try {
      const res = await fetch("/api/v4/sandbox/interrupt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          utterance: text,
          lang: apiLang(),
          state: machineState,
          channel,
          bargeInMs: bargeT0 ? Math.max(0, performance.now() - bargeT0) : undefined,
        }),
      });
      telemetry({ kind: "voiceTurn", ms: Math.round(performance.now() - t0) });
      if (res.ok) {
        const data = await res.json();
        if (data.reply && replyEl) replyEl.textContent = data.reply;
        machineState = data.nextState || machineState;
        if (data.calmSeconds) runCalmCountdown(data.calmSeconds);
        telemetry({
          kind: "stackMode",
          label: data.mode === "live" ? "Live" : "Offline Fallback",
        });
        return;
      }
    } catch {
      /* local fallback already shown */
    }
    telemetry({ kind: "stackMode", label: "Offline Fallback" });
  };

  const interruptFromUser = (text, channel) => {
    if (text !== "__start_exercise__") {
      bargeT0 = performance.now();
      stopGuideAudio();
      showBargeIn(performance.now() - bargeT0);
    }
    void applyInterrupt(text, channel);
  };

  const setupMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (micNote) {
        micNote.textContent =
          micNote.dataset.en ||
          "Live mic is not available in this browser. Type your phrase below.";
      }
      if (micBtn) micBtn.disabled = true;
      return;
    }
    recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (ev) => {
      const said = ev.results?.[0]?.[0]?.transcript ?? "";
      if (phraseInput) phraseInput.value = said;
      interruptFromUser(said, "voice");
      listening = false;
      micBtn?.setAttribute("aria-pressed", "false");
    };
    recognition.onerror = () => {
      listening = false;
      micBtn?.setAttribute("aria-pressed", "false");
    };
    recognition.onend = () => {
      listening = false;
      micBtn?.setAttribute("aria-pressed", "false");
    };
    micBtn?.addEventListener("click", () => {
      if (listening) {
        recognition.stop();
        return;
      }
      recognition.lang = apiLang();
      listening = true;
      micBtn.setAttribute("aria-pressed", "true");
      try {
        recognition.start();
      } catch {
        listening = false;
        micBtn.setAttribute("aria-pressed", "false");
      }
    });
  };

  startBtn?.addEventListener("click", () => {
    machineState = "exercising";
    if (bargeEl) bargeEl.textContent = "—";
    clearCalmTimer();
    startGuideAudio();
    if (replyEl) replyEl.textContent = pickFallbackReply("exercising", langKey());
    void applyInterrupt("__start_exercise__", "text");
  });

  sendBtn?.addEventListener("click", () => {
    if (!phraseInput?.value.trim()) return;
    interruptFromUser(phraseInput.value, "text");
    phraseInput.value = "";
  });

  phraseInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendBtn?.click();
    }
  });

  root.querySelectorAll("[data-sandbox-quick]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const phrase = btn.getAttribute("data-phrase") || "";
      if (phraseInput) phraseInput.value = phrase;
      interruptFromUser(phrase, "quick_button");
    });
  });

  if (location.hash === "#judge-sandbox") {
    requestAnimationFrame(() => root.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  setupMic();
}