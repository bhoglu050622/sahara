"use client";

import { getMediaAsset, mediaAlt, mediaPublicPath, primaryRasterFile, rasterSrcSet } from "@/lib/media";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

export type MediaAssetProps = {
  id: string;
  className?: string;
  figureClassName?: string;
  reveal?: boolean;
  /** Keep Gemini watermark visible (bottom-right). */
  watermarkSafe?: boolean;
  sizes?: string;
  priority?: boolean;
  /** Illustrations: prefer SVG vector from manifest. */
  preferVector?: boolean;
  /** Decorative band backgrounds */
  decorative?: boolean;
  kenBurns?: boolean;
  parallax?: boolean;
  variant?: "section" | "thumb" | "hero";
};

export function MediaAsset({
  id,
  className,
  figureClassName,
  reveal,
  watermarkSafe,
  sizes = "(max-width: 767px) 100vw, 50vw",
  priority,
  preferVector = false,
  decorative,
  kenBurns,
  parallax,
  variant = "section",
}: MediaAssetProps) {
  const { locale } = useI18n();
  const asset = getMediaAsset(id);
  if (!asset) return null;

  const alt = decorative ? "" : mediaAlt(id, locale);
  const primary = primaryRasterFile(id, "1x");
  const vector = preferVector && asset.vector ? mediaPublicPath(asset.vector) : null;

  if (vector) {
    return (
      <figure
        className={cn("media-asset relative overflow-hidden bg-paper-2", figureClassName)}
      >
        <img
          src={vector}
          alt={alt}
          width={primary?.width ?? 400}
          height={primary?.height ?? 400}
          className={cn("illustration-fade h-full w-full object-contain", className)}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
      </figure>
    );
  }

  if (!primary) return null;

  const avifSet = rasterSrcSet(id, "avif");
  const webpSet = rasterSrcSet(id, "webp");
  const imgClass = cn(
    "h-full w-full object-cover",
    watermarkSafe && "object-[72%_88%]",
    kenBurns && "hero-kenburns-still",
    parallax && "media-parallax",
    className,
  );

  return (
    <figure
      className={cn(
        "media-asset relative overflow-hidden bg-paper-2",
        reveal && "data-reveal-photo",
        kenBurns && "hero-media--kenburns",
        figureClassName,
      )}
      data-reveal-photo={reveal ? "" : undefined}
    >
      <picture>
        {avifSet ? <source type="image/avif" srcSet={avifSet} sizes={sizes} /> : null}
        {webpSet ? <source type="image/webp" srcSet={webpSet} sizes={sizes} /> : null}
        <img
          src={mediaPublicPath(primary.path)}
          srcSet={webpSet}
          alt={alt}
          width={primary.width}
          height={primary.height}
          className={imgClass}
          sizes={sizes}
          fetchPriority={priority ? "high" : undefined}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
      </picture>
      {variant === "thumb" ? null : null}
    </figure>
  );
}