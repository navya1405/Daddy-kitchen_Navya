"use client";

import { useMemo, useState } from "react";
import { Check, MessageSquare, Star } from "lucide-react";

import type { CustomerFeedbackDto, Market } from "@repo/shared";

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

function ReadOnlyStars({
  value,
  size = "sm",
}: {
  value: number;
  size?: "sm" | "md";
}) {
  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {Array.from({ length: 5 }, (_, i) => {
        const star = i + 1;
        const active = star <= value;
        return (
          <Star
            key={star}
            className={cn(
              size === "sm" ? "size-4" : "size-5",
              active && "fill-amber-400",
            )}
            strokeWidth={active ? 0 : 1.75}
          />
        );
      })}
    </div>
  );
}

function SubmittedFeedbackCard({
  brandName,
  feedback,
  items,
}: {
  brandName: string;
  feedback: CustomerFeedbackDto;
  items: FeedbackItem[];
}) {
  const itemNames = new Map(items.map((item) => [item.id, item.menuItemName]));
  const visibleItems = feedback.items.filter((item) => item.orderItemId);

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
            Your review
          </p>
          <p className="mt-1 text-sm font-bold text-foreground">{brandName}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-emerald-800">
          <Check className="size-3.5" />
          Reviewed
        </span>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <ReadOnlyStars value={feedback.rating} size="md" />
        <span className="text-xs font-medium tabular-nums text-muted-foreground">
          {feedback.rating}/5
        </span>
      </div>

      {feedback.reviewText ? (
        <p className="mt-3 rounded-xl border border-emerald-200 bg-card/80 px-3 py-2 text-sm text-foreground">
          {feedback.reviewText}
        </p>
      ) : null}

      {visibleItems.length > 0 ? (
        <div className="mt-4 space-y-2 border-t border-emerald-200 pt-3">
          <p className="text-[0.7rem] font-bold uppercase tracking-wide text-emerald-800">
            Dish ratings
          </p>
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 text-sm"
            >
              <span className="font-medium text-foreground">
                {item.orderItemId
                  ? (itemNames.get(item.orderItemId) ?? "Dish")
                  : "Dish"}
              </span>
              <div className="flex items-center gap-2">
                <ReadOnlyStars value={item.rating} />
                <span className="text-xs tabular-nums text-muted-foreground">
                  {item.rating}/5
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {feedback.replies.length > 0 ? (
        <div className="mt-4 space-y-2 border-t border-emerald-200 pt-3">
          <p className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wide text-emerald-800">
            <MessageSquare className="size-3.5" />
            Kitchen response
          </p>
          {feedback.replies.map((reply) => (
            <div
              key={reply.id}
              className="rounded-xl border border-emerald-200 bg-card/80 px-3 py-2"
            >
              <p className="text-sm text-foreground">{reply.message}</p>
              <p className="mt-1 text-[0.6875rem] text-muted-foreground">
                {reply.authorName ?? "Staff"}
              </p>
            </div>
          ))}
        </div>
      ) : null}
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
          brand.feedback ? (
            <SubmittedFeedbackCard
              key={brand.brandId}
              brandName={brand.brandName}
              feedback={brand.feedback}
              items={itemsByBrand.get(brand.brandId) ?? []}
            />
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
