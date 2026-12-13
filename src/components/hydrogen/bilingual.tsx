import { cn } from "@/lib/utils";

export function BilingualLine({
  roman,
  devanagari,
  romanClassName,
  devanagariClassName,
}: {
  roman: string;
  devanagari: string;
  romanClassName?: string;
  devanagariClassName?: string;
}) {
  return (
    <div>
      <p className={cn("text-body text-ink", romanClassName)}>{roman}</p>
      <p className={cn("font-devanagari text-body text-ink-2", devanagariClassName)} lang="hi">
        {devanagari}
      </p>
    </div>
  );
}
