import Link from "next/link";
import { cn } from "@/lib/utils";

type WordmarkProps = {
  size?: number;
  variant?: "lockup" | "inline";
  href?: string;
  className?: string;
  latin?: string;
  tone?: "light" | "dark";
};

/** सहारा with shirorekha extension and dhoop half-sun (DESIGN-PLAN §2.1). */
export function Wordmark({
  size = 32,
  variant = "lockup",
  href = "/",
  className,
  latin = "Sahara",
  tone = "light",
}: WordmarkProps) {
  const ink = tone === "dark" ? "text-[#FFF8EB]" : "text-ink";
  const sub = tone === "dark" ? "text-[#CFC4B3]" : "text-ink-2";
  const inner = (
    <span
      className={cn(
        "wordmark inline-flex",
        ink,
        variant === "inline" ? "wordmark-inline flex-row items-baseline gap-2" : "flex-col items-start",
        className,
      )}
      style={{ "--wm": `${size}px` } as React.CSSProperties}
    >
      {variant === "inline" && latin ? (
        <span className={cn("font-sans text-[length:calc(var(--wm)*0.42)] font-bold", ink)}>{latin}</span>
      ) : (
        <span className={cn("wordmark-deva relative whitespace-nowrap font-display font-bold leading-[1.12]", ink)}>
          सहारा
        </span>
      )}
      {variant === "lockup" ? (
        <span className={cn("wordmark-lat -mt-0.5 self-end font-sans font-bold tracking-wide", sub)}>{latin}</span>
      ) : null}
    </span>
  );

  if (!href) return inner;
  return (
    <Link href={href} className="inline-flex min-h-11 items-center no-underline" aria-label="Sahara · सहारा">
      {inner}
    </Link>
  );
}