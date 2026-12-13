"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";

const HERO_PHOTO = "/photos/hero-chair.jpg";

/** Chair plate scene when no photo file (DESIGN-PLAN §3.3). */
function ChairPlateScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 500"
      preserveAspectRatio="xMidYMid slice"
      className={cn("h-full w-full text-ink-3", className)}
      aria-hidden
    >
      <defs>
        <clipPath id="hero-lightclip">
          <polygon points="58,352 196,352 318,500 150,500" />
        </clipPath>
      </defs>
      <path d="M0 352 H400" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />
      <path d="M0 410 H400 M0 462 H400" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.22" />
      <rect x="34" y="52" width="156" height="206" fill="#F8EFD9" stroke="currentColor" strokeWidth="2.2" />
      <rect x="44" y="62" width="136" height="186" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M78 62 V248 M112 62 V248 M146 62 V248 M44 156 H180" stroke="currentColor" strokeWidth="2.4" />
      <path d="M24 264 H200" stroke="currentColor" strokeWidth="3" />
      <rect x="262" y="74" width="58" height="78" fill="#FFFCF6" stroke="currentColor" strokeWidth="1.5" />
      <rect x="262" y="74" width="58" height="16" fill="currentColor" opacity="0.35" />
      <path
        d="M270 102 H312 M270 114 H312 M270 126 H312 M270 138 H300"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.5"
      />
      <polygon points="58,352 196,352 318,500 150,500" fill="#FBEFC9" />
      <g clipPath="url(#hero-lightclip)" stroke="#EFE6D6" strokeWidth="8">
        <path d="M92 352 L196 500 M127 352 L240 500 M161 352 L280 500 M40 424 H330" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <path d="M342 378 H396 M347 378 L344 416 M391 378 L394 416 M345 398 H393" />
        <rect x="348" y="368" width="22" height="10" rx="2.5" fill="#1C1813" stroke="none" opacity="0.75" />
        <path d="M377 356 L379 378 H388 L390 356 Z" fill="#E4DCCD" />
      </g>
      <g transform="translate(150 168) scale(1.3)" className="text-ink-2">
        <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M62 114 C60.5 104 59 93 57.5 84.5 C57 81.5 58.4 80 61 80.3 C63.4 80.6 64.6 82 65 85 C66.4 94 67.6 104 68.6 114" />
          <path d="M58 114.5 H105 C107 114.5 108 115.8 107.4 117.6" />
          <path d="M60.5 97 C72 95 88 95 99 97.6 C103 98.6 104.2 101.5 103.6 105 L102.8 114" />
          <path d="M104 117 L113 152.5" />
          <path d="M62 117 L51 152.5" />
        </g>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor">
          <path d="M96 74 L84 106" strokeWidth="21" />
          <path
            d="M97 76 L107 92 L117 104 M85 108 L117 106 M118 108 L115 145 M115 147 L127 147.5"
            strokeWidth="12.5"
          />
          <path d="M96 74 L84 106" stroke="var(--color-paper-2)" strokeWidth="17" />
          <path
            d="M97 76 L107 92 L117 104 M85 108 L117 106 M118 108 L115 145 M115 147 L127 147.5"
            stroke="var(--color-paper-2)"
            strokeWidth="8.5"
          />
          <circle cx="101" cy="58" r="9" strokeWidth="2" fill="var(--color-paper-2)" />
        </g>
      </g>
    </svg>
  );
}

export type PhotoSlotProps = {
  variant?: "hero" | "phones";
  label: React.ReactNode;
  alt: string;
  className?: string;
  /** When set, use this path if `photoReady` is true. Hero defaults to chair plate when false. */
  imageSrc?: string;
  /** From server `publicPhotoExists` — avoids client 404 probes. */
  photoReady?: boolean;
  /** When false, caption `label` is only used for `alt` / sr-only (hero). */
  showCaption?: boolean;
};

export function PhotoSlot({
  variant = "hero",
  label,
  alt,
  className,
  imageSrc,
  photoReady = false,
  showCaption = true,
}: PhotoSlotProps) {
  const src = imageSrc ?? (variant === "hero" ? HERO_PHOTO : undefined);
  const showPhoto = Boolean(src) && photoReady;

  return (
    <figure
      className={cn(
        "photo-slot relative overflow-hidden bg-paper-2",
        variant === "hero" && "aspect-[4/5]",
        variant === "phones" && "aspect-[3/2]",
        className,
      )}
      role="img"
      aria-label={alt}
    >
      {showPhoto && src ? (
        <Image src={src} alt={alt} fill className="object-cover" sizes="(max-width: 768px) 100vw, 520px" />
      ) : variant === "hero" ? (
        <ChairPlateScene />
      ) : (
        <div className="h-full w-full bg-paper-2" aria-hidden />
      )}
      {showCaption ? (
        <span
          className={cn(
            "ph-label absolute left-3 z-[1] max-w-[calc(100%-1.5rem)] border border-dashed border-field bg-sheet/90 p-2 font-mono text-caption text-ink-2",
            variant === "hero" ? "top-3" : "bottom-3 right-3 left-3",
          )}
        >
          {label}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </figure>
  );
}