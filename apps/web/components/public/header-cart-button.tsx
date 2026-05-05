"use client";

import { useRouter } from "next/navigation";
import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  useCartItemCount,
  useCartOutletCode,
  useSetCartSheetOpen,
} from "@/stores/cart";
import { cn } from "@/lib/utils";

type HeaderCartButtonProps = {
  /** `dark` = solid black circle with white bag (mobile app chrome). */
  variant?: "default" | "dark";
  className?: string;
};

export function HeaderCartButton({
  variant = "default",
  className,
}: HeaderCartButtonProps) {
  const router = useRouter();
  const itemCount = useCartItemCount();
  const outletCode = useCartOutletCode();
  const setSheetOpen = useSetCartSheetOpen();

  return (
    <Button
      size="icon-sm"
      aria-label="Cart"
      className={cn(
        "relative",
        variant === "dark" &&
          "size-11 shrink-0 rounded-full border-0 bg-foreground text-background shadow-sm hover:bg-foreground/90 hover:text-background [&_svg]:size-[1.35rem]",
        className,
      )}
      onClick={() => {
        if (itemCount === 0 || !outletCode) {
          return;
        }
        setSheetOpen(false);
        router.push(`/outlets/${outletCode}/cart`);
      }}
    >
      <ShoppingBag />
      {itemCount > 0 && (
        <span
          className={cn(
            "absolute flex size-5 items-center justify-center rounded-full bg-primary text-[0.65rem] font-bold text-primary-foreground",
            variant === "dark" ? "-right-0.5 -top-0.5" : "-right-1 -top-1",
          )}
        >
          {itemCount > 99 ? "99+" : itemCount}
        </span>
      )}
    </Button>
  );
}
