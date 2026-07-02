"use client";

import { usePublicMenuItem } from "@/hooks/use-public-catalog";
import { cartModesMatch, type CartMode } from "@/lib/cart-mode";
import { useCartStore } from "@/stores/cart";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { MenuItemDetailPanel, menuItemDetailSheetClassName, menuItemDetailSheetOverlayClassName } from "@/components/public/menu-item-detail-panel";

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
  const displayImage = detail?.imageUrl ?? item?.imageUrl ?? null;
  const displayPriceMinor = detail?.priceMinor ?? item?.priceMinor ?? 0;
  const displayCurrency = detail?.currencyCode ?? item?.currency ?? "INR";
  const displayFoodType = detail?.foodType ?? item?.foodType;
  const displayTags = detail?.dietaryTags ?? item?.dietaryTags ?? [];
  const displayCategoryName = detail?.categoryName ?? category.name;
  const allergens = detail?.allergens ?? [];

  function addOne() {
    if (!item) return;
    addItem(outletCode, outletName, cartMode, {
      menuItemId: item.id,
      preOrderSlotId,
      preOrderSlotItemId,
      name: displayName,
      priceMinor: displayPriceMinor,
      currency: displayCurrency,
      kitchenId: kitchen.id,
      kitchenName: kitchen.name,
    });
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
            quantity={quantity}
            outletCode={outletCode}
            outletName={outletName}
            menuItemId={item.id}
            preOrderSlotId={preOrderSlotId}
            preOrderSlotItemId={preOrderSlotItemId}
            kitchenId={kitchen.id}
            cartMode={cartMode}
            onDecrement={() => updateQuantity(item.id, quantity - 1)}
            onIncrement={addOne}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
