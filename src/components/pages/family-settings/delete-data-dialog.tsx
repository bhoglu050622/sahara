"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { PressSpring } from "@/components/ui/motion-primitives";

const btnFocus = "rounded-btn focus-visible:outline-none focus-visible:shadow-focus";

export function DeleteDataDialog({
  open,
  elderLabel,
  onClose,
}: {
  open: boolean;
  elderLabel: string;
  onClose: () => void;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"idle" | "busy" | "done" | "error">("idle");

  useEffect(() => {
    if (!open) {
      setConfirm("");
      setStatus("idle");
      return;
    }
    const prev = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const focusables = panel.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => document.removeEventListener("keydown", trap);
  }, [open]);

  if (!open) return null;

  const phrase = "DELETE";
  const canSubmit = confirm.trim().toUpperCase() === phrase;

  const submit = async () => {
    if (!canSubmit) return;
    setStatus("busy");
    await new Promise((r) => setTimeout(r, 600));
    setStatus("error");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" role="presentation">
      <button
        type="button"
        className="absolute inset-0 bg-ink/40"
        aria-label="Close dialog"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full min-w-0 max-w-lg rounded-card border border-rule bg-sheet p-6 shadow-warm"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-display text-title font-semibold text-ink">
            Delete {elderLabel}&apos;s exercise data?
          </h2>
          <button
            ref={closeRef}
            type="button"
            className={`flex size-11 shrink-0 items-center justify-center rounded-tile text-ink-2 hover:bg-paper-2 ${btnFocus}`}
            onClick={onClose}
          >
            <X className="size-5" aria-hidden />
            <span className="sr-only">Close</span>
          </button>
        </div>
        <p className="mt-3 text-body text-ink-2">
          This removes call summaries, pain notes, and WhatsApp history from your family view. Morning calls stop only
          after Sahara confirms with Papa ji on the phone.
        </p>
        <p className="mt-2 font-[family-name:var(--font-mukta)] text-caption text-ink-3">
          कॉल सारांश और दर्द नोट हटेंगे — रोज़ की कॉल तब तक चलेगी जब तक पापा जी फ़ोन पर सहमति न दें।
        </p>
        {status === "error" ? (
          <p className="mt-4 rounded-tile border border-laal/20 bg-laal-50 px-4 py-3 text-body text-laal" role="alert">
            We could not start deletion from this device. Email Rohit&apos;s care team from the signed-in account, or
            try again on Wi‑Fi.
          </p>
        ) : null}
        <label className="mt-5 block text-caption font-bold text-ink-2" htmlFor="delete-confirm">
          Type {phrase} to continue
        </label>
        <input
          id="delete-confirm"
          type="text"
          autoComplete="off"
          value={confirm}
          disabled={status === "busy"}
          onChange={(e) => setConfirm(e.target.value)}
          className="mt-2 min-h-12 w-full min-w-0 rounded-btn border border-rule bg-paper px-4 text-body text-ink focus-visible:outline-none focus-visible:shadow-focus"
        />
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <PressSpring
            type="button"
            disabled={!canSubmit || status === "busy"}
            onClick={() => void submit()}
            className={`min-h-12 flex-1 bg-laal px-6 text-body font-bold text-sheet disabled:opacity-50 ${btnFocus}`}
          >
            {status === "busy" ? "Requesting…" : "Delete data"}
          </PressSpring>
          <PressSpring
            type="button"
            onClick={onClose}
            className={`min-h-12 flex-1 border border-rule bg-sheet px-6 text-body font-bold text-ink ${btnFocus}`}
          >
            Keep data
          </PressSpring>
        </div>
      </div>
    </div>
  );
}