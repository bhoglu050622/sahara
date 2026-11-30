import Link from "next/link";
import { DemoEntryButtons } from "@/components/demo-entry-buttons";
import { Phone, MessageCircle, ShieldAlert } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-[#E8D8C4] bg-[#FAF6F1]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-[#0D7C66] text-lg font-bold text-white">स</span>
            <div>
              <span className="block font-[family-name:var(--font-mukta)] text-xl font-bold leading-tight">सहारा</span>
              <span className="text-xs text-[#6B5C4E]">Sahara</span>
            </div>
          </div>
          <nav className="flex items-center gap-3 text-sm font-medium">
            <Link href="/login" className="text-[#5C4A3A] hover:text-[#0D7C66]">
              Log in
            </Link>
            <Link href="/signup" className="rounded-full bg-[#C45C26] px-4 py-2 text-white hover:bg-[#a84e1f]">
              Sign up
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 md:py-16">
        <section className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#0D7C66]">Indore · Lucknow · Nagpur homes</p>
            <h1 className="mt-3 font-[family-name:var(--font-mukta)] text-4xl font-bold leading-tight text-[#2A2118] md:text-5xl">
              माँ-पापा की सुबह की कसरत,
              <span className="block text-[#0D7C66]">आपकी शाम की चिंता कम।</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#5C4A3A]">
              Sahara calls your parent on their ordinary mobile, talks in slow Hindi, counts every rep by voice, and sends you a
              WhatsApp line when something feels off — while you are in Udhampur, Pune, or Dubai.
            </p>
            <p className="mt-2 text-sm text-[#6B5C4E]">
              Voice-first: speak answers in Chrome; big buttons stay as backup.
            </p>
            <div className="mt-8">
              <DemoEntryButtons />
            </div>
          </div>
          <div className="rounded-3xl border border-[#E8D8C4] bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <p className="text-sm font-medium text-[#6B5C4E]">Today with Taya ji · Vijay Nagar, Indore</p>
            <ul className="mt-4 space-y-4">
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-5 shrink-0 text-[#0D7C66]" aria-hidden />
                <span>
                  <strong className="font-[family-name:var(--font-mukta)]">7:32 AM — फोन पर कसरत</strong>
                  <span className="block text-sm text-[#6B5C4E]">4 chair exercises · pain asked before &amp; after</span>
                </span>
              </li>
              <li className="flex gap-3">
                <MessageCircle className="mt-0.5 size-5 shrink-0 text-[#128C7E]" aria-hidden />
                <span>
                  <strong>WhatsApp to Rohit (bhatija)</strong>
                  <span className="block text-sm text-[#6B5C4E]">&quot;4/4 ho gayi. Pehle thoda dard, baad mein kam.&quot;</span>
                </span>
              </li>
              <li className="flex gap-3">
                <ShieldAlert className="mt-0.5 size-5 shrink-0 text-[#B42318]" aria-hidden />
                <span>
                  <strong className="text-[#B42318]">If red-flag words</strong>
                  <span className="block text-sm text-[#6B5C4E]">Call stops · family alert with quick reply</span>
                </span>
              </li>
            </ul>
            <p className="mt-6 border-t border-[#F0E6D8] pt-4 text-xs text-[#8A7968]">
              Coach only — not a doctor. No medicine advice.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}