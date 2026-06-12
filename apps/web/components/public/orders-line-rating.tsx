"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type OrdersLineRatingProps = {
  orderId: string;
  lineItemId: string;
  dishName: string;
  categoryName?: string;
};

export function OrdersLineRating({
  orderId,
  lineItemId,
  dishName,
  categoryName,
}: OrdersLineRatingProps) {
  const storageKey = `dk-order-review:${orderId}:${lineItemId}`;
  const [stars, setStars] = useState(0);
  const [draft, setDraft] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { stars: number; text: string };
      setStars(parsed.stars ?? 0);
      setDraft(parsed.text ?? "");
      setSaved(parsed.stars > 0 || Boolean(parsed.text?.trim()));
    } catch {
      // ignore
    }
  }, [storageKey]);

  function persist(nextStars: number, text: string) {
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ stars: nextStars, text }),
      );
    } catch {
      // ignore quota
    }
  }

  function onSave() {
    persist(stars, draft.trim());
    setSaved(true);
  }

  return (
    <div className="mt-4 rounded-xl border border-primary-100 bg-muted/30 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Rate &amp; review
          </p>
          <p className="mt-1 text-sm font-bold text-foreground">{dishName}</p>
          {categoryName ? (
            <span className="mt-1 inline-flex rounded-full bg-primary-100 px-2 py-0.5 text-[0.65rem] font-bold uppercase tracking-wide text-primary-900">
              {categoryName}
            </span>
          ) : null}
        </div>
        {saved ? (
          <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wide text-emerald-800">
            Saved
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => {
          const value = i + 1;
          const active = value <= stars;
          return (
            <button
              key={value}
              type="button"
              aria-label={`${value} stars`}
              className="rounded-full p-0.5 text-amber-400 transition hover:bg-amber-50"
              onClick={() => {
                setStars(value);
                persist(value, draft);
                setSaved(false);
              }}
            >
              <Star
                className={cn(
                  "size-6",
                  active ? "fill-amber-400" : "fill-transparent",
                )}
                strokeWidth={active ? 0 : 1.75}
              />
            </button>
          );
        })}
        <span className="ml-2 text-xs font-medium tabular-nums text-muted-foreground">
          {stars > 0 ? `${stars}/5` : "Tap stars"}
        </span>
      </div>

      <Textarea
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setSaved(false);
        }}
        placeholder="How was the taste, portion, and packing?"
        className="mt-3 min-h-[4.25rem] resize-y rounded-xl border-primary-100 text-sm"
      />

      <div className="mt-2 flex justify-end">
        <Button
          type="button"
          size="sm"
          className="rounded-full font-bold"
          onClick={onSave}
          disabled={stars === 0 && !draft.trim()}
        >
          Submit review
        </Button>
      </div>
    </div>
  );
}
