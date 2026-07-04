"use client";

import Image from "next/image";
import { Flame, Leaf, Minus, Plus, Sparkles, X } from "lucide-react";

import { MenuItemDetailSkeleton } from "@/components/public/menu-item-detail-skeleton";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import { usePublicMenuItem } from "@/hooks/use-public-catalog";
import { cartModesMatch, type CartMode } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { useCartStore } from "@/stores/cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type MenuItemDetailSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  outletCode: string;
  outletName: string;
  kitchen: {
    id: string;
    name: string;
  };
  item: {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    imageUrl: string;
    priceMinor: number;
    currency: string;
    isAvailable?: boolean;
    foodType?: "veg" | "non-veg" | "egg";
    dietaryTags?: string[];
    offerLabel?: string;
  } | null;
  category: {
    name: string;
  };
  locale: string;
  cartMode: CartMode;
  preOrderSlotId?: string | null;
  preOrderSlotItemId?: string | null;
};

export function MenuItemDetailSheet({
  open,
  onOpenChange,
  outletCode,
  outletName,
  kitchen,
  item,
  category,
  locale,
  cartMode,
  preOrderSlotId = null,
  preOrderSlotItemId = null,
}: MenuItemDetailSheetProps) {
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const cartOutletCode = useCartStore((s) => s.outletCode);
  const currentMode = useCartStore((s) => s.mode);
  const updateQuantity = useCartStore((s) => s.updateQuantity);

  const detailQuery = usePublicMenuItem({
    outletCode,
    kitchenId: item ? kitchen.id : null,
    slug: item?.slug ?? null,
    enabled: open,
  });

  const quantity =
    item &&
    cartOutletCode === outletCode &&
    cartModesMatch(currentMode, cartMode)
      ? (items.find((cartItem) => cartItem.menuItemId === item.id)?.quantity ??
        0)
      : 0;

  const detail = detailQuery.data;
  const displayName = detail?.name ?? item?.name ?? "";
  const displayDescription =
    detail?.description ??
    item?.description ??
    "Cooked to order and sent out fresh.";
  const displayImage = detail?.imageUrl ?? item?.imageUrl ?? "";
  const displayPriceMinor = detail?.priceMinor ?? item?.priceMinor ?? 0;
  const displayCurrency = detail?.currencyCode ?? item?.currency ?? "INR";
  const displayFoodType = detail?.foodType ?? item?.foodType;
  const displayTags = detail?.dietaryTags ?? item?.dietaryTags ?? [];
  const displayCategoryName = detail?.categoryName ?? category.name;
  // Prefer the freshly fetched detail; fall back to the list item's flag.
  const unavailable = detail
    ? !detail.isAvailable
    : item?.isAvailable === false;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="z-[200001] max-h-[90vh] w-full rounded-t-[2rem] border-x border-t border-border bg-background p-0 sm:mx-auto sm:max-w-3xl"
        overlayClassName="z-[200000]"
        showCloseButton={false}
      >
        {item ? (
          <>
            {/* Drag handle */}
            <div className="flex justify-center pb-1 pt-3">
              <div className="h-1.5 w-12 rounded-full bg-muted-foreground/25" />
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto">
              {/* Hero image */}
              <div className="relative aspect-[16/7] overflow-hidden bg-muted">
                {displayImage ? (
                  <Image
                    src={displayImage}
                    alt={displayName}
                    fill
                    sizes="(max-width: 768px) 100vw, 768px"
                    className="object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />

                {/* Category badges — bottom of image */}
                <div className="absolute inset-x-4 bottom-4 flex flex-wrap gap-2">
                  <Badge className="rounded-full bg-primary text-primary-foreground shadow-sm hover:bg-primary">
                    {kitchen.name}
                  </Badge>
                  <Badge
                    variant="outline"
                    className="rounded-full bg-background/90 shadow-sm"
                  >
                    {displayCategoryName}
                  </Badge>
                  {item.offerLabel ? (
                    <Badge className="rounded-full bg-emerald-600 text-white shadow-sm hover:bg-emerald-600">
                      {item.offerLabel}
                    </Badge>
                  ) : null}
                </div>

                {/* Close button — frosted, top-right of image */}
                <SheetClose asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute right-3 top-3 z-10 rounded-full bg-black/30 text-white backdrop-blur-sm hover:bg-black/45 hover:text-white"
                    aria-label="Close"
                  >
                    <X className="size-4" />
                  </Button>
                </SheetClose>
              </div>

              {/* Item header */}
              <SheetHeader className="gap-3 px-5 pb-0 pt-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  {displayFoodType ? (
                    <Badge variant="outline" className="rounded-full">
                      {displayFoodType === "veg" ? (
                        <Leaf className="mr-1 size-3 text-accent" />
                      ) : (
                        <Flame className="mr-1 size-3 text-primary" />
                      )}
                      {displayFoodType === "veg"
                        ? "Veg"
                        : displayFoodType === "contains_egg"
                          ? "Contains egg"
                          : "Non-veg"}
                    </Badge>
                  ) : null}
                  {displayTags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="rounded-full"
                    >
                      <Sparkles className="mr-1 size-3 text-primary" />
                      {tag}
                    </Badge>
                  ))}
                </div>
                <SheetTitle className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  {displayName}
                </SheetTitle>
                <SheetDescription className="text-sm leading-6 text-muted-foreground sm:text-base">
                  {displayDescription}
                </SheetDescription>
              </SheetHeader>

              {/* Price + quantity */}
              <div className="grid gap-5 px-5 pb-8 pt-5 sm:px-6 sm:pb-10">
                {detailQuery.isPending ? <MenuItemDetailSkeleton /> : null}

                {detailQuery.isError ? (
                  <p className="text-sm text-muted-foreground">
                    Showing basic details. Extra item info could not be loaded.
                  </p>
                ) : null}

                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Price
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight">
                      {formatMoney(displayPriceMinor, displayCurrency, locale)}
                    </p>
                  </div>

                  {unavailable ? (
                    <AddToCartButton
                      outletCode={outletCode}
                      outletName={outletName}
                      menuItemId={item.id}
                      preOrderSlotId={preOrderSlotId}
                      preOrderSlotItemId={preOrderSlotItemId}
                      name={displayName}
                      priceMinor={displayPriceMinor}
                      currency={displayCurrency}
                      kitchenId={kitchen.id}
                      kitchenName={kitchen.name}
                      cartMode={cartMode}
                      unavailable
                      size="lg"
                      className="rounded-full"
                    />
                  ) : quantity > 0 ? (
                    <div className="flex items-center gap-2 rounded-full border border-border bg-background p-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => updateQuantity(item.id, quantity - 1)}
                        className="rounded-full"
                        aria-label={`Remove one ${displayName}`}
                      >
                        <Minus />
                      </Button>
                      <span className="min-w-8 text-center text-base font-semibold">
                        {quantity}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                          addItem(outletCode, outletName, cartMode, {
                            menuItemId: item.id,
                            preOrderSlotId,
                            preOrderSlotItemId,
                            name: displayName,
                            priceMinor: displayPriceMinor,
                            currency: displayCurrency,
                            kitchenId: kitchen.id,
                            kitchenName: kitchen.name,
                          })
                        }
                        className="rounded-full"
                        aria-label={`Add one ${displayName}`}
                      >
                        <Plus />
                      </Button>
                    </div>
                  ) : (
                    <AddToCartButton
                      outletCode={outletCode}
                      outletName={outletName}
                      menuItemId={item.id}
                      preOrderSlotId={preOrderSlotId}
                      preOrderSlotItemId={preOrderSlotItemId}
                      name={displayName}
                      priceMinor={displayPriceMinor}
                      currency={displayCurrency}
                      kitchenId={kitchen.id}
                      kitchenName={kitchen.name}
                      cartMode={cartMode}
                      size="lg"
                      className="rounded-full"
                    />
                  )}
                </div>
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
