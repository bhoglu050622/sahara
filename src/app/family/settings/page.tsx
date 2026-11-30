import Link from "next/link";

export default function FamilySettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="font-[family-name:var(--font-mukta)] text-2xl font-bold">सेटिंग</h1>
      <Link href="/family/settings/integrations" className="block rounded-2xl border border-[#E8D8C4] bg-white p-5 hover:border-[#0D7C66]/40">
        <p className="font-semibold">Integrations (sandbox)</p>
        <p className="mt-1 text-sm text-[#6B5C4E]">Twilio, Exotel, Meta wire log · demo payloads only</p>
      </Link>
    </div>
  );
}