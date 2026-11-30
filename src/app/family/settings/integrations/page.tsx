import { ProviderEventLogPanel } from "@/components/provider-event-log";
import { PageText, PageTitle } from "@/components/page-title";

export default function IntegrationsPage() {
  return (
    <div className="space-y-4">
      <PageTitle en="Integrations · sandbox" hi="इंटीग्रेशन · सैंडबॉक्स" className="" />
      <PageText
        className="text-sm text-[#6B5C4E]"
        en="The exact request and response bodies Sahara would send with live API keys. No keys are set, so nothing leaves this server."
        hi="लाइव API key होने पर सहारा जो रिक्वेस्ट और रिस्पॉन्स भेजती, वही यहाँ दिखते हैं। कोई key सेट नहीं है, इसलिए कुछ भी सर्वर से बाहर नहीं जाता।"
      />
      <ProviderEventLogPanel />
    </div>
  );
}
