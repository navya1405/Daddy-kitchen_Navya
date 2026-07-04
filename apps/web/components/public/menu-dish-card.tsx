"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import Image from "next/image";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import { MenuItemDetailSheet } from "@/components/public/menu-item-detail-sheet";
import type { CartMode } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { getMenuItemAnchor } from "@/lib/public-menu-links";
import { cn } from "@/lib/utils";
import type { Kitchen, MenuCategory, MenuItem } from "@/lib/public-api";

function dietaryForItem(item: MenuItem): "veg" | "non_veg" {
  if (item.foodType === "non-veg" || item.foodType === "egg") return "non_veg";
  if (item.foodType === "veg") return "veg";
  const t = item.name.toLowerCase();
  if (/chicken|mutton|fish|lamb|beef|prawn|shrimp|egg|bbq\s*chicken/.test(t)) {
    return "non_veg";
  }
  return "veg";
}

/**
 * FSSAI-style veg / non-veg mark (square frame + inner shape), aligned with
 * common food-app treatment (Swiggy / Zomato): crisp SVG, no soft tints.
 */
function DietaryBadge({ kind }: { kind: "veg" | "non_veg" }) {
  const box = "size-[18px] shrink-0 sm:size-5";
  if (kind === "veg") {
    return (
      <svg
        className={box}
        viewBox="0 0 20 20"
        fill="none"
        role="img"
        aria-label="Vegetarian"
      >
        <rect
          x="1.25"
          y="1.25"
          width="17.5"
          height="17.5"
          rx="0.75"
          fill="#fff"
          stroke="#3D9A36"
          strokeWidth="1.5"
          vectorEffect="nonScalingStroke"
        />
        <circle cx="10" cy="10" r="4" fill="#3D9A36" />
      </svg>
    );
  }
  return (
    <svg
      className={box}
      viewBox="0 0 20 20"
      fill="none"
      role="img"
      aria-label="Non-vegetarian"
    >
      <rect
        x="1.25"
        y="1.25"
        width="17.5"
        height="17.5"
        rx="0.75"
        fill="#fff"
        stroke="#A05A4A"
        strokeWidth="1.5"
        vectorEffect="nonScalingStroke"
      />
      {/* Equilateral triangle, point up, centred with even padding */}
      <path d="M10 5.35L14.65 13.4H5.35L10 5.35Z" fill="#A05A4A" />
    </svg>
  );
}

