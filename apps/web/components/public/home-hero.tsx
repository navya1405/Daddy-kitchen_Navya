import Link from "next/link";

import { Anton, Fraunces, Unbounded } from "next/font/google";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PublicQuickMode } from "@/lib/public-quick-mode";
import type { HomeFulfillmentChrome, HomePromoTile } from "@/lib/home-fulfillment-content";
import { HOME_FULFILLMENT } from "@/lib/home-fulfillment-content";

const heroKitchenFont = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
  adjustFontFallback: true,
});

const heroBannerFont = Unbounded({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  adjustFontFallback: true,
});

const heroChipFont = Anton({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

type HomeHeroProps = {
  orderHref: string;
  onOrderRequest?: () => void;
  quickMode: PublicQuickMode;
  variant?: "standalone" | "merged";
};

type OrderTarget = {
  orderHref: string;
  onOrderRequest?: () => void;
};

function OrderImageLink({
  orderHref,
  onOrderRequest,
  className,
  children,
}: OrderTarget & { className?: string; children: React.ReactNode }) {
  if (onOrderRequest) {
    return (
      <button type="button" onClick={onOrderRequest} className={className}>
        {children}
      </button>
    );
  }
  return (
    <Link href={orderHref} className={className}>
      {children}
    </Link>
  );
}

function OrderCtaButton({
  orderHref,
  onOrderRequest,
  className,
  children,
}: OrderTarget & { className?: string; children: React.ReactNode }) {
  if (onOrderRequest) {
    return (
      <Button type="button" onClick={onOrderRequest} className={className}>
        {children}
      </Button>
    );
  }
  return (
    <Button asChild className={className}>
      <Link href={orderHref}>{children}</Link>
    </Button>
  );
}

function PromoTileCard({
  title,
  offer,
  icon: Icon,
  imageUrl,
  className,
  variant = "default",
}: HomePromoTile & {
  className?: string;
  variant?: "default" | "rail" | "stage";
}) {
  return (
    <article
      className={cn(
        "relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/70 bg-white shadow-sm sm:rounded-3xl",
        variant === "default" &&
          "min-h-[10.25rem] p-3.5 sm:min-h-[11.5rem] sm:p-4 md:min-h-[12.5rem]",
        variant === "rail" &&
          "min-h-[11.5rem] p-4 sm:min-h-[12.5rem] sm:p-5 md:min-h-[13.5rem]",
        variant === "stage" &&
          "min-h-[11rem] p-4 sm:min-h-[12rem] sm:p-5 md:min-h-[13rem]",
        className,
      )}
    >
      {imageUrl && (
        <div className="absolute inset-0">
          <img src={imageUrl} alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/80 via-white/40 to-white/80" />
        </div>
      )}
      <div className="relative">
        <div className="flex items-start justify-between gap-2">
          <h3
            className={cn(
              "text-left font-bold leading-snug tracking-tight text-primary-950",
              variant === "rail" ? "text-sm sm:text-base" : "text-[0.8125rem] sm:text-sm",
            )}
          >
            {title}
          </h3>
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary sm:size-10">
            <Icon className="size-[1.125rem] sm:size-5" strokeWidth={2.25} aria-hidden />
          </span>
        </div>
      </div>
      <p className="relative rounded-lg bg-primary-950 py-1.5 text-center text-[0.625rem] font-bold uppercase tracking-wide text-white sm:text-[0.6875rem]">
        {offer}
      </p>
    </article>
  );
}

function HeroHeader({
  eyebrow,
  headline,
  chip,
}: Pick<HomeFulfillmentChrome, "eyebrow" | "headline" | "chip">) {
  return (
    <header className="space-y-3 sm:space-y-3.5">
      <p
        className={cn(
          heroKitchenFont.className,
          "text-[0.8125rem] font-semibold italic leading-none tracking-[0.06em] text-primary-foreground sm:text-[0.9375rem]",
        )}
      >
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
        <span
          className={cn(
            heroChipFont.className,
            "inline-flex items-center rounded-full border border-white/40 bg-white/15 px-3 py-1.5 text-[0.6875rem] uppercase leading-none tracking-[0.18em] text-primary-foreground sm:px-3.5 sm:py-2 sm:text-[0.75rem]",
          )}
        >
          {chip}
        </span>
      </div>
      <div className="h-0.5 max-w-xs rounded-full bg-gradient-to-r from-white/70 via-white/25 to-transparent" />
    </header>
  );
}

function DeliveryBody({
  content,
  orderHref,
  onOrderRequest,
}: {
  content: HomeFulfillmentChrome;
  orderHref: string;
  onOrderRequest?: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 sm:gap-4 md:flex-row md:items-stretch">
      <OrderImageLink
        orderHref={orderHref}
        onOrderRequest={onOrderRequest}
        className="group block flex-1 overflow-hidden rounded-3xl border border-white/75 shadow-md md:max-w-[44%]"
      >
        <img
          src={content.featured.imageUrl ?? ""}
          alt={content.featured.title}
          className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-105 md:aspect-auto md:h-full"
        />
      </OrderImageLink>

      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3 sm:gap-3.5 md:min-h-[21rem]">
        {content.tiles.map((tile) => (
          <PromoTileCard key={tile.title} {...tile} variant="default" />
        ))}
      </div>
    </div>
  );
}

function PreorderBody({
  content,
  orderHref,
  onOrderRequest,
}: {
  content: HomeFulfillmentChrome;
  orderHref: string;
  onOrderRequest?: () => void;
}) {
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <article className="flex flex-col gap-5 rounded-3xl border border-white/75 bg-white p-5 shadow-md sm:p-6 md:flex-row md:items-stretch md:justify-between md:gap-8">
        <div className="min-w-0 flex-1">
          <p className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary">
            Featured window
          </p>
          <h2 className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-primary-950 sm:text-2xl">
            {content.featured.title}
          </h2>
          <p className="mt-2 max-w-xl text-[0.8125rem] font-medium leading-relaxed text-muted-foreground sm:text-sm">
            {content.featured.sub}
          </p>
          <p className="mt-4 inline-flex rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-900">
            {content.featured.tag}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-4 sm:flex-row sm:items-end md:flex-col md:items-end">
          <div className="h-32 w-full overflow-hidden rounded-2xl ring-1 ring-primary-200/80 sm:h-36 sm:max-w-[14rem] md:h-40 md:w-48">
            {content.featured.imageUrl ? (
              <img
                src={content.featured.imageUrl}
                alt={content.featured.title}
                className="size-full object-cover"
              />
            ) : (
              <div className="size-full bg-gradient-to-br from-stone-200 via-primary-100 to-primary/35" />
            )}
          </div>
          <OrderCtaButton
            orderHref={orderHref}
            onOrderRequest={onOrderRequest}
            className="h-10 w-full rounded-full border-0 bg-primary px-5 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 sm:w-auto sm:min-w-[10rem]"
          >
            {content.ctaLabel}
          </OrderCtaButton>
        </div>
      </article>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {content.tiles.map((tile) => (
          <PromoTileCard key={tile.title} {...tile} variant="rail" />
        ))}
      </div>
    </div>
  );
}

function TakeAwayBody({
  content,
  orderHref,
  onOrderRequest,
}: {
  content: HomeFulfillmentChrome;
  orderHref: string;
  onOrderRequest?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
        {content.tiles.map((tile) => (
          <PromoTileCard key={tile.title} {...tile} variant="stage" />
        ))}
      </div>

      <article className="flex flex-col gap-5 rounded-3xl border border-white/75 bg-white p-5 shadow-md sm:p-6 md:flex-row md:items-center md:gap-8">
        <div className="h-36 w-full shrink-0 overflow-hidden rounded-2xl ring-1 ring-primary-200/80 md:h-44 md:max-w-[42%]">
          {content.featured.imageUrl ? (
            <img
              src={content.featured.imageUrl}
              alt={content.featured.title}
              className="size-full object-cover"
            />
          ) : (
            <div className="size-full bg-gradient-to-br from-sky-100 via-primary-200 to-primary/45" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary">Tonight</p>
          <h2 className="mt-1.5 text-xl font-extrabold leading-tight tracking-tight text-primary-950 sm:text-2xl">
            {content.featured.title}
          </h2>
          <p className="mt-2 text-[0.8125rem] font-medium leading-relaxed text-muted-foreground sm:text-sm">
            {content.featured.sub}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex rounded-lg bg-primary px-2.5 py-1 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-foreground">
              {content.featured.tag}
            </span>
            <OrderCtaButton
              orderHref={orderHref}
              onOrderRequest={onOrderRequest}
              className="h-9 rounded-full border-0 bg-primary-950 px-5 text-[0.6875rem] font-bold uppercase tracking-wide text-white hover:bg-primary-950/90"
            >
              {content.ctaLabel}
            </OrderCtaButton>
          </div>
        </div>
      </article>
    </div>
  );
}

export function HomeHero({ orderHref, onOrderRequest, quickMode, variant = "standalone" }: HomeHeroProps) {
  const merged = variant === "merged";
  const content = HOME_FULFILLMENT[quickMode];

  return (
    <section
      className={cn(
        "relative flex w-full min-h-[26rem] flex-col overflow-hidden bg-primary sm:min-h-[31rem] md:min-h-[min(36rem,62vh)]",
        merged
          ? "rounded-b-2xl md:rounded-b-[1.25rem]"
          : "rounded-2xl md:rounded-[1.25rem]",
      )}
    >
      <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col">
        <div
          className={cn(
            "flex w-full flex-col gap-6 py-7 sm:gap-7 sm:py-9 md:gap-8 md:py-10",
            merged ? "px-3 sm:px-4 md:px-4" : "px-4 sm:px-6 md:px-8",
          )}
        >
          <HeroHeader eyebrow={content.eyebrow} headline={content.headline} chip={content.chip} />

          {content.layout === "delivery" ? (
            <DeliveryBody content={content} orderHref={orderHref} onOrderRequest={onOrderRequest} />
          ) : content.layout === "pre-order" ? (
            <PreorderBody content={content} orderHref={orderHref} onOrderRequest={onOrderRequest} />
          ) : (
            <TakeAwayBody content={content} orderHref={orderHref} onOrderRequest={onOrderRequest} />
          )}

          <p className="text-center text-[0.625rem] leading-relaxed text-primary-foreground sm:text-left sm:text-[0.6875rem]">
            {content.footnote}
          </p>
        </div>
      </div>
    </section>
  );
}
