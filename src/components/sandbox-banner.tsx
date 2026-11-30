import { Shield } from "lucide-react";

export function SandboxBanner() {
  return (
    <div
      className="border-b border-[#E8D8C4] bg-[#FFF8F0] px-4 py-2 text-center text-sm text-[#5C4A3A]"
      role="status"
    >
      <Shield className="mr-1.5 inline size-4 align-text-bottom text-[#C45C26]" aria-hidden />
      Sandbox: no real calls or WhatsApp messages are sent.
      <span className="mx-1 hidden sm:inline">·</span>
      <span className="block sm:inline font-[family-name:var(--font-mukta)]">असली कॉल या संदेश नहीं जाते।</span>
    </div>
  );
}