function DishDescription({ text }: { text: string | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;
  /** Past ~2–3 lines of body copy: show extra lines, then clamp + “more”. */
  const long = text.length > 100;

  return (
    <div className="mt-2 text-sm leading-relaxed text-muted-foreground [&_button]:ml-0.5">
      <span
        className={cn(
          "block text-pretty",
          !expanded && long && "line-clamp-4 sm:line-clamp-5",
        )}
      >
        {text}
      </span>
      {long && !expanded ? (
        <>
          {" "}
          <button
            type="button"
            className="inline font-bold text-foreground underline-offset-2 hover:underline"
            onClick={() => setExpanded(true)}
          >
            more
          </button>
        </>
      ) : null}
      {long && expanded ? (
        <>
          {" "}
          <button
            type="button"
            className="inline font-bold text-foreground underline-offset-2 hover:underline"
            onClick={() => setExpanded(false)}
          >
            less
          </button>
        </>
      ) : null}
    </div>
  );
}

function findSelectedPreOrderSlotItem(item: MenuItem, cartMode: CartMode) {
  if (
    cartMode.orderTiming !== "pre_order" ||
    !cartMode.slot ||
    !cartMode.preOrderMode
  ) {
    return null;
  }

  return (
    item.preOrderSlots?.find(
      (slot) =>
        slot.code === cartMode.slot &&
        (slot.mode === cartMode.preOrderMode || slot.mode === "both"),
    ) ?? null
  );
}

export type MenuDishCardProps = {
  item: MenuItem;
  locale: string;
  outletCode: string;
  outletName: string;
  kitchen: Kitchen;
  category: MenuCategory;
  cartMode: CartMode;
  meta?: ReactNode;
};

export function MenuDishCard({
  item,
  locale,
  outletCode,
  outletName,
  kitchen,
  category,
  cartMode,
  meta,
}: MenuDishCardProps) {
  const diet = dietaryForItem(item);
  const priceLabel = formatMoney(item.priceMinor, item.currency, locale);
  const [detailOpen, setDetailOpen] = useState(false);
  const selectedPreOrderSlotItem = findSelectedPreOrderSlotItem(item, cartMode);
  const unavailable = !item.isAvailable;

  return (
    <>
      <article
        id={getMenuItemAnchor(kitchen.slug, item.slug)}
        aria-disabled={unavailable || undefined}
        className={cn(
          "scroll-mt-24 flex gap-4 rounded-xl border border-border/80 bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:gap-5 sm:p-5",
          unavailable && "opacity-60",
        )}
      >
        <button
          type="button"
          onClick={() => setDetailOpen(true)}
          className="min-w-0 flex-1 self-start pr-0.5 text-left"
        >
          <div className="flex flex-col items-stretch">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <DietaryBadge kind={diet} />
              <span
                className="inline-flex max-w-full items-center rounded-full border border-primary-200 bg-primary-50 px-2 py-0.5 text-[0.65rem] font-extrabold uppercase tracking-[0.08em] text-primary-900"
                title={`Category · ${category.name}`}
              >
                <span className="truncate">{category.name}</span>
              </span>
            </div>
            <h3 className="text-[1.0625rem] font-extrabold leading-[1.2] tracking-[-0.03em] text-foreground sm:text-lg">
              {item.name}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <p className="text-base font-semibold tabular-nums tracking-tight text-primary">
                {priceLabel}
              </p>
              {item.offerLabel && !unavailable ? (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wide text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  {item.offerLabel}
                </span>
              ) : null}
              {unavailable ? (
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[0.6875rem] font-extrabold uppercase tracking-wide text-muted-foreground ring-1 ring-inset ring-border">
                  Currently unavailable
                </span>
              ) : null}
            </div>
            <DishDescription text={item.description} />
            {meta ? (
              <div className="mt-2.5 text-xs font-medium text-muted-foreground">
                {meta}
              </div>
            ) : null}
          </div>
        </button>

        <div className="flex w-[148px] shrink-0 flex-col items-stretch sm:w-[168px]">
          {/* Spacer reserves room for half the button below the image; inner relative aligns bottom-0 to image. */}
          <div className="w-full pb-6 sm:pb-7">
            <div className="relative w-full">
              <button
                type="button"
                onClick={() => setDetailOpen(true)}
                className="aspect-[5/4] w-full overflow-hidden rounded-xl bg-muted ring-1 ring-black/[0.06] sm:aspect-[4/3]"
              >
                <Image
                  src={item.imageUrl}
                  alt=""
                  width={336}
                  height={252}
                  loading="lazy"
                  sizes="(max-width: 640px) 148px, 168px"
                  className="size-full object-cover"
                />
              </button>
              <div className="absolute bottom-0 left-1/2 z-[2] w-[calc(100%-0.75rem)] max-w-[9.5rem] -translate-x-1/2 translate-y-1/2 sm:max-w-[10.5rem]">
                <AddToCartButton
                  outletCode={outletCode}
                  outletName={outletName}
                  menuItemId={item.id}
                  preOrderSlotId={selectedPreOrderSlotItem?.slotId ?? null}
                  preOrderSlotItemId={selectedPreOrderSlotItem?.id ?? null}
                  name={item.name}
                  priceMinor={item.priceMinor}
                  currency={item.currency}
                  kitchenId={kitchen.id}
                  kitchenName={kitchen.name}
                  cartMode={cartMode}
                  unavailable={unavailable}
                  variant="outline"
                  size="lg"
                  label="ADD"
                  showIcon={false}
                  className={cn(
                    "w-full rounded-lg border-border bg-card px-0 text-[0.8125rem] font-bold uppercase tracking-wide shadow-sm",
                    "text-emerald-700 hover:border-border hover:bg-card hover:text-emerald-800",
                  )}
                />
              </div>
            </div>
          </div>
        </div>
      </article>

      <MenuItemDetailSheet
        open={detailOpen}
        onOpenChange={setDetailOpen}
        outletCode={outletCode}
        outletName={outletName}
        kitchen={{ id: kitchen.id, name: kitchen.name }}
        item={item}
        category={{ name: category.name }}
        locale={locale}
        cartMode={cartMode}
        preOrderSlotId={selectedPreOrderSlotItem?.slotId ?? null}
        preOrderSlotItemId={selectedPreOrderSlotItem?.id ?? null}
      />
    </>
  );
}
