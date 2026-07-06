"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CircleHelp,
  Flame,
  Minus,
  Plus,
  TrendingUp,
  X,
} from "lucide-react";

import { MenuItemDetailSkeleton } from "@/components/public/menu-item-detail-skeleton";
import { Button } from "@/components/ui/button";
import {
  SheetClose,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  DietaryBadge,
  normalizeDietaryKind,
} from "@/components/shared/dietary-badge";
import { formatMoney } from "@/lib/money";
import {
  menuItemDetailSheetClassName,
  menuItemDetailSheetOverlayClassName,
} from "@/lib/public-dock-layout";
import { useAddTapFeedback } from "@/lib/add-tap-feedback";
import { cn } from "@/lib/utils";

export {
  menuItemDetailSheetClassName,
  menuItemDetailSheetOverlayClassName,
};

const COOKING_REQUEST_MAX = 100;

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
  unavailable?: boolean;
  quantity: number;
  cartItemNote?: string | null;
  onAddToCart: (input: {
    quantity: number;
    note: string | null;
  }) => void;
  onClose?: () => void;
  meta?: ReactNode;
};

function isSpicyTag(tag: string) {
  return /spicy|hot|chilli|chili/i.test(tag);
}

function BottomActionBar({
  quantity,
  priceLabel,
  lineTotalLabel,
  displayName,
  onQuantityChange,
  onAdd,
}: {
  quantity: number;
  priceLabel: string;
  lineTotalLabel: string;
  displayName: string;
  onQuantityChange: (next: number) => void;
  onAdd: () => void;
}) {
  const addTap = useAddTapFeedback(320);

  return (
    <div className="shrink-0 border-t border-border bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
      <div className="flex items-center gap-3">
        <div className="flex h-12 shrink-0 items-stretch overflow-hidden rounded-xl border-2 border-primary bg-card">
          <Button
            type="button"
            variant="ghost"
            className="h-full min-w-11 rounded-none px-0 text-primary hover:bg-primary/5 hover:text-primary"
            aria-label={`Decrease ${displayName} quantity`}
            onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
            disabled={quantity <= 1}
          >
            <Minus className="size-4 stroke-[2.5]" aria-hidden />
          </Button>
          <span className="flex min-w-[2.25rem] items-center justify-center border-x border-primary/20 text-base font-bold tabular-nums text-foreground">
            {quantity}
          </span>
          <Button
            type="button"
            variant="ghost"
            className="h-full min-w-11 rounded-none px-0 text-primary hover:bg-primary/5 hover:text-primary"
            aria-label={`Increase ${displayName} quantity`}
            onClick={() => onQuantityChange(quantity + 1)}
          >
            <Plus className="size-4 stroke-[2.5]" aria-hidden />
          </Button>
        </div>

        <Button
          type="button"
          className={cn(
            "h-12 min-w-0 flex-1 rounded-xl bg-primary px-4 text-[0.9375rem] font-bold text-primary-foreground shadow-sm",
            "hover:bg-primary/90 active:scale-[0.99]",
          )}
          aria-label={`Add ${quantity} ${displayName} to cart`}
          onClick={() => {
            addTap.trigger();
            onAdd();
          }}
          {...addTap.tapProps}
        >
          Add item · {lineTotalLabel || priceLabel}
        </Button>
      </div>
    </div>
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
  unavailable = false,
  quantity,
  cartItemNote = null,
  onAddToCart,
  onClose,
  meta,
}: MenuItemDetailPanelProps) {
  const priceLabel = formatMoney(displayPriceMinor, displayCurrency, locale);
  const dietaryKind = normalizeDietaryKind(displayFoodType);
  const spicyTags = displayTags.filter(isSpicyTag);
  const otherTags = displayTags.filter((tag) => !isSpicyTag(tag));
  const showReorderTag = Boolean(offerLabel) || otherTags.length > 0;

  const [localQty, setLocalQty] = useState(Math.max(quantity, 1));
  const [cookingRequest, setCookingRequest] = useState(cartItemNote ?? "");

  useEffect(() => {
    setLocalQty(Math.max(quantity, 1));
    setCookingRequest(cartItemNote ?? "");
  }, [displayName, quantity, cartItemNote]);

  const lineTotalLabel = formatMoney(
    displayPriceMinor * localQty,
    displayCurrency,
    locale,
  );

  function handleAdd() {
    onAddToCart({
      quantity: localQty,
      note: cookingRequest.trim() || null,
    });
    onClose?.();
  }

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-card">
      <SheetTitle className="sr-only">{displayName}</SheetTitle>
      <SheetDescription className="sr-only">{displayDescription}</SheetDescription>

      <SheetClose asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="absolute right-3 top-3 z-20 size-9 rounded-full border-border bg-card shadow-sm hover:bg-muted sm:right-4 sm:top-4"
          aria-label="Close"
        >
          <X className="size-4" aria-hidden />
        </Button>
      </SheetClose>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="px-4 pb-4 pt-5 sm:px-5 sm:pb-5 sm:pt-6">
          <div className="w-full overflow-hidden rounded-2xl bg-muted ring-1 ring-black/[0.04] sm:rounded-xl">
            <div className="relative aspect-video w-full">
              {displayImage ? (
                <Image
                  src={displayImage}
                  alt=""
                  fill
                  priority
                  sizes="(max-width: 639px) 100vw, min(720px, 100vw)"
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

          <div className="mt-3 flex items-center gap-2.5">
            {dietaryKind ? (
              <DietaryBadge kind={dietaryKind} className="shrink-0" />
            ) : null}
            <h2 className="min-w-0 flex-1 text-[1.25rem] font-extrabold leading-[1.15] tracking-[-0.03em] text-foreground sm:text-[1.375rem]">
              {displayName}
            </h2>
          </div>

          {spicyTags.length > 0 ? (
            <div className="mt-2 flex items-center gap-1 text-sm font-semibold text-red-600">
              <Flame className="size-4 fill-red-500 text-red-500" aria-hidden />
              Spicy
            </div>
          ) : null}

          {showReorderTag ? (
            <div className="mt-2.5 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <TrendingUp className="size-4" aria-hidden />
              <span>{offerLabel ?? otherTags[0] ?? "Highly reordered"}</span>
            </div>
          ) : null}

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {displayDescription}
          </p>

          {meta ? (
            <div className="mt-3 text-xs font-medium text-muted-foreground">
              {meta}
            </div>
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
        </div>

        <section className="border-t border-border bg-muted/35 px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[0.9375rem] font-bold text-foreground">
              Add a cooking request{" "}
              <span className="font-medium text-muted-foreground">(optional)</span>
            </h3>
            <CircleHelp
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </div>

          <div className="relative mt-3">
            <Textarea
              value={cookingRequest}
              onChange={(event) =>
                setCookingRequest(
                  event.target.value.slice(0, COOKING_REQUEST_MAX),
                )
              }
              placeholder="e.g. Don't make it too spicy"
              rows={3}
              className="min-h-[5.5rem] resize-none rounded-xl border-border bg-card pr-12 text-sm shadow-none"
            />
            <span className="pointer-events-none absolute bottom-2.5 right-3 text-xs tabular-nums text-muted-foreground">
              {COOKING_REQUEST_MAX - cookingRequest.length}
            </span>
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            {displayCategoryName} · {kitchenName}
          </p>
        </section>
      </div>

      {unavailable ? (
        <div className="shrink-0 border-t border-border bg-card px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
          <Button
            type="button"
            variant="outline"
            disabled
            className="h-12 w-full rounded-xl text-[0.9375rem] font-bold shadow-none"
            aria-label={`${displayName} is currently unavailable`}
          >
            Currently unavailable
          </Button>
        </div>
      ) : (
        <BottomActionBar
          quantity={localQty}
          priceLabel={priceLabel}
          lineTotalLabel={lineTotalLabel}
          displayName={displayName}
          onQuantityChange={setLocalQty}
          onAdd={handleAdd}
        />
      )}
    </div>
  );
}
