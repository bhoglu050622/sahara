import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SaharaBrandMark } from "@/components/hydrogen/brand-mark";
import { PaperGrain } from "@/components/hydrogen/paper-grain";

export const metadata: Metadata = { title: { absolute: "Page not found · Sahara" } };

export default function NotFound() {
  return (
    <main className="relative grid min-h-dvh place-items-center bg-paper p-4 text-center text-ink">
      <PaperGrain />
      <section className="relative w-full max-w-lg rounded-card border border-rule bg-sheet px-5 py-10 shadow-warm sm:p-12">
        <SaharaBrandMark />
        <p className="mt-8 font-mono text-title text-terracotta">404</p>
        <h1 className="mt-2 font-display text-h2 font-semibold">Page not found</h1>
        <p className="mt-3 text-ink-2">This link may be out of date.</p>
        <p lang="hi" className="font-devanagari text-elder">यह पन्ना नहीं मिला।</p>
        <Link className="sahara-btn mt-8 inline-flex min-h-14 items-center gap-2 rounded-btn bg-terracotta px-6 font-bold text-white hover:bg-terracotta-dark" href="/">
          <ArrowLeft aria-hidden size={20} /> Back to Sahara
        </Link>
        <p className="mt-8 text-caption text-ink-3">Exercise companion, not a doctor · <span lang="hi">डॉक्टर नहीं</span></p>
      </section>
    </main>
  );
}
