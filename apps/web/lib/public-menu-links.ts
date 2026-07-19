import {
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { cartModeToQuickMode, type CartMode } from "@/lib/cart-mode";

type PublicCatalogModeParams = {
  orderTiming?: "instant" | "pre_order";
  fulfillmentType?: "delivery" | "pickup" | "walk_in";
  date?: string | null;
  slot?: string | null;
  preOrderMode?: "advance" | "pay_later" | null;
};

export function buildPublicModeQuery(
  quickMode: PublicQuickMode,
  catalogOptions: PublicCatalogModeParams = {},
): string {
  const params = new URLSearchParams();
  if (quickMode !== "delivery") {
    params.set("mode", publicQuickModeToUrlMode(quickMode));
  }
  if (catalogOptions.orderTiming === "pre_order") {
    if (catalogOptions.date) params.set("date", catalogOptions.date);
    if (catalogOptions.slot) params.set("slot", catalogOptions.slot);
    params.set("preOrderMode", catalogOptions.preOrderMode ?? "advance");
  }
  return params.toString();
}

export function buildPublicModeQueryFromCartMode(
  cartMode: CartMode | null | undefined,
): string {
  if (!cartMode) return "";
  return buildPublicModeQuery(cartModeToQuickMode(cartMode), cartMode);
}

export function slugifyMenuAnchor(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function getMenuItemAnchor(kitchenSlug: string, itemSlug: string) {
  return `kitchen-${slugifyMenuAnchor(kitchenSlug)}-item-${slugifyMenuAnchor(itemSlug)}`;
}

export function resolveMenuItemHref(
  outletCode: string,
  kitchenSlug: string,
  itemSlug: string,
  modeQuery = "",
): string {
  const qs = modeQuery ? `?${modeQuery}` : "";
  const anchor = getMenuItemAnchor(kitchenSlug, itemSlug);
  return `/outlets/${encodeURIComponent(outletCode)}/kitchens/${encodeURIComponent(kitchenSlug)}${qs}#${anchor}`;
}
