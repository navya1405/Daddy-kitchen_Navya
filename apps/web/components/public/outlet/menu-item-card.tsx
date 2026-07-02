"use client";

import { Flame, Leaf, Minus, Plus, Sparkles, Star } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DEFAULT_CART_MODE, cartModesMatch } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart";

import type { EnrichedMenuItem } from "./types";

type MenuItemCardProps = {
  item: EnrichedMenuItem;
  locale: string;
  outletCode: string;
  outletName: string;
  onOpenDetail: (item: EnrichedMenuItem) => void;
};

export function MenuItemCard({
  item,
  locale,
  outletCode,
  outletName,
  onOpenDetail,
}: MenuItemCardProps) {
  const addItem = useCartStore((s) => s.addItem);
  const items = useCartStore((s) => s.items);
  const cartOutletCode = useCartStore((s) => s.outletCode);
  const currentMode = useCartStore((s) => s.mode);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const quantity =
    cartOutletCode === outletCode &&
    cartModesMatch(currentMode, DEFAULT_CART_MODE)
      ? (items.find((cartItem) => cartItem.menuItemId === item.id)?.quantity ??
        0)
      : 0;

  const handleAdd = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    addItem(outletCode, outletName, DEFAULT_CART_MODE, {
      menuItemId: item.id,
      name: item.name,
      priceMinor: item.priceMinor,
      currency: item.currency,
      kitchenId: item.kitchen.id,
      kitchenName: item.kitchen.name,
    });
  };

  const handleQuantityChange =
    (nextQuantity: number) => (event: React.MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      updateQuantity(item.id, nextQuantity);
    };

  return (
    <Card className="group overflow-hidden border-border/70 bg-card shadow-sm shadow-black/5 transition-transform duration-200 hover:-translate-y-0.5">
      <CardContent className="p-0">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start">
          <button
            type="button"
            onClick={() => onOpenDetail(item)}
            className="flex flex-1 flex-col gap-3 text-left"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="rounded-full">
                {item.diet === "veg" ? (
                  <Leaf className="mr-1 size-3 text-accent" />
                ) : (
                  <Flame className="mr-1 size-3 text-primary" />
                )}
                {item.diet === "veg" ? "Veg" : "Non-veg"}
              </Badge>

              {item.isPopular ? (
                <Badge variant="secondary" className="rounded-full">
                  <Sparkles className="mr-1 size-3 text-primary" />
                  Popular
                </Badge>
              ) : null}
            </div>

            <div>
              <h3 className="text-lg font-semibold tracking-tight">
                {item.name}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {item.description ?? "Freshly made to order from this kitchen."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Star className="size-3.5 fill-primary text-primary" />
                {item.rating}
              </span>
              <span>{item.prepMinutes} min</span>
              <span>{item.kitchen.name}</span>
            </div>
          </button>

          <div className="w-full shrink-0 sm:w-40">
            <button
              type="button"
              onClick={() => onOpenDetail(item)}
              className="relative block aspect-[4/3] w-full overflow-hidden rounded-[1.25rem] border border-border/60 bg-[radial-gradient(circle_at_top_left,theme(colors.primary/.22),transparent_38%),linear-gradient(135deg,theme(colors.surface-warm),theme(colors.background),theme(colors.surface-cool))]"
            >
              <div className="absolute inset-0 bg-[linear-gradient(to_right,theme(colors.border/.15)_1px,transparent_1px),linear-gradient(to_bottom,theme(colors.border/.15)_1px,transparent_1px)] bg-[size:18px_18px]" />
              <div className="absolute inset-x-3 bottom-3">
                <Badge className="rounded-full bg-background/90 text-foreground hover:bg-background/90">
                  {item.category.name}
                </Badge>
              </div>
            </button>

            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-base font-semibold">
                {formatMoney(item.priceMinor, item.currency, locale)}
              </p>

              {quantity > 0 ? (
                <div className="flex items-center gap-1 rounded-full border border-border bg-background p-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleQuantityChange(quantity - 1)}
                    className="rounded-full"
                    aria-label={`Remove one ${item.name}`}
                  >
                    <Minus />
                  </Button>
                  <span className="min-w-7 text-center text-sm font-semibold">
                    {quantity}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={handleAdd}
                    className="rounded-full"
                    aria-label={`Add one ${item.name}`}
                  >
                    <Plus />
                  </Button>
                </div>
              ) : (
                <Button size="sm" onClick={handleAdd} className="rounded-full text-primary-foreground">
                  <Plus data-icon="inline-start" />
                  Add
                </Button>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
