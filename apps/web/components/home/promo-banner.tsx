"use client";

import * as React from "react";
import Link from "next/link";
import { X, Sparkles, Gift, Moon, Truck, ChefHat, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface PromoData {
  id: string;
  /** Eyebrow label (e.g., "LIMITED TIME") */
  label?: string;
  /** Main headline */
  title: string;
  /** Optional subtitle */
  subtitle?: string;
  /** CTA button text */
  ctaText?: string;
  /** CTA link */
  ctaHref?: string;
  /** Theme preset */
  theme?: keyof typeof promoThemes;
  /** Image URL (optional) */
  imageUrl?: string;
}

// Use inline styles to ensure gradients apply correctly
const promoThemes = {
  ramadan: {
    gradient: "linear-gradient(135deg, #5a2d0c 0%, #92400e 50%, #b45309 100%)",
    icon: Moon,
    pattern:
      "radial-gradient(circle at 80% 20%, rgba(255,255,255,0.1) 0%, transparent 50%)",
  },
  bogo: {
    gradient: "linear-gradient(135deg, #7f1d1d 0%, #b91c1c 50%, #dc2626 100%)",
    icon: Gift,
    pattern:
      "radial-gradient(circle at 20% 80%, rgba(255,255,255,0.08) 0%, transparent 40%)",
  },
  chefSpecial: {
    gradient: "linear-gradient(135deg, #4c1d95 0%, #6d28d9 50%, #7c3aed 100%)",
    icon: ChefHat,
    pattern:
      "radial-gradient(circle at 90% 90%, rgba(255,255,255,0.1) 0%, transparent 50%)",
  },
  freeDelivery: {
    gradient: "linear-gradient(135deg, #14532d 0%, #166534 50%, #15803d 100%)",
    icon: Truck,
    pattern:
      "radial-gradient(circle at 10% 50%, rgba(255,255,255,0.08) 0%, transparent 40%)",
  },
  newKitchen: {
    gradient: "linear-gradient(135deg, #d4704a 0%, #f79e78 50%, #ffc4a8 100%)",
    icon: Sparkles,
    pattern:
      "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.15) 0%, transparent 50%)",
  },
  lateNight: {
    gradient: "linear-gradient(135deg, #1e293b 0%, #334155 50%, #475569 100%)",
    icon: Clock,
    pattern:
      "radial-gradient(circle at 80% 80%, rgba(255,255,255,0.06) 0%, transparent 40%)",
  },
} as const;

interface PromoBannerProps {
  /** Promo data */
  promo: PromoData;
  /** Is dismissible */
  dismissible?: boolean;
  /** Callback when dismissed */
  onDismiss?: () => void;
  /** Additional className */
  className?: string;
}

/**
 * PromoBanner - Single promotional banner with rich gradients
 */
export function PromoBanner({
  promo,
  dismissible = false,
  onDismiss,
  className,
}: PromoBannerProps) {
  const [isDismissed, setIsDismissed] = React.useState(false);

  const handleDismiss = () => {
    setIsDismissed(true);
    onDismiss?.();
  };

  if (isDismissed) return null;

  const theme = promoThemes[promo.theme || "newKitchen"];
  const Icon = theme.icon;

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-2xl text-white min-h-[180px]",
        className,
      )}
      style={{ background: theme.gradient }}
    >
      {/* Decorative pattern overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: theme.pattern }}
      />

      {/* Decorative icon */}
      <div className="absolute -right-4 -bottom-4 opacity-[0.08]">
        <Icon className="size-32" strokeWidth={1} />
      </div>

      {/* Background image overlay */}
      {promo.imageUrl && (
        <div
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${promo.imageUrl})` }}
        />
      )}

      {/* Content */}
      <div className="relative flex flex-col justify-between p-5 sm:p-6 h-full">
        {/* Dismiss button */}
        {dismissible && (
          <button
            type="button"
            onClick={handleDismiss}
            className="absolute right-3 top-3 rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Dismiss banner"
          >
            <X className="size-4" />
          </button>
        )}

        {/* Label */}
        {promo.label && (
          <p className="mb-2 text-[0.6875rem] font-bold uppercase tracking-[0.15em] text-white/80">
            {promo.label}
          </p>
        )}

        {/* Title */}
        <h3 className="max-w-[200px] text-xl font-bold leading-tight sm:text-2xl">
          {promo.title}
        </h3>

        {/* Subtitle */}
        {promo.subtitle && (
          <p className="mt-2 max-w-[200px] text-sm text-white/75">
            {promo.subtitle}
          </p>
        )}

        {/* CTA */}
        {promo.ctaText && promo.ctaHref && (
          <Button
            size="sm"
            className="mt-4 w-fit bg-white text-foreground shadow-lg hover:bg-white/95 font-semibold"
            asChild
          >
            <Link href={promo.ctaHref}>{promo.ctaText}</Link>
          </Button>
        )}
      </div>
    </article>
  );
}

interface PromoGridProps {
  /** Promos to display */
  promos: PromoData[];
  /** Additional className */
  className?: string;
}

/**
 * PromoGrid - Grid of promotional banners
 */
export function PromoGrid({ promos, className }: PromoGridProps) {
  if (promos.length === 0) return null;

  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {promos.map((promo) => (
        <PromoBanner key={promo.id} promo={promo} />
      ))}
    </div>
  );
}

interface PromoStripProps {
  /** Single promo to display */
  promo: PromoData;
  /** Is dismissible */
  dismissible?: boolean;
  /** Callback when dismissed */
  onDismiss?: () => void;
  /** Additional className */
  className?: string;
}

/**
 * PromoStrip - Full-width promotional strip (subtle)
 */
export function PromoStrip({
  promo,
  dismissible = true,
  onDismiss,
  className,
}: PromoStripProps) {
  const [isDismissed, setIsDismissed] = React.useState(false);

  const handleDismiss = () => {
    setIsDismissed(true);
    onDismiss?.();
  };

  if (isDismissed) return null;

  return (
    <div
      className={cn(
        "relative flex items-center justify-center gap-4 bg-surface-warm px-4 py-3 text-center text-sm",
        className,
      )}
    >
      {promo.label && (
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
          {promo.label}
        </span>
      )}
      <span className="font-medium">{promo.title}</span>
      {promo.ctaHref && (
        <Link
          href={promo.ctaHref}
          className="font-semibold text-primary hover:underline"
        >
          {promo.ctaText || "Learn more"}
        </Link>
      )}
      {dismissible && (
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute right-4 rounded-full p-1 text-muted-foreground hover:bg-muted"
          aria-label="Dismiss"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

// Export theme keys for use in page
export type PromoTheme = keyof typeof promoThemes;
