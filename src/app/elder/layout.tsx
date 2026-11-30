import Link from "next/link";
import { SandboxBanner } from "@/components/sandbox-banner";
import { AppLogoutButton } from "@/components/app-logout-button";

const tabs = [
  { href: "/elder", label: "Home", hi: "होम" },
  { href: "/elder/session", label: "Exercise", hi: "कसरत" },
  { href: "/elder/history", label: "History", hi: "इतिहास" },
  { href: "/elder/profile", label: "Profile", hi: "प्रोफ़ाइल" },
] as const;

export default function ElderLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen pb-24">
      <SandboxBanner />
      <header className="border-b border-[#E8D8C4] bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/elder" className="font-[family-name:var(--font-mukta)] text-xl font-bold text-[#0D7C66]">
            सहारा
          </Link>
          <AppLogoutButton />
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-4 py-6">{children}</div>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8D8C4] bg-white px-2 py-2 md:hidden" aria-label="Elder navigation">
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