"use client";

import { CartBottomSheet } from "@/components/public/cart-drawer";
import { PublicBottomNav } from "@/components/public/public-bottom-nav";
import {
  useCartBottomDockSuppressed,
  useCartItems,
  useCartSheetOpen,
} from "@/stores/cart";
import { cn } from "@/lib/utils";

type PublicBottomDockProps = {
  locale: string;
};

/**
 * Tab bar flush to the bottom (with safe-area inset). Cart chip sits above it
 * with a small gap — only when the cart has items.
 */
export function PublicBottomDock({ locale }: PublicBottomDockProps) {
  const items = useCartItems();
  const open = useCartSheetOpen();
  const suppressed = useCartBottomDockSuppressed();
  const hasCart = items.length > 0;
  const showFloatingCart = hasCart && (!suppressed || open);

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col-reverse items-center px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-0 sm:px-4",
        showFloatingCart ? "gap-2" : "gap-0",
      )}
    >
      <div className="pointer-events-auto w-full max-w-6xl">
        <PublicBottomNav />
      </div>
      {showFloatingCart ? (
        <div className="pointer-events-auto w-full max-w-6xl">
          <CartBottomSheet locale={locale} />
        </div>
      ) : null}
    </div>
  );
}
