"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFulfillmentMotion } from "@/components/public/home-fulfillment-motion";
import {
  cartModeFromQuickMode,
  cartModeLabel,
  cartModeToQuickMode,
} from "@/lib/cart-mode";
import { tabFont } from "@/lib/fonts";
import {
  parsePublicQuickMode,
  PUBLIC_QUICK_TAB_OPTIONS,
  publicQuickModeToUrlMode,
  type PublicQuickMode,
} from "@/lib/public-quick-mode";
import { getPreorderSelection } from "@/lib/storage/preorder-selection";
import { cn } from "@/lib/utils";
import { useCartItems, useCartMode, useClearCart } from "@/stores/cart";

/** Condensed display face for fulfillment tabs (distinct from body UI). */
const fulfillmentTabFont = tabFont;

/** Fulfillment tabs (delivery / pre-order / takeaway). */
export function PublicQuickTabsSearch() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [pendingQuick, setPendingQuick] = useState<PublicQuickMode | null>(
    null,
  );
  const [optimisticMode, setOptimisticMode] = useState<PublicQuickMode | null>(
    null,
  );
  const cartItems = useCartItems();
  const cartMode = useCartMode();
  const clearCart = useClearCart();

  const {
    registerIndicator,
    registerTablist,
    registerTab,
    positionIndicator,
    transitionToMode,
    syncMode,
    markMounted,
  } = useFulfillmentMotion();

  const tablistElRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef(false);

  const quickMode = parsePublicQuickMode(
    searchParams.get("mode") ?? searchParams.get("quick"),
  );
  const activeMode = optimisticMode ?? quickMode;

  const bindTablist = useCallback(
    (node: HTMLDivElement | null) => {
      tablistElRef.current = node;
      registerTablist(node);
    },
    [registerTablist],
  );

  useLayoutEffect(() => {
    syncMode(activeMode);
    if (optimisticMode === null) {
      positionIndicator(activeMode, hasMountedRef.current);
    }
    hasMountedRef.current = true;
    markMounted();
  }, [activeMode, optimisticMode, syncMode, positionIndicator, markMounted]);

  useLayoutEffect(() => {
    const list = tablistElRef.current;
    if (!list) return;

    const sync = () => positionIndicator(activeMode, false);
    const observer = new ResizeObserver(sync);
    observer.observe(list);
    window.addEventListener("resize", sync);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
    };
  }, [activeMode, positionIndicator]);

  useEffect(() => {
    if (optimisticMode && optimisticMode === quickMode) {
      setOptimisticMode(null);
    }
  }, [optimisticMode, quickMode]);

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
    if (quick === quickMode) return;

    if (cartItems.length > 0 && cartModeToQuickMode(cartMode) !== quick) {
      setPendingQuick(quick);
      return;
    }

    setOptimisticMode(quick);
    transitionToMode(quick, () => applyQuick(quick));
  }

  const pendingModeLabel = pendingQuick
    ? cartModeLabel(cartModeFromQuickMode(pendingQuick))
    : "this mode";

  return (
    <div className="w-full bg-background pt-2 sm:pt-2.5" data-home-tabs>
      <div
        ref={bindTablist}
        data-home-tablist
        className={cn(
          "relative flex w-full items-stretch gap-1 sm:gap-1.5",
          fulfillmentTabFont.className,
        )}
        role="tablist"
        aria-label="How you want to order"
      >
        <div
          ref={registerIndicator}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-0 translate-x-0 rounded-t-xl bg-primary will-change-transform sm:rounded-t-[0.875rem]"
        />

        {PUBLIC_QUICK_TAB_OPTIONS.map((opt) => {
          const active = activeMode === opt.quick;
          return (
            <button
              key={opt.quick}
              ref={(node) => registerTab(opt.quick, node)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={opt.label}
              onClick={() => setQuick(opt.quick)}
              disabled={isPending}
              className={cn(
                "relative z-[1] flex min-h-[5rem] min-w-0 flex-1 items-center justify-center rounded-t-lg px-1.5 py-4 text-center tracking-[0.02em] disabled:opacity-70 sm:min-h-[5.25rem] sm:px-2 sm:py-5",
                "whitespace-nowrap text-[clamp(1.125rem,3.8vw,1.625rem)] leading-none sm:text-[clamp(1.25rem,2.2vw,1.75rem)]",
                active
                  ? "text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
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
                setOptimisticMode(pendingQuick);
                transitionToMode(pendingQuick, () => applyQuick(pendingQuick));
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
