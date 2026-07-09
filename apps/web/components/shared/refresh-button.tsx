"use client";

import { RefreshCw } from "lucide-react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";

import { cn } from "@/lib/utils";

type RefreshButtonProps = {
  /** Query-key prefix to refetch, e.g. ["delivery"] or ["kds"]. */
  queryKey: readonly unknown[];
  label?: string;
  className?: string;
};

/**
 * Manual refresh control for polled screens. Refetches every active query
 * under `queryKey` and spins while any fetch (manual or background) is in
 * flight, so staff get a clear "data is live / updating" signal.
 */
export function RefreshButton({
  queryKey,
  label = "Refresh",
  className,
}: RefreshButtonProps) {
  const queryClient = useQueryClient();
  const isFetching = useIsFetching({ queryKey }) > 0;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => {
        void queryClient.invalidateQueries({ queryKey });
      }}
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-foreground active:bg-muted",
        isFetching && "text-primary",
        className,
      )}
    >
      <RefreshCw className={cn("size-4", isFetching && "animate-spin")} />
    </button>
  );
}
