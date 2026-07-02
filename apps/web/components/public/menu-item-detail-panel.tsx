"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ChevronRight,
  Minus,
  Plus,
  Sparkles,
  Truck,
  UtensilsCrossed,
} from "lucide-react";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import {
  DietaryBadge,
  dietaryLabel,
  normalizeDietaryKind,
} from "@/components/shared/dietary-badge";
import { MenuItemDetailSkeleton } from "@/components/public/menu-item-detail-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  SheetClose,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import type { CartMode } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Shared bottom-sheet shell — centered, capped width, safe on narrow viewports. */
export const menuItemDetailSheetClassName = cn(
  "!left-1/2 !right-auto flex w-[calc(100%-0.75rem)] max-w-3xl -translate-x-1/2 flex-col gap-0 overflow-hidden",
  "h-[min(92dvh,920px)] rounded-t-2xl border border-border/80 p-0 shadow-2xl",
  "sm:w-[calc(100%-1.25rem)] sm:rounded-t-[1.75rem] md:max-w-4xl",
);

export type MenuItemDetailPanelProps = {
  displayName: string;
  displayDescription: string;
  displayImage: string | null;
  displayPriceMinor: number;
  displayCurrency: string;
  displayFoodType?: string | null;
  displayTags: string[];
  displayCategoryName: string;
  kitchenName: string;
  offerLabel?: string | null;
  allergens?: string[];
  locale: string;
  isLoading?: boolean;
  loadError?: boolean;
  quantity: number;
  outletCode: string;
  outletName: string;
  menuItemId: string;
  preOrderSlotId?: string | null;
  preOrderSlotItemId?: string | null;
  kitchenId: string;
  cartMode: CartMode;
  onDecrement: () => void;
  onIncrement: () => void;
  meta?: ReactNode;
};

