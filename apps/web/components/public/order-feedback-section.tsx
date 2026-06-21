"use client";

import { useMemo, useState } from "react";
import { Check, Star } from "lucide-react";

import type { Market } from "@repo/shared";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  useFeedbackEligibility,
  useSubmitFeedback,
} from "@/hooks/feedback/use-feedback";
import { cn } from "@/lib/utils";

type FeedbackItem = {
  id: string;
  menuItemName: string;
  brandId: string;
  brandName: string;
};

type OrderFeedbackSectionProps = {
  market: Market;
  orderId: string;
  items: FeedbackItem[];
};

type StarRatingProps = {
  value: number;
  onChange: (value: number) => void;
  size?: "sm" | "md";
};

function StarRating({ value, onChange, size = "md" }: StarRatingProps) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 5 }, (_, i) => {
        const star = i + 1;
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            aria-pressed={active}
            className="rounded-full p-0.5 text-amber-400 transition hover:bg-amber-50"
            onClick={() => onChange(star)}
          >
            <Star
              className={cn(
                size === "sm" ? "size-5" : "size-6",
                active ? "fill-amber-400" : "fill-transparent",
              )}
              strokeWidth={active ? 0 : 1.75}
            />
          </button>
        );
      })}
    </div>
  );
}

type BrandFeedbackCardProps = {
  market: Market;
  orderId: string;
  brandId: string;
  brandName: string;
  items: FeedbackItem[];
};

function BrandFeedbackCard({
  market,
  orderId,
  brandId,
  brandName,
  items,
}: BrandFeedbackCardProps) {
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [itemRatings, setItemRatings] = useState<Record<string, number>>({});

  const mutation = useSubmitFeedback(market, orderId);

  function onSubmit() {
    const ratedItems = items
      .filter((item) => (itemRatings[item.id] ?? 0) > 0)
      .map((item) => ({
        orderItemId: item.id,
        rating: itemRatings[item.id]!,
        reviewText: undefined,
      }));

    mutation.mutate({
      brandId,
      rating,
      reviewText: reviewText.trim() || undefined,
      items: ratedItems.length > 0 ? ratedItems : undefined,
    });
  }

  return (
    <div className="rounded-2xl border border-primary-100 bg-muted/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Rate &amp; review
          </p>
          <p className="mt-1 text-sm font-bold text-foreground">{brandName}</p>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <StarRating value={rating} onChange={setRating} />
        <span className="ml-1 text-xs font-medium tabular-nums text-muted-foreground">
          {rating > 0 ? `${rating}/5` : "Tap to rate"}
        </span>
      </div>

      <Textarea
        value={reviewText}
        onChange={(e) => setReviewText(e.target.value)}
        placeholder="How was the taste, portion, and packing?"
        className="mt-3 min-h-[4.25rem] resize-y rounded-xl border-primary-100 text-sm"
        maxLength={2000}
      />

      {items.length > 0 ? (
        <div className="mt-4 space-y-2.5 border-t border-primary-100 pt-3">
          <p className="text-[0.7rem] font-bold uppercase tracking-wide text-muted-foreground">
            Rate individual dishes (optional)
          </p>
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <span className="min-w-0 text-sm font-medium text-foreground">
                {item.menuItemName}
              </span>
              <StarRating
                size="sm"
                value={itemRatings[item.id] ?? 0}
                onChange={(value) =>
                  setItemRatings((prev) => ({ ...prev, [item.id]: value }))
                }
              />
            </div>
          ))}
        </div>
      ) : null}

      {mutation.isError ? (
        <p className="mt-3 text-xs font-medium text-red-600">
          {mutation.error instanceof Error
            ? mutation.error.message
            : "Couldn't submit your review. Please try again."}
        </p>
      ) : null}

      <div className="mt-3 flex justify-end">
        <Button
          type="button"
          size="sm"
          className="rounded-full font-bold"
          onClick={onSubmit}
          disabled={rating === 0 || mutation.isPending}
        >
          {mutation.isPending ? "Submitting…" : "Submit review"}
        </Button>
      </div>
    </div>
  );
}

export function OrderFeedbackSection({
  market,
  orderId,
  items,
}: OrderFeedbackSectionProps) {
  const { data: eligibility, isLoading } = useFeedbackEligibility({
    market,
    orderId,
  });

  const itemsByBrand = useMemo(() => {
    const map = new Map<string, FeedbackItem[]>();
    for (const item of items) {
      const list = map.get(item.brandId);
      if (list) {
        list.push(item);
      } else {
        map.set(item.brandId, [item]);
      }
    }
    return map;
  }, [items]);

  // Don't render until we know the order is fulfilled and reviewable.
  if (isLoading || !eligibility || !eligibility.fulfilled) {
    return null;
  }

  if (eligibility.brands.length === 0) {
    return null;
  }

  return (
    <section className="mt-3 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
        Rate your order
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Tell us how it went — your feedback helps the kitchen improve.
      </p>

      <div className="mt-4 space-y-3">
        {eligibility.brands.map((brand) =>
          brand.alreadySubmitted ? (
            <div
              key={brand.brandId}
              className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4"
            >
              <p className="text-sm font-bold text-foreground">
                {brand.brandName}
              </p>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-emerald-800">
                <Check className="size-3.5" />
                Reviewed
              </span>
            </div>
          ) : (
            <BrandFeedbackCard
              key={brand.brandId}
              market={market}
              orderId={orderId}
              brandId={brand.brandId}
              brandName={brand.brandName}
              items={itemsByBrand.get(brand.brandId) ?? []}
            />
          ),
        )}
      </div>
    </section>
  );
}
