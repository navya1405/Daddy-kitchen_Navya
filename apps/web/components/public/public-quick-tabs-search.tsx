"use client";

import { Bebas_Neue } from "next/font/google";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  cartModeFromQuickMode,
  cartModeLabel,
  cartModeToQuickMode,
} from "@/lib/cart-mode";
import {
  parsePublicQuickMode,
  PUBLIC_QUICK_TAB_OPTIONS,
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { cn } from "@/lib/utils";
import { getPreorderSelection } from "@/lib/storage/preorder-selection";
import { useCartItems, useCartMode, useClearCart } from "@/stores/cart";

/** Condensed display face for fulfillment tabs (distinct from body UI). */
const fulfillmentTabFont = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  adjustFontFallback: true,
});

/** Fulfillment tabs (delivery / pre-order / takeaway). */
export function PublicQuickTabsSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [pendingQuick, setPendingQuick] = useState<PublicQuickMode | null>(
    null,
  );
  const cartItems = useCartItems();
  const cartMode = useCartMode();
  const clearCart = useClearCart();

  const quickMode = parsePublicQuickMode(
    searchParams.get("mode") ?? searchParams.get("quick"),
  );

  const stripPreorder = useCallback((keys: URLSearchParams) => {
    keys.delete("date");
    keys.delete("slot");
    keys.delete("preOrderMode");
    keys.delete("orderTiming");
  }, []);

  const replaceUrl = useCallback(
    (next: URLSearchParams) => {
      const isHome = pathname === "/" || pathname === "";
      const qs = next.toString();
      const target = isHome
        ? qs
          ? `/?${qs}`
          : "/"
        : qs
          ? `${pathname}?${qs}`
          : pathname;
      startTransition(() => {
        router.replace(target, { scroll: false });
      });
    },
    [pathname, router],
  );

  function applyQuick(quick: PublicQuickMode) {
    const next = new URLSearchParams(searchParams.toString());
    const isHome = pathname === "/" || pathname === "";
    next.delete("quick");
    if (isHome && quick === "delivery") {
      next.delete("mode");
    } else {
      next.set("mode", publicQuickModeToUrlMode(quick));
    }
    if (quick !== "pre-order") {
      stripPreorder(next);
    } else if (!next.get("date")) {
      // Restore the last pre-order slot when returning to the tab.
      const remembered = getPreorderSelection();
      if (remembered) {
        next.set("date", remembered.date);
        next.set("slot", remembered.slot);
        next.set("preOrderMode", remembered.preOrderMode);
      }
    }
    replaceUrl(next);
  }

  function setQuick(quick: PublicQuickMode) {
    if (cartItems.length > 0 && cartModeToQuickMode(cartMode) !== quick) {
      setPendingQuick(quick);
      return;
    }

    applyQuick(quick);
  }

  const pendingModeLabel = pendingQuick
    ? cartModeLabel(cartModeFromQuickMode(pendingQuick))
    : "this mode";

  return (
    <div className="w-full bg-background pt-2 sm:pt-2.5">
      <div
        className={cn(
          "flex w-full items-end gap-1 sm:gap-1.5",
          fulfillmentTabFont.className,
        )}
        role="tablist"
        aria-label="How you want to order"
      >
        {PUBLIC_QUICK_TAB_OPTIONS.map((opt) => {
          const active = quickMode === opt.quick;
          return (
            <button
              key={opt.quick}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={opt.label}
              onClick={() => setQuick(opt.quick)}
              disabled={isPending}
              className={cn(
                "flex min-h-[5rem] min-w-0 flex-1 items-center justify-center text-center tracking-[0.02em] transition-colors disabled:opacity-70 sm:min-h-[5.25rem]",
                "whitespace-nowrap text-[clamp(1.125rem,3.8vw,1.625rem)] leading-none sm:text-[clamp(1.25rem,2.2vw,1.75rem)]",
                active
                  ? "relative z-[1] rounded-t-xl bg-primary px-1.5 py-4 text-primary-foreground sm:rounded-t-[0.875rem] sm:px-2 sm:py-5"
                  : "rounded-t-lg bg-background px-1.5 py-3.5 text-muted-foreground hover:bg-muted/50 hover:text-foreground sm:px-2 sm:py-[1.125rem]",
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <Dialog
        open={Boolean(pendingQuick)}
        onOpenChange={(open) => !open && setPendingQuick(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear current cart?</DialogTitle>
            <DialogDescription>
              Switching to {pendingModeLabel} will clear your current{" "}
              {cartModeLabel(cartMode)} cart.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingQuick(null)}>
              Keep cart
            </Button>
            <Button
              onClick={() => {
                if (!pendingQuick) return;
                clearCart();
                applyQuick(pendingQuick);
                setPendingQuick(null);
              }}
            >
              Clear and switch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
