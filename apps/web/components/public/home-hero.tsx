import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";

import { Unbounded } from "next/font/google";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PublicHomeBannerDto } from "@/lib/public-api";
import type { PublicQuickMode } from "@/lib/public-quick-mode";
import type { HomeFulfillmentChrome } from "@/lib/home-fulfillment-content";
import { HOME_FULFILLMENT } from "@/lib/home-fulfillment-content";

// Single display font for the hero headline (the LCP element). Preloaded and
// `swap`ped so the largest text paints without waiting on the font fetch.
const heroBannerFont = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

// How long each banner slide stays visible before auto-advancing.
const SLIDE_INTERVAL_MS = 5000;

type HomeHeroProps = {
  orderHref: string;
  onOrderRequest?: () => void;
  quickMode: PublicQuickMode;
  variant?: "standalone" | "merged";
  banners?: PublicHomeBannerDto[];
};

type HeroSlide = {
  key: string;
  headline: string;
  imageUrl: string | null;
  linkUrl: string | null;
};

function HeroHeader({
  eyebrow,
  headline,
  chip,
}: Pick<HomeFulfillmentChrome, "eyebrow" | "headline" | "chip">) {
  return (
    <header className="space-y-3 sm:space-y-3.5">
      <p className="text-[0.8125rem] font-semibold italic leading-none tracking-[0.06em] text-primary-foreground sm:text-[0.9375rem]">
        {eyebrow}
      </p>
      <div className="flex flex-wrap items-end gap-3 sm:gap-4">
        <h1
          className={cn(
            heroBannerFont.className,
            "max-w-[22ch] text-[1.75rem] font-extrabold uppercase leading-[0.92] tracking-[0.04em] text-primary-foreground sm:text-[2.2rem] md:text-[2.65rem]",
          )}
        >
          {headline}
        </h1>
        <span className="inline-flex items-center rounded-full border border-white/40 bg-white/15 px-3 py-1.5 text-[0.6875rem] font-bold uppercase leading-none tracking-[0.18em] text-primary-foreground sm:px-3.5 sm:py-2 sm:text-[0.75rem]">
          {chip}
        </span>
      </div>
      <div className="h-0.5 max-w-xs rounded-full bg-gradient-to-r from-white/70 via-white/25 to-transparent" />
    </header>
  );
}

// Crossfade slider for the banner images. Every slide is absolutely positioned
// inside one fixed-aspect, clipped box, so slides can never bleed past the edges
// or change the hero's height as the headline length varies between banners.
function HeroImageSlider({
  slides,
  activeIndex,
}: {
  slides: HeroSlide[];
  activeIndex: number;
}) {
  const withImages = slides.filter((slide) => slide.imageUrl);
  if (withImages.length === 0) return null;

  return (
    <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-xl ring-1 ring-white/15 sm:mt-7">
      {slides.map((slide, index) => {
        if (!slide.imageUrl) return null;
        const isActive = index === activeIndex;

        const image = (
          <Image
            src={slide.imageUrl}
            alt={slide.headline}
            fill
            sizes="(min-width: 1024px) 64rem, 100vw"
            className="object-cover"
            priority={index === 0}
          />
        );

        return (
          <div
            key={slide.key}
            aria-hidden={!isActive}
            className={cn(
              "absolute inset-0 transition-opacity duration-500 ease-out",
              isActive
                ? "opacity-100"
                : "pointer-events-none opacity-0",
            )}
          >
            {slide.linkUrl ? (
              <Link href={slide.linkUrl} className="absolute inset-0 block">
                {image}
              </Link>
            ) : (
              image
            )}
          </div>
        );
      })}
    </div>
  );
}

export function HomeHero({
  orderHref,
  onOrderRequest,
  quickMode,
  variant = "standalone",
  banners = [],
}: HomeHeroProps) {
  const merged = variant === "merged";
  const content = HOME_FULFILLMENT[quickMode];

  // One slide per active banner; fall back to the hardcoded chrome headline
  // (image-less) so the hero is never empty.
  const slides: HeroSlide[] =
    banners.length > 0
      ? banners.map((banner) => ({
          key: banner.id,
          headline: banner.title?.trim() || content.headline,
          imageUrl: banner.imageUrl,
          linkUrl: banner.linkUrl,
        }))
      : [
          {
            key: "default",
            headline: content.headline,
            imageUrl: null,
            linkUrl: null,
          },
        ];

  const [active, setActive] = useState(0);

  // Auto-advance only when there is more than one slide.
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setActive((current) => (current + 1) % slides.length);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [slides.length]);

  const safeActive = active % slides.length;
  const activeHeadline =
    slides[safeActive]?.headline ?? slides[0]?.headline ?? content.headline;

  return (
    <section
      className={cn(
        "relative flex w-full flex-col overflow-hidden bg-primary",
        merged
          ? "rounded-b-2xl md:rounded-b-[1.25rem]"
          : "rounded-2xl md:rounded-[1.25rem]",
      )}
      aria-roledescription="carousel"
      aria-label="Featured banners"
    >
      <div
        className={cn(
          "flex w-full flex-col py-7 sm:py-9 md:py-10",
          merged ? "px-3 sm:px-4 md:px-4" : "px-4 sm:px-6 md:px-8",
        )}
      >
        <HeroHeader
          eyebrow={content.eyebrow}
          headline={activeHeadline}
          chip={content.chip}
        />

        {quickMode === "take-away" ? (
          <div className="mt-6 flex flex-col gap-4 sm:mt-7">
            <p className="max-w-md text-[0.8125rem] font-medium leading-relaxed text-primary-foreground/85 sm:text-sm">
              {content.featured.sub}
            </p>
            {onOrderRequest ? (
              <Button
                type="button"
                onClick={onOrderRequest}
                className="h-11 w-full rounded-full border-0 bg-white px-6 text-[0.6875rem] font-bold uppercase tracking-wide text-primary shadow-sm hover:bg-white/90 sm:w-auto sm:min-w-[12rem] sm:self-start"
              >
                <ShoppingBag className="size-4" strokeWidth={2.5} aria-hidden />
                {content.ctaLabel}
              </Button>
            ) : (
              <Button
                asChild
                className="h-11 w-full rounded-full border-0 bg-white px-6 text-[0.6875rem] font-bold uppercase tracking-wide text-primary shadow-sm hover:bg-white/90 sm:w-auto sm:min-w-[12rem] sm:self-start"
              >
                <Link href={orderHref}>
                  <ShoppingBag
                    className="size-4"
                    strokeWidth={2.5}
                    aria-hidden
                  />
                  {content.ctaLabel}
                </Link>
              </Button>
            )}
          </div>
        ) : null}

        <HeroImageSlider slides={slides} activeIndex={safeActive} />

        {slides.length > 1 ? (
          <div className="mt-5 flex items-center justify-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.key}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show banner ${index + 1}`}
                aria-current={index === safeActive}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  index === safeActive
                    ? "w-6 bg-primary-foreground"
                    : "w-1.5 bg-primary-foreground/40 hover:bg-primary-foreground/60",
                )}
              />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
