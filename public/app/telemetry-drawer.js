import {
  createTelemetryStore,
  POSE_FPS_STORAGE_KEY,
  TELEMETRY_CHANNEL,
} from "./telemetry-store.mjs";

const toggle = document.querySelector('[data-testid="telemetry-toggle"]');
const drawer = document.querySelector('[data-testid="telemetry-drawer"]');
if (toggle && drawer) {
  const store = createTelemetryStore();
  const focusable =
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
  let lastFocus = null;

  const readPoseFps = () => {
    try {
      const raw = localStorage.getItem(POSE_FPS_STORAGE_KEY);
      if (raw != null && raw !== "") {
        const n = Number(raw);
        if (Number.isFinite(n)) return n;
      }
    } catch {
      /* ignore */
    }
    return null;
  };

  const fmtBytes = (n) => {
    if (!n) return "0 B";
    if (n < 1024) return `${n} B`;
    return `${(n / 1024).toFixed(1)} KB`;
  };

  const setText = (sel, val) => {
    const el = drawer.querySelector(sel);
    if (el) el.textContent = val;
  };

  const render = () => {
    const pose = readPoseFps();
    const snap = store.snapshot(pose);
    setText("[data-tel-stop9]", snap.stop9Ms != null ? String(snap.stop9Ms) : "—");
    setText("[data-tel-barge]", snap.bargeInMs != null ? String(snap.bargeInMs) : "—");
    setText("[data-tel-voice]", snap.voiceTurnMs != null ? String(snap.voiceTurnMs) : "—");
    setText("[data-tel-pose]", pose != null ? String(pose) : "—");
    const cloud = drawer.querySelector("[data-tel-cloud]");
    if (cloud) cloud.textContent = fmtBytes(snap.cloudVideoBytes);
    setText("[data-tel-stack]", snap.stackMode);
    const poseNote = drawer.querySelector("[data-tel-pose-note]");
    if (poseNote) poseNote.hidden = pose != null;
    const list = drawer.querySelector('[data-testid="telemetry-events"]');
    if (list) {
      list.innerHTML = "";
      snap.sseEvents.forEach((row) => {
        const li = document.createElement("li");
        li.textContent = `${row.ts.slice(11, 19)} · ${row.type} · ${row.summary}`;
        list.append(li);
      });
      if (!snap.sseEvents.length) {
        const li = document.createElement("li");
        li.textContent = "Waiting for events…";
        list.append(li);
      }
    }
  };

  const openDrawer = () => {
    lastFocus = document.activeElement;
    drawer.hidden = false;
    toggle.setAttribute("aria-expanded", "true");
    render();
    drawer.querySelector(focusable)?.focus();
  };

  const closeDrawer = () => {
    drawer.hidden = true;
    toggle.setAttribute("aria-expanded", "false");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  };

  toggle.addEventListener("click", () => {
    if (drawer.hidden) openDrawer();
    else closeDrawer();
  });

  drawer.querySelector("[data-tel-close]")?.addEventListener("click", closeDrawer);

  drawer.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDrawer();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = [...drawer.querySelectorAll(focusable)].filter((n) => !n.disabled);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "T" || !e.shiftKey || e.altKey || e.metaKey || e.ctrlKey) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    e.preventDefault();
    if (drawer.hidden) openDrawer();
    else closeDrawer();
  });

  window.addEventListener("sahara:telemetry", (e) => {
    const d = e.detail || {};
    if (d.kind === "bargeIn") store.recordBargeIn(d.ms);
    if (d.kind === "voiceTurn") store.recordVoiceTurn(d.ms);
    if (d.kind === "stop9") store.recordStop9(d.ms);
    if (d.kind === "stackMode") store.setStackMode(d.label);
    if (!drawer.hidden) render();
  });

  try {
    const bc = new BroadcastChannel(TELEMETRY_CHANNEL);
    bc.onmessage = (ev) => {
      const data = ev.data || {};
      if (data.poseFps != null) {
        try {
          localStorage.setItem(POSE_FPS_STORAGE_KEY, String(data.poseFps));
        } catch {
          /* ignore */
        }
        if (!drawer.hidden) render();
      }
      if (data.cloudVideoBytes != null) store.setCloudVideoBytes(data.cloudVideoBytes);
    };
  } catch {
    /* BroadcastChannel unavailable */
  }

  const pushSse = (data) => {
    const payload = data.payload || {};
    const summary =
      payload.text || payload.note || payload.detail || data.type || "event";
    store.pushSseEvent({
      type: data.type || "event",
      ts: data.ts || new Date().toISOString(),
      id: data.id,
      summary: String(summary).slice(0, 120),
    });
    if (data.type === "call.stop9" || data.type === "video.stop9") {
      const ms = Number(payload.latencyMs ?? payload.ms);
      if (Number.isFinite(ms)) store.recordStop9(ms);
    }
    if (!drawer.hidden) render();
  };

  try {
    const es = new EventSource("/api/v4/stream");
    es.addEventListener("v4", (ev) => {
      try {
        pushSse(JSON.parse(ev.data));
      } catch {
        /* ignore */
      }
    });
  } catch {
    /* EventSource unavailable */
  }

  fetch("/api/v4/mode", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => {
      if (!m) return;
      store.setStackMode(m.mode === "live" ? "Live" : "Offline Fallback");
    })
    .catch(() => {});
}