"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ShieldCheck } from "lucide-react";
import { WhatsAppBubble } from "@/components/whatsapp-bubble";
import type { WhatsAppMessage } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NOW = "2026-12-12T10:15:00.000Z";

function buildPreviewMessages(t: (key: import("@/lib/i18n").MessageKey) => string): WhatsAppMessage[] {
  return [
    {
      id: "demo-wa-1",
      elderId: "demo",
      sessionId: "demo-session",
      to: "+919999999999",
      toName: "Rohit",
      body: t("demo.waPreview.msg1"),
      kind: "summary",
      provider: "preview",
      status: "simulated",
      createdAt: NOW,
      direction: "outbound",
      deliveryStage: "read",
    },
    {
      id: "demo-wa-2",
      elderId: "demo",
      sessionId: "demo-session",
      to: "+919999999999",
      toName: "Rohit",
      body: t("demo.waPreview.msg2"),
      kind: "summary",
      provider: "preview",
      status: "simulated",
      createdAt: "2026-12-12T10:15:04.000Z",
      direction: "outbound",
      deliveryStage: "read",
    },
    {
      id: "demo-wa-3",
      elderId: "demo",
      sessionId: "demo-session",
      to: "+919999999999",
      toName: "Rohit",
      body: t("demo.waPreview.msg3"),
      kind: "summary",
      provider: "preview",
      status: "simulated",
      createdAt: "2026-12-12T10:15:09.000Z",
      direction: "outbound",
      deliveryStage: "read",
    },
  ];
}

export function DemoWhatsAppStage() {
  const { t } = useI18n();
  const messages = useMemo(() => buildPreviewMessages(t), [t]);
  const [visibleCount, setVisibleCount] = useState(0);

  const replay = useCallback(() => {
    setVisibleCount(0);
    window.setTimeout(() => {
      let i = 0;
      const tick = () => {
        i += 1;
        setVisibleCount(i);
        if (i < messages.length) window.setTimeout(tick, 700);
      };
      tick();
    }, 120);
  }, [messages.length]);

  useEffect(() => {
    let cancelled = false;
    let i = 0;
    const tick = () => {
      if (cancelled) return;
      i += 1;
      setVisibleCount(i);
      if (i < messages.length) window.setTimeout(tick, 700);
    };
    const start = window.setTimeout(tick, 250);
    return () => {
      cancelled = true;
      clearTimeout(start);
    };
  }, [messages.length]);

  const visible = messages.slice(0, visibleCount);

  return (
    <div className="space-y-4" data-testid="demo-whatsapp-stage">
      <div className="mx-auto max-w-md overflow-hidden rounded-[1.75rem] border-[8px] border-stone-900 shadow-xl">
        <header className="bg-whatsapp-dark px-3 py-3 text-white">
          <p className="font-semibold">Sahara · Papa ji</p>
          <p className="text-xs text-white/75">{t("demo.cast.roleSon")}</p>
        </header>
        <div className="min-h-[320px] bg-whatsapp-bg px-3 py-3">
          <p className="mb-3 flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <ShieldCheck className="size-4 shrink-0" aria-hidden />
            {t("demo.stage4.subtitle")}
          </p>
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {visible.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 340, damping: 24 }}
                >
                  <WhatsAppBubble message={m} compact motionEnter />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={cn(buttonVariants({ variant: "secondary" }))}
          onClick={replay}
          data-testid="demo-wa-replay"
        >
          {t("demo.stage4.replay")}
        </button>
      </div>
    </div>
  );
}