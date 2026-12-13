import Image from "next/image";
import Link from "next/link";

export function SaharaBrandMark({
  tone = "light",
  href = "/",
}: {
  tone?: "light" | "dark";
  href?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="Sahara · सहारा"
      className={`inline-grid min-h-11 grid-cols-[auto_1fr] items-center gap-x-2 rounded-btn sm:inline-flex ${
        tone === "dark" ? "text-stage-text" : "text-ink transition-colors hover:text-terracotta"
      }`}
    >
      <Image src="/icon.svg" alt="" width={32} height={32} className="row-span-2" unoptimized />
      <span className="self-end font-display font-semibold leading-none sm:self-auto sm:text-[22px]" lang="en">Sahara</span>
      <span className="self-start font-devanagari leading-tight sm:self-auto" lang="hi">सहारा</span>
    </Link>
  );
}
