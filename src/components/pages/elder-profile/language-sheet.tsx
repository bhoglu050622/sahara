"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { GREETINGS } from "@/components/hydrogen/greetings";
import { PressSpring } from "@/components/ui/motion-primitives";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
const btn =
  "rounded-btn focus-visible:outline-none focus-visible:shadow-focus min-h-14 min-w-14";

type Props = {
  open: boolean;
  selectedId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  pick: (en: string, hi: string) => string;
};

export function LanguageSheet({ open, selectedId, onClose, onSelect, pick }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const lastFocus = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();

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
    const restore = () => {
      onClose();
      requestAnimationFrame(() => lastFocus.current?.focus());
    };
    node.addEventListener("close", restore);
    return () => node.removeEventListener("close", restore);
  }, [onClose]);

  return (
    <dialog
      ref={ref}
      className={cn(
        "m-0 max-h-none w-full max-w-none border-0 bg-transparent p-0",
        "fixed inset-x-0 bottom-0 top-auto items-end justify-center",
        "[&:not([open])]:hidden",
      )}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <button
        type="button"
        className="fixed inset-0 bg-ink/35"
        aria-label={pick("Close language choices", "भाषा की सूची बंद करें")}
        onClick={onClose}
      />
      <motion.div
        role="document"
        initial={reduced ? false : { y: "100%" }}
        animate={{ y: 0 }}
        transition={reduced ? { duration: 0 } : { duration: 0.32, ease }}
        className="relative z-10 mx-auto w-full max-w-[560px] rounded-t-card border border-rule border-b-0 bg-sheet px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-warm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="font-display text-title font-semibold text-ink">
              {pick("Morning language", "सुबह की भाषा")}
            </h2>
            <p className="mt-1 text-elder text-ink-2">
              {pick("Sahara will greet you in the language you choose.", "जो भाषा चुनेंगे, सहारा उसी में बात करेगी।")}
            </p>
          </div>
          <PressSpring
            type="button"
            onClick={onClose}
            className={`${btn} grid place-items-center border border-rule bg-paper text-ink`}
            aria-label={pick("Close", "बंद करें")}
          >
            <X className="size-6" aria-hidden />
          </PressSpring>
        </div>
        <motion.div
          role="radiogroup"
          aria-label={pick("Choose call language", "कॉल की भाषा चुनें")}
          className="mt-4 grid max-h-[min(52vh,420px)] grid-cols-2 gap-2 overflow-y-auto overscroll-contain sm:grid-cols-3"
        >
          {GREETINGS.map((g) => {
            const selected = g.id === selectedId;
            return (
              <PressSpring
                key={g.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  onSelect(g.id);
                  onClose();
                }}
                className={cn(
                  "flex min-h-16 flex-col items-start justify-center rounded-tile px-3 py-2 text-left ring-1 transition-colors",
                  selected ? "bg-terracotta-50 ring-terracotta text-ink" : "bg-paper ring-rule text-ink hover:bg-paper-2",
                )}
              >
                <span className="text-elder font-semibold leading-tight" style={{ fontFamily: g.font }}>
                  {g.script}
                </span>
                <span className="mt-0.5 line-clamp-2 text-caption text-ink-2">{g.roman}</span>
              </PressSpring>
            );
          })}
        </motion.div>
      </motion.div>
    </dialog>
  );
}