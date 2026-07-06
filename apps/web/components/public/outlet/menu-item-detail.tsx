"use client";

import { Star } from "lucide-react";

import {
  MenuItemDetailPanel,
  menuItemDetailSheetClassName,
  menuItemDetailSheetOverlayClassName,
} from "@/components/public/menu-item-detail-panel";
import { useCartStore } from "@/stores/cart";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { DEFAULT_CART_MODE, cartModesMatch } from "@/lib/cart-mode";

import type { EnrichedMenuItem } from "./types";

type MenuItemDetailProps = {
  item: EnrichedMenuItem | null;
  locale: string;
  open: boolean;
  outletCode: string;
  outletName: string;
  onOpenChange: (open: boolean) => void;
};

export function MenuItemDetail({
  item,
  locale,
  open,
  outletCode,
  outletName,
  onOpenChange,
}: MenuItemDetailProps) {
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const cartOutletCode = useCartStore((s) => s.outletCode);
  const currentMode = useCartStore((s) => s.mode);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const updateItemNote = useCartStore((s) => s.updateItemNote);

  const cartItem =
    item &&
    cartOutletCode === outletCode &&
    cartModesMatch(currentMode, DEFAULT_CART_MODE)
      ? items.find((entry) => entry.menuItemId === item.id)
      : undefined;

  const quantity = cartItem?.quantity ?? 0;
  const cartItemNote = cartItem?.note ?? null;

  function handleAddToCart({
    quantity: nextQuantity,
    note,
  }: {
    quantity: number;
    note: string | null;
  }) {
    if (!item) return;

    if (quantity === 0) {
      addItem(outletCode, outletName, DEFAULT_CART_MODE, {
        menuItemId: item.id,
        name: item.name,
        priceMinor: item.priceMinor,
        currency: item.currency,
        kitchenId: item.kitchen.id,
        kitchenName: item.kitchen.name,
        note,
        quantity: nextQuantity,
      });
      return;
    }

    updateQuantity(item.id, nextQuantity);
    updateItemNote(item.id, note);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        overlayClassName={menuItemDetailSheetOverlayClassName}
        className={menuItemDetailSheetClassName}
      >
        {item ? (
          <MenuItemDetailPanel
            displayName={item.name}
            displayDescription={
              item.description ??
              "Cooked to order and sent out fresh from the kitchen."
            }
            displayImage={item.imageUrl ?? null}
            displayPriceMinor={item.priceMinor}
            displayCurrency={item.currency}
            displayFoodType={item.diet === "veg" ? "veg" : "non_veg"}
            displayTags={
              item.isPopular
                ? ["Popular pick"]
                : item.spicyLevel >= 2
                  ? ["Spicy"]
                  : []
            }
            displayCategoryName={item.category.name}
            kitchenName={item.kitchen.name}
            locale={locale}
            quantity={quantity}
            cartItemNote={cartItemNote}
            onAddToCart={handleAddToCart}
            onClose={() => onOpenChange(false)}
            meta={
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Star className="size-3.5 fill-primary text-primary" />
                  {item.rating}
                </span>
                <span>{item.prepMinutes} min prep</span>
                <span>Spice {item.spicyLevel}/3</span>
              </div>
            }
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