export function MenuItemDetailPanel({
  displayName,
  displayDescription,
  displayImage,
  displayPriceMinor,
  displayCurrency,
  displayFoodType,
  displayTags,
  displayCategoryName,
  kitchenName,
  offerLabel,
  allergens = [],
  locale,
  isLoading,
  loadError,
  quantity,
  outletCode,
  outletName,
  menuItemId,
  preOrderSlotId = null,
  preOrderSlotItemId = null,
  kitchenId,
  cartMode,
  onDecrement,
  onIncrement,
  meta,
}: MenuItemDetailPanelProps) {
  const priceLabel = formatMoney(displayPriceMinor, displayCurrency, locale);
  const dietaryKind = normalizeDietaryKind(displayFoodType);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden bg-background">
      <SheetTitle className="sr-only">{displayName}</SheetTitle>
      <SheetDescription className="sr-only">{displayDescription}</SheetDescription>
      <div
        className="mx-auto mt-1.5 h-1 w-10 shrink-0 rounded-full bg-border/90 sm:mt-2 sm:w-12 lg:hidden"
        aria-hidden
      />
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="lg:grid lg:min-h-[min(68vh,640px)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          {/* Hero */}
          <div className="relative aspect-[4/3] max-h-[min(42vh,280px)] w-full min-w-0 overflow-hidden bg-muted sm:aspect-[16/10] sm:max-h-[min(48vh,360px)] lg:aspect-auto lg:max-h-none lg:min-h-full">
            {displayImage ? (
              <Image
                src={displayImage}
                alt={displayName}
                fill
                priority
                sizes="(max-width: 640px) calc(100vw - 1rem), (max-width: 1024px) 768px, 896px"
                className="object-cover"
              />
            ) : (
              <div
                className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,theme(colors.primary/.18),transparent_45%),radial-gradient(circle_at_80%_0%,theme(colors.accent/.12),transparent_40%),linear-gradient(145deg,theme(colors.surface-warm),theme(colors.background),theme(colors.primary-50))]"
                aria-hidden
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-black/10" />
            <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:gap-3 sm:p-5">
              <div className="flex min-w-0 flex-wrap gap-1.5 sm:gap-2">
                <Badge className="max-w-[calc(100%-3rem)] truncate rounded-full border-0 bg-background/90 px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-[0.1em] text-foreground shadow-sm backdrop-blur-sm sm:max-w-none sm:px-3 sm:text-[0.6875rem] sm:tracking-[0.12em]">
                  {kitchenName}
                </Badge>
                {offerLabel ? (
                  <Badge className="rounded-full border-0 bg-emerald-600 px-2.5 py-1 text-[0.625rem] font-bold uppercase tracking-wide text-white shadow-sm sm:px-3 sm:text-[0.6875rem]">
                    {offerLabel}
                  </Badge>
                ) : null}
              </div>
              <SheetClose asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="size-9 shrink-0 rounded-full border-0 bg-background/90 shadow-md backdrop-blur-sm hover:bg-background sm:size-10"
                  aria-label="Close dish details"
                >
                  <span className="text-lg leading-none">&times;</span>
                </Button>
              </SheetClose>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 lg:hidden">
              <p className="truncate text-[0.625rem] font-bold uppercase tracking-[0.16em] text-white/75 sm:text-[0.6875rem] sm:tracking-[0.18em]">
                {displayCategoryName}
              </p>
              <h2 className="mt-1 line-clamp-2 text-xl font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-2xl md:text-3xl">
                {displayName}
              </h2>
            </div>
          </div>

          {/* Body */}
          <div className="flex min-w-0 flex-col px-4 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 lg:justify-center">
            <div className="hidden lg:block">
              <div className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <UtensilsCrossed className="size-3.5 text-primary" aria-hidden />
                <span>{kitchenName}</span>
                <ChevronRight className="size-3.5 opacity-50" aria-hidden />
                <span className="text-foreground">{displayCategoryName}</span>
              </div>
              <h2 className="text-2xl font-extrabold leading-[1.08] tracking-[-0.04em] text-foreground sm:text-3xl xl:text-4xl">
                {displayName}
              </h2>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2 lg:mt-6">
              {dietaryKind ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs">
                  <DietaryBadge kind={dietaryKind} />
                  {dietaryLabel(dietaryKind)}
                </span>
              ) : null}
              {displayTags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="rounded-full px-3 py-1 text-xs font-semibold"
                >
                  <Sparkles className="mr-1 size-3 text-primary" aria-hidden />
                  {tag}
                </Badge>
              ))}
            </div>

            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:mt-5 sm:text-base sm:leading-7 md:text-[1.0625rem] md:leading-8">
              {displayDescription}
            </p>

            {isLoading ? (
              <div className="mt-6 lg:hidden">
                <MenuItemDetailSkeleton compact />
              </div>
            ) : null}

            {loadError ? (
              <p className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                <AlertCircle className="size-4 shrink-0" aria-hidden />
                Showing basic details — extra info could not be loaded.
              </p>
            ) : null}

            {allergens.length > 0 ? (
              <div className="mt-6 rounded-2xl border border-border/80 bg-surface-warm/60 px-4 py-3.5">
                <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Allergens
                </p>
                <p className="mt-1.5 text-sm font-medium text-foreground">
                  {allergens.join(", ")}
                </p>
              </div>
            ) : null}

            {meta ? <div className="mt-5">{meta}</div> : null}

            <div className="mt-4 flex items-baseline gap-2 sm:mt-6 lg:hidden">
              <span className="text-2xl font-extrabold tabular-nums tracking-tight text-primary sm:text-3xl">
                {priceLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sticky add bar */}
      <div className="shrink-0 border-t border-border/80 bg-background/95 px-3 py-3 shadow-[0_-8px_30px_rgb(0_0_0/0.06)] backdrop-blur-md sm:px-5 sm:py-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex w-full min-w-0 max-w-3xl items-center gap-2 sm:gap-4 md:max-w-none">
          <div className="hidden min-w-[6.5rem] shrink-0 lg:block">
            <p className="text-[0.6875rem] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Price
            </p>
            <p className="mt-0.5 text-2xl font-extrabold tabular-nums tracking-tight text-primary xl:text-3xl">
              {priceLabel}
            </p>
          </div>

          <div className="min-w-0 flex-1">
            {quantity > 0 ? (
              <div className="flex h-12 items-stretch overflow-hidden rounded-xl border border-primary/20 bg-primary shadow-md sm:h-14 sm:rounded-2xl">
                <Button
                  type="button"
                  variant="ghost"
                  className="h-full min-w-11 rounded-none px-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-w-14"
                  aria-label={`Remove one ${displayName}`}
                  onClick={onDecrement}
                >
                  <Minus className="size-4 sm:size-5" aria-hidden />
                </Button>
                <div className="flex min-w-0 flex-1 flex-col items-center justify-center px-1.5 text-primary-foreground sm:px-2">
                  <span className="text-base font-extrabold tabular-nums leading-none sm:text-lg">
                    {quantity}
                  </span>
                  <span className="text-[0.5625rem] font-semibold uppercase tracking-[0.1em] opacity-80 sm:text-[0.625rem] sm:tracking-[0.12em]">
                    in cart
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  className="h-full min-w-11 rounded-none px-0 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground sm:min-w-14"
                  aria-label={`Add one ${displayName}`}
                  onClick={onIncrement}
                >
                  <Plus className="size-4 sm:size-5" aria-hidden />
                </Button>
              </div>
            ) : (
              <AddToCartButton
                outletCode={outletCode}
                outletName={outletName}
                menuItemId={menuItemId}
                preOrderSlotId={preOrderSlotId}
                preOrderSlotItemId={preOrderSlotItemId}
                name={displayName}
                priceMinor={displayPriceMinor}
                currency={displayCurrency}
                kitchenId={kitchenId}
                kitchenName={kitchenName}
                cartMode={cartMode}
                size="lg"
                showIcon={false}
                label={
                  <>
                    <span className="sm:hidden">Add to cart</span>
                    <span className="hidden sm:inline">{`Add · ${priceLabel}`}</span>
                  </>
                }
                className={cn(
                  "h-12 w-full min-w-0 rounded-xl text-sm font-extrabold tracking-tight shadow-md sm:h-14 sm:rounded-2xl sm:text-base",
                  "bg-primary text-primary-foreground hover:bg-primary/92",
                )}
              />
            )}
          </div>

          <div className="hidden shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground md:flex">
            <Truck className="size-4 text-primary" aria-hidden />
            <span>Cooked fresh to order</span>
          </div>
        </div>
      </div>
    </div>
  );
}
