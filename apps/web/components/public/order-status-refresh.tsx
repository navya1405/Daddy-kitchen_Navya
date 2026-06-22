"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type OrderStatusRefreshProps = {
  initialUpdatedAt: string;
  locale: string;
};

function formatUpdatedAt(value: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(value));
}

export function OrderStatusRefresh({
  initialUpdatedAt,
  locale,
}: OrderStatusRefreshProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [lastUpdatedAt, setLastUpdatedAt] = useState(initialUpdatedAt);
  const [refreshStarted, setRefreshStarted] = useState(false);

  useEffect(() => {
    if (refreshStarted && !isPending) {
      setLastUpdatedAt(new Date().toISOString());
      setRefreshStarted(false);
    }
  }, [isPending, refreshStarted]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary-100 bg-primary-50/45 px-3.5 py-2.5">
      <p className="text-xs text-muted-foreground">
        Last updated {formatUpdatedAt(lastUpdatedAt, locale)}
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 rounded-full bg-white/80 px-3 text-xs font-semibold"
        disabled={isPending}
        onClick={() => {
          setRefreshStarted(true);
          startTransition(() => router.refresh());
        }}
      >
        <RefreshCw
          className={cn("mr-1.5 size-3.5", isPending && "animate-spin")}
        />
        {isPending ? "Refreshing" : "Refresh status"}
      </Button>
    </div>
  );
}
