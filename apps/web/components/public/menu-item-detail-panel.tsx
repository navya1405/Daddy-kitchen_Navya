"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Image from "next/image";
import { AlertCircle, Minus, Plus, X } from "lucide-react";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import {
  DietaryBadge,
  normalizeDietaryKind,
} from "@/components/shared/dietary-badge";
import { MenuItemDetailSkeleton } from "@/components/public/menu-item-detail-skeleton";
import { Button } from "@/components/ui/button";
import {
  SheetClose,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import type { CartMode } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import {
  menuItemDetailSheetClassName,
  menuItemDetailSheetOverlayClassName,
} from "@/lib/public-dock-layout";
import {
  ADD_TAP_BTN_LIGHT_CLASS,
  useAddTapFeedback,
} from "@/lib/add-tap-feedback";
import { cn } from "@/lib/utils";

export {
  menuItemDetailSheetClassName,
  menuItemDetailSheetOverlayClassName,
};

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

function DetailDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > 120;

  return (
    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
      <span
        className={cn(
          "text-pretty",
          !expanded && long && "line-clamp-4",
        )}
      >
        {text}
      </span>
      {long ? (
        <>
          {" "}
          <button
            type="button"
            className="font-semibold text-foreground underline-offset-2 hover:underline"
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? "less" : "more"}
          </button>
        </>
      ) : null}
    </p>
  );
}

