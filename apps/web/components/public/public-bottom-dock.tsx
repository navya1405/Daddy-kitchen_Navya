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
import { isPublicAuthEntryPath } from "@/lib/public-nav";
import { cn } from "@/lib/utils";
import {
  publicBottomDockInsetClass,
  publicBottomDockTrackClass,
} from "@/lib/public-dock-layout";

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
  const pathname = usePathname() ?? "/";
  const items = useCartItems();
  const liveOrder = useLiveOrder();
  const etaLeft = useEtaMs(liveOrder?.etaAt);
  const sheetOpen = useCartSheetOpen();

  // Hooks must run on every render (Rules of Hooks) — the persistent public
  // layout keeps this instance mounted across navigations, so an early return
  // above these hooks would change the hook count when moving to/from
  // /login and /signup and crash the whole layout.
  if (isPublicAuthEntryPath(pathname)) {
    return null;
  }

  const hasActiveLive = Boolean(liveOrder && etaLeft > 0);
  const hasCart = items.length > 0;
  const hideOnCheckout = /^\/outlets\/[^/]+\/checkout$/.test(pathname ?? "");
  const showFloatingCart = !hideOnCheckout && (hasCart || hasActiveLive);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 isolate z-[100000] flex flex-col-reverse items-center pt-0",
        publicBottomDockInsetClass,
        "pb-[max(0.5rem,env(safe-area-inset-bottom))]",
        showFloatingCart ? "gap-2" : "gap-0",
      )}
    >
      {/* The cart drawer owns the bottom of the screen while open; the nav would
          otherwise paint over its checkout CTA (higher stacking context). */}
      {sheetOpen ? null : (
        <div className={cn("pointer-events-auto", publicBottomDockTrackClass)}>
          <PublicBottomNav roleNavTargets={roleNavTargets} />
        </div>
      )}
      {showFloatingCart ? (
        <div className={cn("pointer-events-auto", publicBottomDockTrackClass)}>
          <CartBottomSheet locale={locale} />
        </div>
      ) : null}
    </div>
  );
}
