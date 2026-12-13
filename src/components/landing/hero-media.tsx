"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { getMediaAsset, mediaAlt, mediaPublicPath, rasterSrcSet } from "@/lib/media";
import { useI18n } from "@/components/i18n-provider";
import { useInView } from "@/lib/client/use-in-view";
import { useReducedMotion } from "@/lib/client/use-reduced-motion";
import { cn } from "@/lib/utils";

function slowConnection(): boolean {
  if (typeof navigator === "undefined") return true;
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (c?.saveData) return true;
  const et = c?.effectiveType;
  return et === "2g" || et === "3g" || et === "slow-2g";
}

export function HeroMedia({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const reduced = useReducedMotion();
  const inViewRef = useInView<HTMLElement>({ disabled: reduced });
  const [viewportWide, setViewportWide] = useState(false);
  const [loaded, setLoaded] = useState(
    () => typeof document !== "undefined" && document.readyState === "complete",
  );
  const [inView, setInView] = useState(false);
  const [videoOk, setVideoOk] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [videoVisible, setVideoVisible] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const altDesktop = mediaAlt("hero-16x9", locale);
  const altMobile = mediaAlt("hero-4x5", locale);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const up = () => setViewportWide(mq.matches);
    up();
    mq.addEventListener("change", up);
    return () => mq.removeEventListener("change", up);
  }, []);

  useEffect(() => {
    if (loaded) return;
    const onLoad = () => setLoaded(true);
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, [loaded]);

  useEffect(() => {
    const el = inViewRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => setInView(e?.isIntersecting ?? false),
      { threshold: 0.2 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [inViewRef]);

  const mayLoadVideo = !reduced && loaded && viewportWide && !slowConnection() && inView;

  useEffect(() => {
    if (!mayLoadVideo) {
      const id = requestAnimationFrame(() => setVideoOk(false));
      return () => cancelAnimationFrame(id);
    }
    const idle =
      typeof requestIdleCallback !== "undefined"
        ? new Promise<void>((res) => requestIdleCallback(() => res()))
        : Promise.resolve();
    let cancelled = false;
    void idle.then(() => {
      if (!cancelled) setVideoOk(true);
    });
    return () => {
      cancelled = true;
    };
  }, [mayLoadVideo]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (!inView || document.visibilityState === "hidden") {
      v.pause();
      return;
    }
    if (playing) void v.play().catch(() => {});
    else v.pause();
  }, [inView, playing, videoOk, videoVisible]);

  useEffect(() => {
    const onVis = () => {
      const v = videoRef.current;
      if (!v) return;
      if (document.visibilityState === "hidden") v.pause();
      else if (playing && inView) void v.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [playing, inView]);

  const onCanPlay = useCallback(() => setVideoVisible(true), []);

  const toggle = () => setPlaying((p) => !p);

  const hero16 = getMediaAsset("hero-16x9");
  const primary = hero16?.files?.find((f) => f.path.includes("@1x.webp"));
  const avifMobile = rasterSrcSet("hero-4x5", "avif");
  const webpMobile = rasterSrcSet("hero-4x5", "webp");
  const avifDesk = rasterSrcSet("hero-16x9", "avif");
  const webpDesk = rasterSrcSet("hero-16x9", "webp");

  const showKenBurns = !videoVisible && !reduced;

  return (
    <figure
      ref={inViewRef}
      className={cn(
        "hero-media relative aspect-[4/5] max-h-[min(44vh,17rem)] w-full overflow-hidden rounded-md bg-paper-2 md:max-h-none md:aspect-video",
        showKenBurns && "hero-media--kenburns",
        className,
      )}
      data-reveal-photo
      data-testid="hero-media"
    >
      <div className="hero-media__light wlight pointer-events-none absolute inset-0 z-[1] opacity-40" aria-hidden />
      <picture>
        {avifMobile ? (
          <source media="(max-width: 767px)" type="image/avif" srcSet={avifMobile} />
        ) : null}
        {webpMobile ? (
          <source media="(max-width: 767px)" type="image/webp" srcSet={webpMobile} />
        ) : null}
        {avifDesk ? <source type="image/avif" srcSet={avifDesk} /> : null}
        {webpDesk ? <source type="image/webp" srcSet={webpDesk} /> : null}
        <img
          src={primary ? mediaPublicPath(primary.path) : "/media/images/hero-16x9@1x.webp"}
          srcSet={webpDesk}
          width={primary?.width ?? 1344}
          height={primary?.height ?? 756}
          alt={viewportWide ? altDesktop : altMobile}
          className="hero-kenburns-still h-full w-full object-cover object-[center_22%] md:object-[72%_88%]"
          fetchPriority="high"
          decoding="async"
        />
      </picture>

      {videoOk ? (
        <video
          ref={videoRef}
          className={cn(
            "hero-video pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_22%] md:object-[72%_88%] opacity-0 motion-safe:transition-opacity",
            videoVisible && "opacity-100",
          )}
          style={{ transitionDuration: "600ms", transitionTimingFunction: "var(--ease-in-out)" }}
          muted={true}
          playsInline
          loop
          preload="none"
          poster={mediaPublicPath("motion/hero-loop.jpg")}
          aria-hidden
          tabIndex={-1}
          onCanPlayThrough={onCanPlay}
        >
          <source src={mediaPublicPath("motion/hero-loop.mp4")} type="video/mp4" />
        </video>
      ) : null}

      {videoOk ? (
        <button
          type="button"
          className="hero-video-toggle absolute bottom-3 left-3 z-[2] grid size-11 min-h-11 min-w-11 place-items-center rounded-md bg-sheet/85 text-ink shadow-sm"
          aria-pressed={playing}
          aria-label={playing ? t("media.heroVideoPause") : t("media.heroVideoPlay")}
          data-testid="hero-video-toggle"
          onClick={toggle}
        >
          {playing ? <Pause className="size-5" aria-hidden /> : <Play className="size-5" aria-hidden />}
        </button>
      ) : null}
    </figure>
  );
}