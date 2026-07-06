"use client";

import { usePublicMenuItem } from "@/hooks/use-public-catalog";
import { cartModesMatch, type CartMode } from "@/lib/cart-mode";
import { useCartStore } from "@/stores/cart";
import { Drawer, DrawerContent } from "@/components/ui/drawer";
import { MenuItemDetailPanel } from "@/components/public/menu-item-detail-panel";
import {
  menuItemDetailDrawerClassName,
  menuItemDetailDrawerOverlayClassName,
} from "@/lib/public-dock-layout";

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
  const updateItemNote = useCartStore((s) => s.updateItemNote);

  const detailQuery = usePublicMenuItem({
    outletCode,
    kitchenId: item ? kitchen.id : null,
    slug: item?.slug ?? null,
    enabled: open,
  });

  const cartItem =
    item &&
    cartOutletCode === outletCode &&
    cartModesMatch(currentMode, cartMode)
      ? items.find((entry) => entry.menuItemId === item.id)
      : undefined;

  const quantity = cartItem?.quantity ?? 0;
  const cartItemNote = cartItem?.note ?? null;

  const detail = detailQuery.data;
  const displayName = detail?.name ?? item?.name ?? "";
  const displayDescription =
    detail?.description ??
    item?.description ??
    "Cooked to order and sent out fresh.";
  const displayImage = detail?.imageUrl ?? item?.imageUrl ?? null;
  const displayPriceMinor = detail?.priceMinor ?? item?.priceMinor ?? 0;
  const displayCurrency = detail?.currencyCode ?? item?.currency ?? "INR";
  const displayFoodType = detail?.foodType ?? item?.foodType;
  const displayTags = detail?.dietaryTags ?? item?.dietaryTags ?? [];
  const displayCategoryName = detail?.categoryName ?? category.name;
  // Prefer the freshly fetched detail; fall back to the list item's flag.
  const unavailable = detail
    ? !detail.isAvailable
    : item?.isAvailable === false;
  const allergens = detail?.allergens ?? [];

  function handleAddToCart({
    quantity: nextQuantity,
    note,
  }: {
    quantity: number;
    note: string | null;
  }) {
    if (!item) return;

    if (quantity === 0) {
      addItem(outletCode, outletName, cartMode, {
        menuItemId: item.id,
        preOrderSlotId,
        preOrderSlotItemId,
        name: displayName,
        priceMinor: displayPriceMinor,
        currency: displayCurrency,
        kitchenId: kitchen.id,
        kitchenName: kitchen.name,
        note,
        quantity: nextQuantity,
      });
      return;
    }

    updateQuantity(item.id, nextQuantity);
    updateItemNote(item.id, note);
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        overlayClassName={menuItemDetailDrawerOverlayClassName}
        className={menuItemDetailDrawerClassName}
      >
        {item ? (
          <MenuItemDetailPanel
            displayName={displayName}
            displayDescription={displayDescription}
            displayImage={displayImage}
            displayPriceMinor={displayPriceMinor}
            displayCurrency={displayCurrency}
            displayFoodType={displayFoodType}
            displayTags={displayTags}
            displayCategoryName={displayCategoryName}
            kitchenName={kitchen.name}
            offerLabel={item.offerLabel}
            allergens={allergens}
            locale={locale}
            isLoading={detailQuery.isPending}
            loadError={detailQuery.isError}
            unavailable={unavailable}
            quantity={quantity}
            cartItemNote={cartItemNote}
            onAddToCart={handleAddToCart}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}
