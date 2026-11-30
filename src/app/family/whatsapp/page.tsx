import { WhatsAppInbox } from "@/components/whatsapp-inbox";
import { PageTitle } from "@/components/page-title";

export default function FamilyWhatsAppPage() {
  return (
    <div>
      <PageTitle en="WhatsApp updates" hi="WhatsApp अपडेट" />
      <WhatsAppInbox />
    </div>
  );
}
