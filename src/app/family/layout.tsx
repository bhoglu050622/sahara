import Link from "next/link";
import { SandboxBanner } from "@/components/sandbox-banner";
import { AppLogoutButton } from "@/components/app-logout-button";

const tabs = [
  { href: "/family", label: "Dashboard", hi: "डैशबोर्ड" },
  { href: "/family/whatsapp", label: "WhatsApp", hi: "व्हाट्सऐप" },
  { href: "/family/schedule", label: "Schedule", hi: "समय" },
  { href: "/family/settings", label: "Settings", hi: "सेटिंग" },
] as const;

export default function FamilyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <SandboxBanner />
      <header className="border-b border-[#E8D8C4] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/family" className="font-[family-name:var(--font-mukta)] text-xl font-bold text-[#0D7C66]">
            सहारा · Family
          </Link>
          <AppLogoutButton />
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-6">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8D8C4] bg-white px-2 py-2 md:hidden" aria-label="Family navigation">
        <ul className="mx-auto grid max-w-lg grid-cols-4 gap-1">
          {tabs.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className="flex min-h-14 flex-col items-center justify-center rounded-xl text-xs font-medium text-[#5C4A3A] hover:bg-[#F0FAF7]">
                <span className="font-[family-name:var(--font-mukta)]">{t.hi}</span>
                <span className="text-[10px] text-[#8A7968]">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}