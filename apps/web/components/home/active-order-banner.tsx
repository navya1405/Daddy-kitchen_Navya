"use client";

import * as React from "react";
import Link from "next/link";
import { Package, ArrowRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface OrderStatus {
  orderNumber: string;
  status: "placed" | "preparing" | "ready" | "out_for_delivery" | "delivered";
  outletName: string;
  estimatedTime?: string;
}

interface ActiveOrderBannerProps {
  /** Current order details */
  order: OrderStatus;
  /** Additional className */
  className?: string;
}

const statusConfig = {
  placed: { label: "Order Placed", progress: 25, color: "bg-amber-500" },
  preparing: { label: "Preparing", progress: 50, color: "bg-primary-500" },
  ready: { label: "Ready for Pickup", progress: 75, color: "bg-accent" },
  out_for_delivery: { label: "On the way", progress: 85, color: "bg-accent" },
  delivered: { label: "Delivered", progress: 100, color: "bg-accent" },
};

/**
 * ActiveOrderBanner - Shows current order status with quick link to tracking
 */
export function ActiveOrderBanner({
  order,
  className,
}: ActiveOrderBannerProps) {
  const config = statusConfig[order.status];

  return (
    <Link
      href={`/orders/${order.orderNumber}`}
      className={cn(
        "group block rounded-xl border border-accent/30 bg-surface-cool p-4 transition-all hover:border-accent/50 hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-start gap-4">
        {/* Icon */}
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Package className="size-6" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold">{config.label}</p>
              <p className="text-sm text-muted-foreground">
                Order #{order.orderNumber} from {order.outletName}
              </p>
            </div>
            <ArrowRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
          </div>

          {/* Progress bar */}
          <div className="mt-3">
            <Progress value={config.progress} className="h-1.5" />
          </div>

          {/* ETA */}
          {order.estimatedTime && order.status !== "delivered" && (
            <div className="mt-2 flex items-center gap-1 text-sm text-accent">
              <Clock className="size-3.5" />
              <span>Estimated {order.estimatedTime}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