function PurchaseRail({
  priceLabel,
  lineTotal,
  quantity,
  displayName,
  outletCode,
  outletName,
  menuItemId,
  preOrderSlotId,
  preOrderSlotItemId,
  displayPriceMinor,
  displayCurrency,
  kitchenId,
  kitchenName,
  cartMode,
  onDecrement,
  onIncrement,
}: {
  priceLabel: string;
  lineTotal: string | null;
  quantity: number;
  displayName: string;
  outletCode: string;
  outletName: string;
  menuItemId: string;
  preOrderSlotId: string | null;
  preOrderSlotItemId: string | null;
  displayPriceMinor: number;
  displayCurrency: string;
  kitchenId: string;
  kitchenName: string;
  cartMode: CartMode;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  const showTotal = quantity > 0 && lineTotal;
  const incrementTap = useAddTapFeedback(320);

  const handleIncrement = () => {
    incrementTap.trigger();
    onIncrement();
  };

  return (
    <aside
      className={cn(
        "sticky top-0 flex w-[9rem] shrink-0 flex-col self-start sm:w-[10rem]",
        "rounded-xl border border-border/70 bg-gradient-to-b from-muted/40 to-card p-2.5",
      )}
    >
      <div className="flex min-h-[3rem] flex-col items-center justify-center text-center">
        <span className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {showTotal ? "Total" : "Price"}
        </span>
        <p className="mt-1 text-lg font-bold tabular-nums leading-none tracking-tight text-primary">
          {showTotal ? lineTotal : priceLabel}
        </p>
        {quantity > 1 ? (
          <p className="mt-1 text-[0.6875rem] font-medium tabular-nums text-muted-foreground">
            {priceLabel} each
          </p>
        ) : null}
      </div>

      <div className="my-2 h-px w-full bg-border/70" aria-hidden />

      {quantity > 0 ? (
        <div className="flex h-9 w-full items-stretch overflow-hidden rounded-lg bg-emerald-600 text-white">
          <Button
            type="button"
            variant="ghost"
            className="h-full min-w-10 flex-1 rounded-none px-0 text-white hover:bg-white/15 hover:text-white"
            aria-label={`Remove one ${displayName}`}
            onClick={onDecrement}
          >
            <Minus className="size-4 stroke-[2.5]" aria-hidden />
          </Button>
          <span className="flex min-w-[1.75rem] items-center justify-center border-x border-white/15 text-sm font-bold tabular-nums">
            {quantity}
          </span>
          <Button
            type="button"
            variant="ghost"
            className={cn(
              "h-full min-w-10 flex-1 rounded-none px-0 text-white hover:bg-white/15 hover:text-white",
              ADD_TAP_BTN_LIGHT_CLASS,
            )}
            aria-label={`Add one ${displayName}`}
            onClick={handleIncrement}
            {...incrementTap.tapProps}
          >
            <Plus className="size-4 stroke-[2.5]" aria-hidden />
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
          variant="outline"
          size="lg"
          showIcon={false}
          label="ADD"
          className={cn(
            "h-9 w-full rounded-lg border-2 border-emerald-600 bg-card px-0",
            "text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-emerald-700",
            "transition-colors hover:border-emerald-700 hover:bg-emerald-50 hover:text-emerald-800",
            "active:scale-[0.98]",
          )}
        />
      )}
    </aside>
  );
}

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
  const lineTotal =
    quantity > 0
      ? formatMoney(displayPriceMinor * quantity, displayCurrency, locale)
      : null;

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card">
      <SheetTitle className="sr-only">{displayName}</SheetTitle>
      <SheetDescription className="sr-only">{displayDescription}</SheetDescription>

      <SheetClose asChild>
        <Button
          type="button"
          variant="secondary"
          size="icon-sm"
          className="absolute right-3 top-3 z-10 size-8 rounded-full border-0 bg-card/95 shadow-md backdrop-blur-sm hover:bg-card sm:right-4 sm:top-4"
          aria-label="Close"
        >
          <X className="size-4" aria-hidden />
        </Button>
      </SheetClose>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* Wide hero image */}
        <div className="relative w-full shrink-0 overflow-hidden rounded-t-2xl bg-muted">
          <div className="relative aspect-[16/10] max-h-[min(44vh,280px)] w-full sm:max-h-[min(48vh,320px)]">
            {displayImage ? (
              <Image
                src={displayImage}
                alt=""
                fill
                priority
                sizes="(max-width: 640px) calc(100vw - 1.5rem), (max-width: 1152px) calc(100vw - 2rem), 1152px"
                className="object-cover"
              />
            ) : (
              <div
                className="absolute inset-0 bg-gradient-to-br from-muted via-background to-primary/5"
                aria-hidden
              />
            )}
          </div>
        </div>

        <div className="flex gap-3.5 p-4 sm:gap-5 sm:p-5">
          {/* Left — item info */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {dietaryKind ? <DietaryBadge kind={dietaryKind} /> : null}
              <span
                className="inline-flex max-w-full items-center rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[0.65rem] font-extrabold uppercase tracking-[0.08em] text-primary-900"
                title={`Category · ${displayCategoryName}`}
              >
                <span className="truncate">{displayCategoryName}</span>
              </span>
            </div>

            <h2 className="mt-2 text-[1.0625rem] font-extrabold leading-[1.2] tracking-[-0.03em] text-foreground sm:text-lg">
              {displayName}
            </h2>

            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {kitchenName}
            </p>

            {offerLabel ? (
              <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                {offerLabel}
              </span>
            ) : null}

            <DetailDescription text={displayDescription} />

            {displayTags.length > 0 ? (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {displayTags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-md bg-muted px-2 py-0.5 text-[0.6875rem] font-medium text-foreground/75"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            ) : null}

            {isLoading ? (
              <div className="mt-4">
                <MenuItemDetailSkeleton compact />
              </div>
            ) : null}

            {loadError ? (
              <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
                <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                Could not load full details — showing menu info.
              </p>
            ) : null}

            {allergens.length > 0 ? (
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground/80">Allergens</span>
                {" · "}
                {allergens.join(", ")}
              </p>
            ) : null}

            {meta ? (
              <div className="mt-4 border-t border-dashed border-border pt-3 text-xs text-muted-foreground">
                {meta}
              </div>
            ) : null}
          </div>

          <PurchaseRail
            priceLabel={priceLabel}
            lineTotal={lineTotal}
            quantity={quantity}
            displayName={displayName}
            outletCode={outletCode}
            outletName={outletName}
            menuItemId={menuItemId}
            preOrderSlotId={preOrderSlotId}
            preOrderSlotItemId={preOrderSlotItemId}
            displayPriceMinor={displayPriceMinor}
            displayCurrency={displayCurrency}
            kitchenId={kitchenId}
            kitchenName={kitchenName}
            cartMode={cartMode}
            onDecrement={onDecrement}
            onIncrement={onIncrement}
          />
        </div>
      </div>
    </div>
  );
}
