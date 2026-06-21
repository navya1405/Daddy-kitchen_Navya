"use client";

import { Star } from "lucide-react";

import type { Market } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminFeedbackItemDetail } from "@/hooks/admin/feedback/use-feedback";
import { cn } from "@/lib/utils";

type FeedbackItemDetailDialogProps = {
  market: Market;
  menuItemId: string | null;
  onOpenChange: (open: boolean) => void;
};

const STAR_BUCKETS = ["5", "4", "3", "2", "1"] as const;

export function FeedbackItemDetailDialog({
  market,
  menuItemId,
  onOpenChange,
}: FeedbackItemDetailDialogProps) {
  const detailQuery = useAdminFeedbackItemDetail(market, menuItemId);
  const detail = detailQuery.data;

  return (
    <Dialog open={Boolean(menuItemId)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {detail ? detail.menuItemName : "Item feedback"}
          </DialogTitle>
          <DialogDescription>
            {detail?.brandName
              ? `${detail.brandName} · rating breakdown and reviews`
              : "Rating breakdown and reviews"}
          </DialogDescription>
        </DialogHeader>

        {detailQuery.isPending ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : detailQuery.isError || !detail ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            Couldn&apos;t load item feedback.
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <div className="text-center">
                <p className="text-3xl font-semibold text-foreground">
                  {detail.averageRating?.toFixed(1) ?? "—"}
                </p>
                <StarRow value={Math.round(detail.averageRating ?? 0)} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {detail.reviewCount} review
                  {detail.reviewCount === 1 ? "" : "s"}
                </p>
              </div>
              <div className="flex-1 space-y-1.5">
                {STAR_BUCKETS.map((bucket) => {
                  const count = detail.histogram[bucket];
                  const percent =
                    detail.reviewCount > 0
                      ? (count / detail.reviewCount) * 100
                      : 0;
                  return (
                    <div key={bucket} className="flex items-center gap-2">
                      <span className="w-3 text-xs text-muted-foreground">
                        {bucket}
                      </span>
                      <Star className="size-3 fill-amber-400 text-amber-400" />
                      <Progress value={percent} className="h-2 flex-1" />
                      <span className="w-6 text-right text-xs tabular-nums text-muted-foreground">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              {detail.reviews.length === 0 ? (
                <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No item-level reviews yet.
                </p>
              ) : (
                detail.reviews.map((review) => (
                  <div
                    key={review.id}
                    className="rounded-lg border border-border bg-card p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StarRow value={review.rating} />
                        <span className="text-sm font-medium text-foreground">
                          {review.customerName}
                        </span>
                      </div>
                      <Badge variant="outline">{review.orderReference}</Badge>
                    </div>
                    {review.reviewText ? (
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        {review.reviewText}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StarRow({ value }: { value: number }) {
  return (
    <div className="flex items-center justify-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            "size-3.5",
            star <= value
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30",
          )}
        />
      ))}
    </div>
  );
}
