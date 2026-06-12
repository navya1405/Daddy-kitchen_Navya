import type { PublicQuickMode } from "@/lib/public-quick-mode";

export type CartOrderTiming = "instant" | "pre_order";
export type CartFulfillmentType = "delivery" | "pickup";
export type CartPreOrderMode = "advance" | "pay_later";

export type CartMode = {
  orderTiming: CartOrderTiming;
  fulfillmentType: CartFulfillmentType;
  date?: string | null;
  slot?: string | null;
  preOrderMode?: CartPreOrderMode | null;
};

export const DEFAULT_CART_MODE: CartMode = {
  orderTiming: "instant",
  fulfillmentType: "delivery",
};

export function normalizeCartMode(mode: CartMode | null | undefined): CartMode {
  if (!mode) return DEFAULT_CART_MODE;
  return {
    orderTiming: mode.orderTiming,
    fulfillmentType: mode.fulfillmentType,
    date: mode.date ?? null,
    slot: mode.slot ?? null,
    preOrderMode: mode.preOrderMode ?? null,
  };
}

export function cartModeFromQuickMode(
  quickMode: PublicQuickMode,
  options: {
    date?: string | null;
    slot?: string | null;
    preOrderMode?: CartPreOrderMode | null;
  } = {},
): CartMode {
  if (quickMode === "take-away") {
    return { orderTiming: "instant", fulfillmentType: "pickup" };
  }

  if (quickMode === "pre-order") {
    return {
      orderTiming: "pre_order",
      fulfillmentType: "delivery",
      date: options.date ?? null,
      slot: options.slot ?? null,
      preOrderMode: options.preOrderMode ?? null,
    };
  }

  return DEFAULT_CART_MODE;
}

export function cartModeFromCatalogOptions(options: {
  orderTiming?: CartOrderTiming;
  fulfillmentType?: CartFulfillmentType | "walk_in";
  date?: string | null;
  slot?: string | null;
  preOrderMode?: CartPreOrderMode | null;
}): CartMode {
  if (options.orderTiming === "pre_order") {
    return {
      orderTiming: "pre_order",
      fulfillmentType: "delivery",
      date: options.date ?? null,
      slot: options.slot ?? null,
      preOrderMode: options.preOrderMode ?? null,
    };
  }

  return {
    orderTiming: "instant",
    fulfillmentType:
      options.fulfillmentType === "pickup" ? "pickup" : "delivery",
  };
}

export function cartModeToQuickMode(
  mode: CartMode | null | undefined,
): PublicQuickMode {
  const normalized = normalizeCartMode(mode);
  if (normalized.orderTiming === "pre_order") return "pre-order";
  return normalized.fulfillmentType === "pickup" ? "take-away" : "delivery";
}

export function cartModesMatch(
  a: CartMode | null | undefined,
  b: CartMode | null | undefined,
): boolean {
  const left = normalizeCartMode(a);
  const right = normalizeCartMode(b);

  if (
    left.orderTiming !== right.orderTiming ||
    left.fulfillmentType !== right.fulfillmentType
  ) {
    return false;
  }

  if (left.orderTiming !== "pre_order") return true;
  return (
    (left.date ?? null) === (right.date ?? null) &&
    (left.slot ?? null) === (right.slot ?? null) &&
    (left.preOrderMode ?? null) === (right.preOrderMode ?? null)
  );
}

export function cartModeLabel(mode: CartMode | null | undefined): string {
  const normalized = normalizeCartMode(mode);
  if (normalized.orderTiming === "pre_order") return "preorder";
  return normalized.fulfillmentType === "pickup" ? "takeaway" : "delivery";
}

export function cartModeDisplayLabel(
  mode: CartMode | null | undefined,
): string {
  const normalized = normalizeCartMode(mode);
  const label = cartModeLabel(normalized);
  if (normalized.orderTiming === "pre_order") {
    return normalized.preOrderMode === "pay_later"
      ? "Preorder · Pay later"
      : normalized.preOrderMode === "advance"
        ? "Preorder · Advance"
        : "Preorder";
  }
  if (label === "preorder") return "Preorder";
  if (label === "takeaway") return "Takeaway";
  return "Delivery";
}

export function cartModeBadgeClass(mode: CartMode | null | undefined): string {
  const label = cartModeLabel(mode);
  if (label === "preorder") {
    return "border-violet-200 bg-violet-100 text-violet-800";
  }
  if (label === "takeaway") {
    return "border-sky-200 bg-sky-100 text-sky-800";
  }
  return "border-emerald-200 bg-emerald-100 text-emerald-800";
}
