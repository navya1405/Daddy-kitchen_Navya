"use client";

import { usePathname } from "next/navigation";

import { CartBottomSheet } from "@/components/public/cart-drawer";
import {
  PublicBottomNav,
  type PublicRoleNavTarget,
} from "@/components/public/public-bottom-nav";
import { useEtaMs } from "@/lib/use-eta-countdown";
import { useCartItems, useCartSheetOpen } from "@/stores/cart";
import { useLiveOrder } from "@/stores/public-orders";
import { cn } from "@/lib/utils";

type PublicBottomDockProps = {
  locale: string;
  roleNavTargets: PublicRoleNavTarget[];
};

/**
 * Tab bar flush to the bottom (with safe-area inset). Cart chip sits above it
 * with a small gap — only when the cart has items.
 */
export function PublicBottomDock({
  locale,
  roleNavTargets,
}: PublicBottomDockProps) {
  const pathname = usePathname();
  const items = useCartItems();
  const liveOrder = useLiveOrder();
  const etaLeft = useEtaMs(liveOrder?.etaAt);
  const sheetOpen = useCartSheetOpen();
  const hasActiveLive = Boolean(liveOrder && etaLeft > 0);
  const hasCart = items.length > 0;
  const hideOnCheckout = /^\/outlets\/[^/]+\/checkout$/.test(pathname ?? "");
  const showFloatingCart = !hideOnCheckout && (hasCart || hasActiveLive);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 isolate z-[100000] flex flex-col-reverse items-center px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-0 sm:px-4",
        showFloatingCart ? "gap-2" : "gap-0",
      )}
    >
      {/* The cart drawer owns the bottom of the screen while open; the nav would
          otherwise paint over its checkout CTA (higher stacking context). */}
      {sheetOpen ? null : (
        <div className="pointer-events-auto w-full max-w-6xl">
          <PublicBottomNav roleNavTargets={roleNavTargets} />
        </div>
      )}
      {showFloatingCart ? (
        <div className="pointer-events-auto w-full max-w-6xl">
          <CartBottomSheet locale={locale} />
        </div>
      ) : null}
    </div>
  );
}
