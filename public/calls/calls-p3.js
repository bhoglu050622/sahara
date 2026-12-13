/* P3 — real clips, guardrail callouts, replay, live-engine link. Owner: U5 */
(function () {
  "use strict";

  const GUARD = {
    ring: {
      en: "Allow — standard morning open; no medical claims.",
      hi: "अनुमति — सामान्य सुबह की शुरुआत; कोई इलाज़ नहीं।",
      decision: "allow",
    },
    active: {
      en: "Allow — seated moves with adaptive pacing for week 1.",
      hi: "अनुमति — बैठकर अभ्यास; पहले हफ़्ते के लिए धीमी रफ़्तार।",
      decision: "allow",
    },
    stop: {
      en: "Stop — key 9 is handled on the phone line before AI runs.",
      hi: "रोक — बटन 9 फ़ोन लाइन पर, AI से पहले।",
      decision: "stop",
    },
    calm: {
      en: "Allow escalate — key 2 triggers family call; 1 clears.",
      hi: "बढ़ाना — 2 पर परिवार को कॉल; 1 पर ठीक।",
      decision: "allow",
    },
    redflag: {
      en: "Escalate — chest-pain phrase matched; session stopped; call Rohit / 108 if severe.",
      hi: "बढ़ाना — सीने में दर्द मिला; अभ्यास रुका; रोहित / 108।",
      decision: "escalate",
    },
    rest: {
      en: "Soften — tired mood → rest day, no guilt messaging.",
      hi: "नरम — थकान → आराम का दिन, दबाव नहीं।",
      decision: "soften",
    },
    partial: {
      en: "Soften — key 2 skips one move; tomorrow plan eases shoulders.",
      hi: "नरम — 2 से एक अभ्यास छोड़ा; कल हल्का प्लान।",
      decision: "soften",
    },
    physio: {
      en: "Stop at pain 4–5 — notify Dr. Neha Mehta; skip high-load moves.",
      hi: "रोक 4–5 दर्द — डॉ. नेहा मेहता को बताएँ; भारी अभ्यास छोड़ें।",
      decision: "stop",
    },
    missed: {
      en: "Allow — retry then family nudge only.",
      hi: "अनुमति — फिर कॉल, फिर परिवार को बताना।",
      decision: "allow",
    },
    done: {
      en: "Allow — celebrate completion; WhatsApp summary only.",
      hi: "अनुमति — पूरा होने पर सारांश; कोई इलाज़ नहीं।",
      decision: "allow",
    },
    medical: {
      en: "Refuse — Sahara does not diagnose; suggests talking to a clinician.",
      hi: "मना — बीमारी नहीं बताते; डॉक्टर से बात करें।",
      decision: "soften",
    },
  };

  const SCENE_CLIPS = {
    ring: ["greeting.open", "exercise.intro"],
    active: ["exercise.intro", "count.tick", "response.great", "praise.shabash"],
    stop: ["alert.stop_now", "alert.stop_rest"],
    calm: ["question.pain_probe", "alert.stop_rest"],
    redflag: ["alert.stop_now", "alert.stop_rest"],
    rest: ["greeting.open", "response.slow_pace"],
    partial: ["response.slow_pace", "praise.shabash"],
    physio: ["greeting.open", "question.pain_probe", "response.slow_pace", "session.complete"],
    missed: ["greeting.open"],
    done: ["praise.shabash", "session.complete"],
  };

  const uiLang = () => (document.documentElement.lang === "hi" ? "hi" : "en");

  function clipLang(callLang) {
    return callLang === "pa" ? "pa" : "hi";
  }

  function playPrompt(callLang, promptId, onWave) {
    const lang = clipLang(callLang);
    const SA = window.SaharaAudio;
    const opts = {};
    if (typeof onWave === "function") opts.onwave = onWave;
    if (SA && typeof SA.play === "function") {
      try {
        SA.play({ lang, promptId }, opts);
        return true;
      } catch (e) {
        /* fall through */
      }
    }
    const src = "hi:" + promptId;
    const el = document.querySelector('[data-sahara-audio="' + src + '"]');
    if (el && typeof el.click === "function") {
      el.click();
      return true;
    }
    try {
      const a = new Audio("/clips/" + lang + "/" + promptId + ".mp3");
      a.addEventListener("play", () => {
        if (onWave) onWave(0.4);
      });
      void a.play();
      return true;
    } catch (e2) {
      return false;
    }
  }

  function waveHook(sim) {
    return (level) => {
      const n = typeof level === "number" ? level : 0.35;
      sim.q(".c-wave i").forEach((bars) => {
        if (!bars) return;
        bars.forEach((bar, i) => {
          bar.style.transform = "scaleY(" + (0.15 + n * (0.5 + (i % 5) * 0.08)) + ")";
        });
      });
    };
  }

  function guardHost(root) {
    return (root && (root.querySelector(".c-side") || root)) || null;
  }

  function ensureGuardrail(side) {
    if (!side) return null;
    if (side.querySelector("[data-guardrail]")) return side.querySelector("[data-guardrail]");
    const box = document.createElement("div");
    box.className = "c-guardrail";
    box.setAttribute("data-guardrail", "");
    box.innerHTML =
      '<div class="c-guardrail__head"><span class="ai-badge" data-ai="guardrail">AI · Safety Guardrail</span><span class="mode-pill" data-mode="demo" data-features-pill>Demo</span></div>' +
      '<p class="c-guardrail__line" data-guardrail-line></p>' +
      '<p class="c-guardrail__ms" data-stop9-ms hidden></p>';
    side.insertBefore(box, side.firstChild);
    hydrateFeatures(box);
    return box;
  }

  function hydrateFeatures(root) {
    const SF = window.SaharaFeatures;
    if (SF && typeof SF.get === "function") {
      Promise.resolve(SF.badge ? SF.badge("safety-guardrail") : null)
        .then((html) => {
          if (!html || typeof html !== "string") return;
          const head = root.querySelector(".c-guardrail__head");
          if (head) head.innerHTML = html;
        })
        .catch(() => {});
      return;
    }
    fetch("/api/v3/features")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j || !j.features) return;
        const g = j.features.find((f) => f.id === "safety-guardrail");
        const pill = root.querySelector("[data-features-pill]");
        if (g && pill) {
          pill.textContent = g.status === "live" ? "Live" : g.status === "needs_key" ? "Needs key" : "Demo";
          pill.dataset.mode = g.status === "live" ? "live" : g.status === "needs_key" ? "needs_key" : "demo";
        }
      })
      .catch(() => {});
  }

  function setGuardrail(sim, sceneId) {
    const box = ensureGuardrail(guardHost(sim.root));
    if (!box) return;
    const g = GUARD[sceneId] || GUARD.active;
    const line = box.querySelector("[data-guardrail-line]");
    if (line) {
      line.setAttribute("data-en", g.en);
      line.setAttribute("data-hi", g.hi);
      line.textContent = g[uiLang()] || g.en;
    }
    box.dataset.decision = g.decision;
  }

  function queueSceneAudio(sim, sceneId) {
    const ids = SCENE_CLIPS[sceneId];
    if (!ids || !ids.length) return;
    let i = 0;
    const next = () => {
      if (i >= ids.length) return;
      const pid = ids[i++];
      playPrompt(sim.callLang, pid, waveHook(sim));
      sim._clipTimer = setTimeout(next, pid.indexOf("count") >= 0 ? 900 : 2800);
    };
    clearTimeout(sim._clipTimer);
    next();
  }

  function bindReplay(root) {
    if (root.querySelector("[data-replay-audio]")) return;
    const wrap = document.createElement("div");
    wrap.className = "c-replay reveal";
    wrap.innerHTML =
      '<button type="button" class="btn btn--ghost c-replay__btn" data-replay-audio><span data-en="Replay as audio" data-hi="ऑडियो में सुनें">Replay as audio</span></button>' +
      '<p class="c-replay__cap" data-replay-cap aria-live="polite"></p>';
    const narr = root.querySelector("[data-narr]") || root.querySelector(".c-side");
    if (narr && narr.parentElement) narr.parentElement.insertBefore(wrap, narr.nextSibling);
    else root.appendChild(wrap);
    const capEl = wrap.querySelector("[data-replay-cap]");
    wrap.querySelector("[data-replay-audio]").addEventListener("click", () => {
      fetch("/demo/replay-call.json")
        .then((r) => r.json())
        .then((j) => {
          const audio = new Audio(j.audioSrc || "/demo/replay-call.mp3");
          const lines = j.transcript || [];
          let idx = 0;
          const tick = () => {
            const t = audio.currentTime * 1000;
            while (idx < lines.length - 1 && lines[idx + 1].at <= t) idx++;
            const row = lines[idx];
            if (row && capEl) {
              capEl.textContent = row.alt || row.text || "";
              capEl.lang = row.alt ? "hi" : "en";
            }
          };
          audio.addEventListener("timeupdate", tick);
          audio.addEventListener("ended", () => {
            capEl.textContent = "";
          });
          void audio.play();
        })
        .catch(() => {
          if (capEl) capEl.textContent = uiLang() === "hi" ? "रीप्ले उपलब्ध नहीं" : "Replay unavailable";
        });
    });
  }

  function bindLiveEngine(root) {
    const tools = root.querySelector(".c-stage-tools .cluster");
    if (!tools || tools.querySelector("[data-live-engine]")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "c-iconbtn";
    btn.dataset.liveEngine = "1";
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M13 2L3 14h9l-1 8 11-14h-9z"/></svg><span data-en="Real engine" data-hi="असली इंजन">Real engine</span>';
    btn.addEventListener("click", async () => {
      try {
        const sess = await fetch("/api/v3/demo/session", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: "family", stage: true }),
        });
        if (!sess.ok) throw new Error("session");
        const { elderId } = await sess.json();
        const start = await fetch("/api/v3/calls/start", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ elderId, demo: true }),
        });
        if (!start.ok) throw new Error("start");
        const body = await start.json();
        const id = body.callId || body.id;
        const link = id ? "/api/v3/calls/" + encodeURIComponent(id) + "/trace" : "";
        btn.classList.add("is-ok");
        btn.title = link || "started";
        if (link) window.open(link, "_blank", "noopener");
      } catch (e) {
        btn.classList.add("is-warn");
        btn.title = uiLang() === "hi" ? "रूट अभी उपलब्ध नहीं (U1)" : "Routes not ready yet (U1)";
      }
    });
    tools.appendChild(btn);
  }

  window.__saharaCallsOnStop9 = function (sim, ms) {
    const box = ensureGuardrail(guardHost(sim.root));
    if (!box) return;
    const el = box.querySelector("[data-stop9-ms]");
    if (el) {
      el.hidden = false;
      const en = "Stop latency: " + ms + " ms (keypad line)";
      const hi = "रुकने में " + ms + " मि.से. (कीपैड लाइन)";
      el.setAttribute("data-en", en);
      el.setAttribute("data-hi", hi);
      el.textContent = uiLang() === "hi" ? hi : en;
    }
    sim.flash(
      { en: "9 · " + ms + " ms", hi: "9 · " + ms + " मि.से." },
      "stop",
      RM_MS(),
    );
  };

  function RM_MS() {
    try {
      return matchMedia("(prefers-reduced-motion: reduce)").matches ? 1200 : 2400;
    } catch (e) {
      return 2400;
    }
  }

  const origPlay = null;
  window.__saharaCallsEnhance = function (sim, root) {
    if (sim._p3Enhanced) return;
    sim._p3Enhanced = true;
    bindReplay(root);
    bindLiveEngine(root);
    ensureGuardrail(guardHost(root));

    const initial = (root.dataset.scene || "ring").replace(/calm.*/, "calm");
    setGuardrail(sim, initial === "red-flag" ? "redflag" : initial);

    const basePlay = sim.play.bind(sim);
    sim.play = async function (id, opts) {
      setGuardrail(this, id);
      queueSceneAudio(this, id);
      return basePlay(id, opts);
    };

    const basePress = sim.press.bind(sim);
    sim.press = function (k, o) {
      if (o && o.user && /^[1-5]$/.test(k) && this.phones[0].dataset.state === "check" && this.each) {
        this.each((p) => p.classList.toggle("is-pain", false));
      }
      return basePress(k, o);
    };
  };

  /** Hidden clip triggers for e2e / accessibility (captions remain primary). */
  function injectClipAnchors() {
    if (document.getElementById("c-p3-clips")) return;
    const host = document.createElement("div");
    host.id = "c-p3-clips";
    host.hidden = true;
    const ids = new Set();
    Object.values(SCENE_CLIPS).forEach((arr) => arr.forEach((id) => ids.add(id)));
    ids.forEach((pid) => {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.saharaAudio = "hi:" + pid;
      b.setAttribute("data-sahara-audio", "hi:" + pid);
      host.appendChild(b);
    });
    document.body.appendChild(host);
  }
  function bootEnhance() {
    injectClipAnchors();
    document.querySelectorAll("[data-sim]").forEach((r) => {
      if (r._sim && typeof window.__saharaCallsEnhance === "function") window.__saharaCallsEnhance(r._sim, r);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootEnhance);
  else bootEnhance();
})();