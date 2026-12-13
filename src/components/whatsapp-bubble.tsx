"use client";

import { useEffect, useState } from "react";
import { Check, CheckCheck, TriangleAlert } from "lucide-react";
import { formatDateTimeIST } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { WhatsAppDeliveryStage, WhatsAppMessage } from "@/lib/types";
import { useI18n } from "@/components/i18n-provider";

function DeliveryTicks({ stage }: { stage: WhatsAppDeliveryStage }) {
  if (stage === "sending") return <Check className="size-3.5 text-stone-400" aria-label="sending" />;
  if (stage === "sent") return <Check className="size-3.5 text-stone-500" aria-label="sent" />;
  if (stage === "delivered") return <CheckCheck className="size-4 text-stone-500" aria-label="delivered" />;
  return <CheckCheck className="size-4 text-sky-500" aria-label="read" />;
}

export function WhatsAppBubble({
  message,
  compact = false,
  onQuickReply,
  replying = false,
  motionEnter = false,
}: {
  message: WhatsAppMessage;
  compact?: boolean;
  onQuickReply?: () => void;
  replying?: boolean;
  /** When true, skip CSS fade-in (parent handles motion). */
  motionEnter?: boolean;
}) {
  const { pick, locale } = useI18n();
  const inbound = message.direction === "inbound";
  const urgent = message.kind === "alert" && !inbound;
  const [simStage, setSimStage] = useState<WhatsAppDeliveryStage>(inbound ? "read" : "sending");
  const stage = message.deliveryStage ?? simStage;

  useEffect(() => {
    if (message.deliveryStage || inbound || message.status === "failed") return;
    const stages: WhatsAppDeliveryStage[] = ["sending", "sent", "delivered", "read"];
    const timers = stages.map((s, i) => setTimeout(() => setSimStage(s), i * 500));
    return () => timers.forEach(clearTimeout);
  }, [message.id, message.deliveryStage, inbound, message.status]);

  return (
    <div
      className={cn(
        "flex",
        !motionEnter && "animate-in fade-in duration-300",
        inbound ? "justify-start" : "justify-end",
      )}
    >
      <div
        className={cn(
          "relative max-w-[92%] rounded-xl px-3 py-2 text-[0.95rem] leading-relaxed text-stone-900 shadow-sm",
          inbound ? "rounded-tl-sm bg-white" : "ml-auto rounded-tr-sm",
          urgent ? "bg-red-50 ring-2 ring-red-400" : inbound ? "bg-white" : "bg-whatsapp-bubble",
        )}
      >
        {urgent && (
          <p className="mb-1 flex items-center gap-1.5 text-sm font-semibold text-red-700">
            <TriangleAlert className="size-4" aria-hidden /> {pick("Urgent alert", "ज़रूरी अलर्ट")}
          </p>
        )}
        {inbound && <p className="mb-0.5 text-xs font-semibold text-stone-500">{message.toName}</p>}
        <p className="whitespace-pre-line">{message.body}</p>
        <div className="mt-1 flex items-center justify-end gap-1.5 text-xs text-stone-500">
          {!compact && !inbound && (
            <span className="rounded bg-white/70 px-1.5 py-0.5 font-medium">
              {message.status === "simulated"
                ? pick("Simulated", "सिम्युलेटेड")
                : message.status === "sent"
                  ? pick(`Sent via ${message.provider}`, `${message.provider} से भेजा`)
                  : pick("Failed", "नहीं गया")}
            </span>
          )}
          <span>{formatDateTimeIST(message.createdAt, locale)}</span>
          {message.status === "failed" ? (
            <TriangleAlert className="size-3.5 text-red-600" aria-label="failed" />
          ) : (
            <DeliveryTicks stage={stage} />
          )}
        </div>
        {message.error && <p className="mt-1 text-xs text-red-700">{message.error}</p>}
        {urgent && onQuickReply && (
          <button
            type="button"
            onClick={onQuickReply}
            disabled={replying}
            className="mt-2 w-full disabled:opacity-60 rounded-lg bg-white/80 px-3 py-2 text-left text-sm font-semibold text-emerald-800 ring-1 ring-emerald-300 hover:bg-white"
          >
            {pick("Quick reply: “Main abhi call kar raha hoon”", "तुरंत जवाब: “मैं अभी कॉल कर रहा हूँ”")}
          </button>
        )}
      </div>
    </div>
  );
}