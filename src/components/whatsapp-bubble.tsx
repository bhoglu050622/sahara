import { CheckCheck, TriangleAlert } from "lucide-react";
import { formatDateTimeIST } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { WhatsAppMessage } from "@/lib/types";

export function WhatsAppBubble({ message, compact = false }: { message: WhatsAppMessage; compact?: boolean }) {
  const urgent = message.kind === "alert";
  return (
    <div
      className={cn(
        "relative ml-auto max-w-[92%] rounded-xl rounded-tr-sm px-3 py-2 text-[0.95rem] leading-relaxed text-stone-900 shadow-sm",
        urgent ? "bg-red-50 ring-2 ring-red-400" : "bg-whatsapp-bubble",
      )}
    >
      {urgent && (
        <p className="mb-1 flex items-center gap-1.5 text-sm font-bold text-red-700">
          <TriangleAlert className="size-4" aria-hidden /> Urgent alert · ज़रूरी
        </p>
      )}
      <p className="whitespace-pre-line">{message.body}</p>
      <div className="mt-1 flex items-center justify-end gap-1.5 text-xs text-stone-500">
        {!compact && (
          <span className="rounded bg-white/70 px-1.5 py-0.5 font-medium">
            {message.status === "simulated" ? "Simulated" : message.status === "sent" ? `Sent via ${message.provider}` : "Failed"}
          </span>
        )}
        <span>{formatDateTimeIST(message.createdAt)}</span>
        {message.status === "failed" ? (
          <TriangleAlert className="size-3.5 text-red-600" aria-label="failed" />
        ) : (
          <CheckCheck className="size-4 text-sky-500" aria-label="delivered" />
        )}
      </div>
      {message.error && <p className="mt-1 text-xs text-red-700">{message.error}</p>}
    </div>
  );
}
