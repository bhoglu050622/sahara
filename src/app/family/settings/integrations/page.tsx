import { ProviderEventLogPanel } from "@/components/provider-event-log";

export default function IntegrationsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-bold">Integrations · sandbox</h1>
      <p className="text-sm text-[#6B5C4E]">Exact request/response bodies we would send with live API keys. Nothing leaves this server in demo mode.</p>
      <ProviderEventLogPanel />
    </div>
  );
}