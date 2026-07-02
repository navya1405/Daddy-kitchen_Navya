"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";

import {
  CartItemsEditor,
  type ValidatedCartLine,
} from "@/components/public/cart-items-editor";
import { usePublicCartValidation } from "@/hooks/use-public-catalog";
import {
  cartModeBadgeClass,
  cartModeDisplayLabel,
  cartModeLabel,
  normalizeCartMode,
} from "@/lib/cart-mode";
import { formatMoney } from "@/lib/money";
import {
  useCartMode,
  useCartOutletCode,
  useCartOutletName,
  useCartStore,
  useCartSubtotalMinor,
  useSetCartSheetOpen,
} from "@/stores/cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type CartDrawerPanelProps = {
  locale: string;
};

/**
 * In-place cart editor shown inside the bottom drawer. Mirrors the old `/cart`
 * page: per-line server validation, editable quantities, and a checkout CTA —
 * without the extra navigation step.
 */
export function CartDrawerPanel({ locale }: CartDrawerPanelProps) {
  const items = useCartStore((s) => s.items);
  const clearCart = useCartStore((s) => s.clearCart);
  const setSheetOpen = useSetCartSheetOpen();
  const onClose = () => setSheetOpen(false);
  const outletCode = useCartOutletCode();
  const outletName = useCartOutletName();
  const subtotalMinor = useCartSubtotalMinor();
  const cartMode = normalizeCartMode(useCartMode());
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const requestItems = useMemo(
    () =>
      items.map(({ menuItemId, preOrderSlotItemId, quantity, note }) => ({
        menuItemId,
        preOrderSlotItemId: preOrderSlotItemId ?? undefined,
        quantity,
        note,
      })),
    [items],
  );

  const validationBody = useMemo(
    () => ({
      orderTiming: cartMode.orderTiming,
      fulfillmentType:
        cartMode.orderTiming === "instant"
          ? cartMode.fulfillmentType
          : undefined,
      date:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.date ?? undefined)
          : undefined,
      slot:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.slot ?? undefined)
          : undefined,
      preOrderMode:
        cartMode.orderTiming === "pre_order"
          ? (cartMode.preOrderMode ?? undefined)
          : undefined,
      items: requestItems,
    }),
    [
      cartMode.date,
      cartMode.fulfillmentType,
      cartMode.orderTiming,
      cartMode.preOrderMode,
      cartMode.slot,
      requestItems,
    ],
  );

  const validation = usePublicCartValidation({
    outletCode: outletCode ?? "",
    enabled:
      Boolean(outletCode) &&
      requestItems.length > 0 &&
      (cartMode.orderTiming !== "pre_order" ||
        Boolean(cartMode.date && cartMode.slot && cartMode.preOrderMode)),
    body: validationBody,
  });

  const validatedLinesById = useMemo(
    () =>
      new Map<string, ValidatedCartLine>(
        (validation.data?.lines ?? []).map((line) => [
          line.menuItemId,
          {
            unitPriceMinor: line.unitPriceMinor,
            lineTotalMinor: line.lineTotalMinor,
          },
        ]),
      ),
    [validation.data?.lines],
  );

  const unavailableIds = useMemo(
    () =>
      new Set(
        (validation.data?.unavailableItems ?? []).map(
          (item) => item.menuItemId,
        ),
      ),
    [validation.data?.unavailableItems],
  );

  const currency = validation.data?.currencyCode ?? items[0]?.currency ?? "INR";
  const hasUnavailableItems = unavailableIds.size > 0;
  const isPreorderCart = cartMode.orderTiming === "pre_order";
  const canProceed =
    !validation.isFetching &&
    !hasUnavailableItems &&
    validation.data?.minimumOrderMet !== false &&
    (!isPreorderCart ||
      Boolean(cartMode.date && cartMode.slot && cartMode.preOrderMode));
  const modeLabel = cartModeLabel(cartMode);
  const modeDisplayLabel = cartModeDisplayLabel(cartMode);
  const displayedSubtotalMinor = validation.data?.subtotalMinor ?? subtotalMinor;

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 pb-3 pt-1">
        <div className="min-w-0">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-primary">
            Your cart
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-extrabold leading-tight">
              {outletName ?? "Cart"}
            </h2>
            <Badge
              variant="outline"
              className={`rounded-full px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-[0.1em] ${cartModeBadgeClass(cartMode)}`}
            >
              {modeDisplayLabel}
            </Badge>
          </div>
        </div>
        {validation.isFetching ? (
          <RefreshCw className="size-4 shrink-0 animate-spin text-muted-foreground" />
        ) : null}
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {validation.isError ? (
          <div className="mb-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            We could not validate your cart right now. You can still edit it and
            retry.
          </div>
        ) : null}

        {hasUnavailableItems ? (
          <div className="mb-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            Some items are no longer available for this order type. Remove them
            to continue.
          </div>
        ) : null}

        <CartItemsEditor
          variant="compact"
          validatedLinesById={validatedLinesById}
          unavailableIds={unavailableIds}
          currency={currency}
          locale={locale}
        />

        {validation.data && !validation.data.minimumOrderMet ? (
          <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
            Add more items to continue with this {modeLabel} cart (minimum{" "}
            {formatMoney(
              validation.data.minimumOrderMinor ?? 0,
              currency,
              locale,
            )}
            ).
          </div>
        ) : null}

        {isPreorderCart ? (
          <div className="mt-3 rounded-2xl border border-primary-100 bg-primary/5 p-3 text-sm text-muted-foreground">
            {cartMode.date && cartMode.slot
              ? `Fulfilment ${cartMode.date} · ${cartMode.slot}`
              : "Choose a fulfilment date and window before checking out."}
          </div>
        ) : null}
      </div>

      <div className="border-t border-border px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Subtotal</span>
          <span className="text-base font-extrabold tabular-nums">
            {formatMoney(displayedSubtotalMinor, currency, locale)}
          </span>
        </div>

        {canProceed ? (
          <Button asChild className="mt-3 h-12 w-full rounded-2xl text-base text-primary-foreground">
            <Link
              href={`/outlets/${outletCode}/checkout`}
              onClick={onClose}
            >
              Go to checkout
            </Link>
          </Button>
        ) : (
          <Button disabled className="mt-3 h-12 w-full rounded-2xl text-base text-primary-foreground">
            Go to checkout
          </Button>
        )}

        <button
          type="button"
          onClick={() => setConfirmClearOpen(true)}
          className="mt-2 w-full rounded-xl py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground transition hover:text-destructive"
        >
          Clear cart
        </button>

        <p className="mt-1 text-center text-[0.7rem] text-muted-foreground">
          Prices and availability are rechecked at checkout.
        </p>
      </div>

      <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear your cart?</DialogTitle>
            <DialogDescription>
              This will remove all items from your cart.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmClearOpen(false)}
            >
              Keep cart
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                clearCart();
                setConfirmClearOpen(false);
                onClose();
              }}
            >
              Clear cart
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
