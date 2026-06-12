"use client";

import { Flame, Leaf, Minus, Plus, Sparkles, Star } from "lucide-react";

import { useCartStore } from "@/stores/cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { DEFAULT_CART_MODE, cartModesMatch } from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";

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

  const quantity =
    item &&
    cartOutletCode === outletCode &&
    cartModesMatch(currentMode, DEFAULT_CART_MODE)
      ? (items.find((cartItem) => cartItem.menuItemId === item.id)?.quantity ??
        0)
      : 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[88vh] w-full rounded-t-[2rem] border-x border-t border-border bg-background p-0 sm:mx-auto sm:max-w-3xl"
      >
        {item ? (
          <>
            <div className="relative aspect-[16/7] overflow-hidden bg-[radial-gradient(circle_at_top_left,theme(colors.primary/.22),transparent_35%),linear-gradient(135deg,theme(colors.surface-warm),theme(colors.background),theme(colors.surface-cool))]">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,theme(colors.border/.16)_1px,transparent_1px),linear-gradient(to_bottom,theme(colors.border/.16)_1px,transparent_1px)] bg-[size:24px_24px]" />
              <div className="absolute inset-x-5 bottom-5 flex flex-wrap gap-2">
                <Badge variant="secondary" className="rounded-full">
                  {item.kitchen.name}
                </Badge>
                <Badge variant="outline" className="rounded-full">
                  {item.category.name}
                </Badge>
              </div>
            </div>

            <SheetHeader className="gap-3 px-5 pb-0 pt-5 sm:px-6">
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
                    Popular pick
                  </Badge>
                ) : null}
              </div>
              <SheetTitle className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {item.name}
              </SheetTitle>
              <SheetDescription className="text-sm leading-6 text-muted-foreground sm:text-base">
                {item.description ??
                  "Cooked to order and sent out fresh from the kitchen."}
              </SheetDescription>
            </SheetHeader>

            <div className="grid gap-5 px-5 py-5 sm:px-6">
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Star className="size-3.5 fill-primary text-primary" />
                  {item.rating}
                </span>
                <span>{item.prepMinutes} min</span>
                <span>Spice {item.spicyLevel}/3</span>
              </div>

              <Separator />

              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Price
                  </p>
                  <p className="mt-2 text-3xl font-semibold tracking-tight">
                    {formatMoney(item.priceMinor, item.currency, locale)}
                  </p>
                </div>

                {quantity > 0 ? (
                  <div className="flex items-center gap-2 rounded-full border border-border bg-background p-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => updateQuantity(item.id, quantity - 1)}
                      className="rounded-full"
                      aria-label={`Remove one ${item.name}`}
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
                        addItem(outletCode, outletName, DEFAULT_CART_MODE, {
                          menuItemId: item.id,
                          name: item.name,
                          priceMinor: item.priceMinor,
                          currency: item.currency,
                          kitchenId: item.kitchen.id,
                          kitchenName: item.kitchen.name,
                        })
                      }
                      className="rounded-full"
                      aria-label={`Add one ${item.name}`}
                    >
                      <Plus />
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="lg"
                    onClick={() =>
                      addItem(outletCode, outletName, DEFAULT_CART_MODE, {
                        menuItemId: item.id,
                        name: item.name,
                        priceMinor: item.priceMinor,
                        currency: item.currency,
                        kitchenId: item.kitchen.id,
                        kitchenName: item.kitchen.name,
                      })
                    }
                    className="rounded-full"
                  >
                    <Plus data-icon="inline-start" />
                    Add to cart
                  </Button>
                )}
              </div>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
