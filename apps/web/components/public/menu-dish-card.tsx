"use client";

import type { ReactNode } from "react";
import { useState } from "react";

import { AddToCartButton } from "@/components/public/add-to-cart-button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Kitchen, MenuItem } from "@/lib/public-api";

function dietaryForItem(item: MenuItem): "veg" | "non_veg" {
  const t = item.name.toLowerCase();
  if (
    /chicken|mutton|fish|lamb|beef|prawn|shrimp|egg|bbq\s*chicken/.test(t)
  ) {
    return "non_veg";
  }
  return "veg";
}

function DietaryBadge({ kind }: { kind: "veg" | "non_veg" }) {
  if (kind === "veg") {
    return (
      <div
        className="flex size-[22px] shrink-0 items-center justify-center rounded-md border border-emerald-300/70 bg-emerald-50/90"
        aria-label="Vegetarian"
      >
        <div className="size-2 rounded-full bg-emerald-500 ring-1 ring-emerald-300/40" />
      </div>
    );
  }
  return (
    <div
      className="flex size-[22px] shrink-0 items-center justify-center rounded-md border border-rose-300/70 bg-rose-50/90"
      aria-label="Non-vegetarian"
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 10 10"
        className="text-rose-500"
        aria-hidden
      >
        <polygon points="5,1.5 8.5,8.5 1.5,8.5" fill="currentColor" />
      </svg>
    </div>
  );
}

function DishDescription({ text }: { text: string | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!text) return null;
  const long = text.length > 64;

  return (
    <div className="mt-2 text-[13px] leading-[1.5] text-muted-foreground">
      <span
        className={cn("block", !expanded && "line-clamp-2 min-h-[3em]")}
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

export type MenuDishCardProps = {
  item: MenuItem;
  locale: string;
  outletCode: string;
  outletName: string;
  kitchen: Kitchen;
  meta?: ReactNode;
};

export function MenuDishCard({
  item,
  locale,
  outletCode,
  outletName,
  kitchen,
  meta,
}: MenuDishCardProps) {
  const diet = dietaryForItem(item);
  const priceLabel = formatMoney(item.priceMinor, item.currency, locale);

  return (
    <article className="flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-xs">
      <div className="min-w-0 flex-1 pr-1">
        <div className="mb-1.5">
          <DietaryBadge kind={diet} />
        </div>
        <h3 className="text-[17px] font-bold leading-[1.25] tracking-tight text-foreground">
          {item.name}
        </h3>
        <p className="mt-1 text-[15px] font-bold tabular-nums leading-none text-foreground">
          {priceLabel}
        </p>
        <DishDescription text={item.description} />
        {meta ? (
          <div className="mt-2 text-[12px] font-semibold text-primary">
            {meta}
          </div>
        ) : null}
      </div>

      <div className="flex w-[148px] shrink-0 flex-col items-center sm:w-[168px]">
        <div className="relative w-full">
          <div className="aspect-[5/4] w-full overflow-hidden rounded-2xl bg-muted ring-1 ring-black/5 sm:aspect-[4/3]">
            <img
              src={item.imageUrl}
              alt=""
              width={336}
              height={252}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </div>
          <div className="absolute bottom-0 left-1/2 z-[2] w-[calc(100%-12px)] max-w-[9.5rem] -translate-x-1/2 translate-y-1/2 sm:max-w-[10.5rem]">
            <AddToCartButton
              outletCode={outletCode}
              outletName={outletName}
              menuItemId={item.id}
              name={item.name}
              priceMinor={item.priceMinor}
              currency={item.currency}
              kitchenId={kitchen.id}
              kitchenName={kitchen.name}
              variant="outline"
              size="lg"
              label="ADD"
              showIcon={false}
              className={cn(
                "w-full rounded-lg border-border bg-card px-0 text-[13px] font-bold uppercase tracking-wide shadow-sm",
                "text-emerald-700 hover:border-border hover:bg-card hover:text-emerald-800",
              )}
            />
          </div>
        </div>
        <p className="mt-6 text-center text-[11px] font-medium leading-tight text-muted-foreground sm:mt-7">
          Customisable
        </p>
      </div>
    </article>
  );
}
