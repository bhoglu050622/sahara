"use client";

import { useEffect, useId, useRef } from "react";
import { Phone } from "lucide-react";
import { PressSpring } from "@/components/ui/motion-primitives";

const btn = "rounded-btn focus-visible:outline-none focus-visible:shadow-focus";

type Props = {
  open: boolean;
  maskedPhone: string;
  pending: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void;
};

export function CallConfirmDialog({ open, maskedPhone, pending, error, onClose, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (open) {
      lastFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!node.open) node.showModal();
    } else if (node.open) {
      node.close();
    }
  }, [open]);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const onCloseEv = () => {
      onClose();
      lastFocus.current?.focus();
    };
    node.addEventListener("close", onCloseEv);
    return () => node.removeEventListener("close", onCloseEv);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className="m-auto w-[min(100%,24rem)] max-w-[calc(100vw-2rem)] rounded-card border border-rule bg-sheet p-0 shadow-warm backdrop:bg-ink/40"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="p-6">
        <h2 id={titleId} className="font-display text-title font-semibold tracking-tight text-ink">
          Call Papa ji now?
        </h2>
        <p className="mt-2 text-body text-ink-2">
          Sahara will place a gentle check-in to Papa ji&apos;s phone ({maskedPhone}). He can answer on his keypad
          phone like any morning call.
        </p>
        {error ? (
          <p className="mt-3 text-body text-laal" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex min-w-0 flex-col gap-3 sm:flex-row">
          <PressSpring
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className={`${btn} inline-flex min-h-12 flex-1 items-center justify-center gap-2 bg-terracotta px-4 text-body font-bold text-sheet disabled:opacity-60`}
          >
            <Phone className="size-5" aria-hidden />
            {pending ? "Placing call…" : "Yes, call now"}
          </PressSpring>
          <PressSpring
            type="button"
            disabled={pending}
            onClick={onClose}
            className={`${btn} inline-flex min-h-12 flex-1 items-center justify-center border border-rule bg-paper px-4 text-body font-bold text-ink`}
          >
            Not now
          </PressSpring>
        </div>
      </div>
    </dialog>
  );
}