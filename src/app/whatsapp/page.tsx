import type { Metadata } from "next";
import { WhatsAppInbox } from "@/components/whatsapp-inbox";

export const metadata: Metadata = { title: "WhatsApp · व्हाट्सऐप — Sahara" };

export default function WhatsAppPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Family WhatsApp · परिवार का व्हाट्सऐप</h1>
        <p className="text-muted-foreground">What the family member sees on their phone, wherever they are posted.</p>
      </div>
      <WhatsAppInbox />
    </div>
  );
}
