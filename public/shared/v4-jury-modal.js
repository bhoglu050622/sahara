/**
 * Round 2 jury Q&A modal — include once per static page:
 *   <link rel="stylesheet" href="/shared/v4-jury-modal.css">
 *   <script type="module" src="/shared/v4-jury-modal.js"></script>
 */
import { JURY_PILLARS, UNIT_ECONOMICS } from "./v4-jury-content.mjs";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])';

function isTypingTarget(el) {
  if (!el || el === document.body) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(el.isContentEditable);
}

function mountTrigger() {
  if (document.querySelector('[data-testid="jury-qa-trigger"]')) return;

  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "jury-qa-trigger";
  trigger.dataset.testid = "jury-qa-trigger";
  trigger.textContent = "Jury Q&A";
  trigger.setAttribute("aria-haspopup", "dialog");

  const footNote = document.querySelector(".site-footer .foot-note");
  if (footNote) {
    const wrap = document.createElement("span");
    wrap.style.marginLeft = "12px";
    wrap.appendChild(trigger);
    footNote.appendChild(wrap);
  } else {
    trigger.style.position = "fixed";
    trigger.style.bottom = "12px";
    trigger.style.right = "12px";
    trigger.style.zIndex = "100";
    document.body.appendChild(trigger);
  }
  return trigger;
}

function renderEconomicsTable() {
  const head = `<thead><tr><th scope="col">Line item</th><th scope="col">Range (INR)</th><th scope="col">Assumption</th></tr></thead>`;
  const body = UNIT_ECONOMICS.rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.line)}</td><td>${escapeHtml(r.range)}</td><td>${escapeHtml(r.assumption)}</td></tr>`,
    )
    .join("");
  const foot = `<tfoot><tr><td colspan="2">${escapeHtml(UNIT_ECONOMICS.totalLabel)}</td><td>${escapeHtml(UNIT_ECONOMICS.totalRange)}</td></tr></tfoot>`;
  return `<div class="jury-econ"><h4>${escapeHtml(UNIT_ECONOMICS.caption)}</h4><table>${head}<tbody>${body}</tbody>${foot}</table><p class="note">${escapeHtml(UNIT_ECONOMICS.note)}</p></div>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildModal() {
  const backdrop = document.createElement("div");
  backdrop.className = "jury-modal-backdrop";
  backdrop.hidden = true;
  backdrop.dataset.testid = "jury-qa-modal";
  backdrop.setAttribute("aria-hidden", "true");

  const dialog = document.createElement("div");
  dialog.className = "jury-modal";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "jury-modal-title");

  const tabs = JURY_PILLARS.map((p, i) => {
    const label = escapeHtml(p.title);
    const w = escapeHtml(p.weight);
    return `<button type="button" class="jury-modal__tab" role="tab" id="jury-tab-${p.id}" aria-controls="jury-panel-${p.id}" aria-selected="${i === 0 ? "true" : "false"}" tabindex="${i === 0 ? "0" : "-1"}">${label}<small>${w}</small></button>`;
  }).join("");

  const panels = JURY_PILLARS.map((p, i) => {
    const items = p.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("");
    const econ = i === JURY_PILLARS.length - 1 ? renderEconomicsTable() : "";
    return `<p class="jury-modal__panel" role="tabpanel" id="jury-panel-${p.id}" aria-labelledby="jury-tab-${p.id}" ${i === 0 ? "" : 'hidden'}><h3>${escapeHtml(p.title)}</h3><ul>${items}</ul>${econ}</p>`;
  }).join("");

  dialog.innerHTML =
    `<div class="jury-modal__head"><div><h2 id="jury-modal-title">Round 2 — Jury Q&amp;A</h2><p>Four pillars · honest stack · Papa ji demo cast</p></div>` +
    `<button type="button" class="jury-modal__close" aria-label="Close jury Q&amp;A">×</button></div>` +
    `<div class="jury-modal__tabs" role="tablist" aria-label="Jury pillars">${tabs}</div>` +
    `<div class="jury-modal__body">${panels}</div>`;

  backdrop.appendChild(dialog);
  document.body.appendChild(backdrop);
  return backdrop;
}

function trapFocus(backdrop, dialog, closeBtn) {
  function onKey(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== "Tab") return;
    const nodes = [...dialog.querySelectorAll(FOCUSABLE)].filter(
      (n) => !n.closest("[hidden]") && n.offsetParent !== null,
    );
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
  }
  backdrop.addEventListener("keydown", onKey);
  return onKey;
}

function wireTabs(dialog) {
  const tablist = dialog.querySelector(".jury-modal__tabs");
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = [...dialog.querySelectorAll('[role="tabpanel"]')];

  function activate(id) {
    tabs.forEach((t) => {
      const on = t.id === `jury-tab-${id}`;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p) => {
      p.hidden = !p.id.endsWith(id);
    });
  }

  tablist.addEventListener("click", (e) => {
    const btn = e.target.closest('[role="tab"]');
    if (!btn) return;
    const id = btn.id.replace("jury-tab-", "");
    activate(id);
    btn.focus();
  });

  tablist.addEventListener("keydown", (e) => {
    const idx = tabs.indexOf(document.activeElement);
    if (idx < 0) return;
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    const id = tabs[next].id.replace("jury-tab-", "");
    activate(id);
    tabs[next].focus();
  });
}

function init() {
  const trigger = mountTrigger();
  const backdrop = buildModal();
  const dialog = backdrop.querySelector(".jury-modal");
  const closeBtn = dialog.querySelector(".jury-modal__close");
  let lastFocus = null;

  wireTabs(dialog);
  trapFocus(backdrop, dialog, closeBtn);

  function open() {
    lastFocus = document.activeElement;
    backdrop.hidden = false;
    backdrop.setAttribute("aria-hidden", "false");
    closeBtn.focus();
  }

  function close() {
    backdrop.hidden = true;
    backdrop.setAttribute("aria-hidden", "true");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  trigger?.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !backdrop.hidden) {
      e.preventDefault();
      close();
      return;
    }
    if (e.shiftKey && (e.key === "J" || e.key === "j")) {
      if (isTypingTarget(document.activeElement)) return;
      e.preventDefault();
      if (backdrop.hidden) open();
      else close();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}