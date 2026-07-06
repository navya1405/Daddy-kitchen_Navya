import Link from "next/link";
import { CalendarClock, Clock3, PencilLine, UtensilsCrossed } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { displayFont } from "@/lib/fonts";
import type { PublicPreOrderSlotDto } from "@/lib/public-api";

// Mirror the display font used by the standalone home hero so the pre-order
// header reads in the same voice as the other fulfillment modes.
const heroBannerFont = displayFont;

type PreorderHeroProps = {
  selectedDate: string | null;
  selectedSlot: PublicPreOrderSlotDto | null;
  preOrderMode: "advance" | "pay_later" | null;
  orderHref: string;
  onOrderRequest?: () => void;
  onEditSlot: () => void;
  variant?: "standalone" | "merged";
  embedded?: boolean;
};

function formatHeroDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function PreorderHero({
  selectedDate,
  selectedSlot,
  preOrderMode,
  orderHref,
  onOrderRequest,
  onEditSlot,
  variant = "merged",
  embedded = false,
}: PreorderHeroProps) {
  const merged = variant === "merged" || embedded;
  const hasSlot = Boolean(selectedDate && selectedSlot);
  const modeLabel = preOrderMode === "pay_later" ? "Pay later" : "Pay on order";

  const heroBody = (
    <>
      <header className="space-y-3 sm:space-y-3.5">
        <p
          data-hero-copy
          className="text-[0.8125rem] font-semibold italic leading-none tracking-[0.06em] text-primary-foreground sm:text-[0.9375rem]"
        >
          Your prep window
        </p>
        <div className="flex flex-wrap items-end gap-3 sm:gap-4">
          <h1
            data-hero-copy
            className={cn(
              heroBannerFont.className,
              "max-w-[22ch] text-[1.75rem] font-extrabold uppercase leading-[0.92] tracking-[0.04em] text-primary-foreground sm:text-[2.2rem] md:text-[2.65rem]",
            )}
          >
            Plan ahead
          </h1>
          <span
            data-hero-copy
            className="inline-flex items-center rounded-full border border-white/40 bg-white/15 px-3 py-1.5 text-[0.6875rem] font-bold uppercase leading-none tracking-[0.18em] text-primary-foreground sm:px-3.5 sm:py-2 sm:text-[0.75rem]"
          >
            Cook-to-order
          </span>
        </div>
        <p
          data-hero-copy
          className="max-w-md text-[0.8125rem] font-medium leading-relaxed text-primary-foreground/85 sm:text-sm"
        >
          Pick a window and we line up the kitchens cooking for it — no queue,
          no guesswork.
        </p>
        <div
          data-hero-copy
          className="h-0.5 max-w-xs rounded-full bg-gradient-to-r from-white/70 via-white/25 to-transparent"
        />
      </header>

      <article
        data-hero-copy
        className="flex flex-col gap-5 rounded-3xl border border-white/75 bg-white p-5 shadow-md sm:p-6 md:flex-row md:items-center md:justify-between md:gap-8"
      >
          <div className="min-w-0 flex-1">
            <p className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary">
              {hasSlot ? "Your slot" : "No slot yet"}
            </p>
            <h2 className="mt-2 text-xl font-extrabold leading-tight tracking-tight text-primary-950 sm:text-2xl">
              {hasSlot && selectedDate
                ? formatHeroDate(selectedDate)
                : "Pick a date & time"}
            </h2>
            {hasSlot && selectedSlot ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[0.75rem] font-bold text-primary-900">
                  <Clock3 className="size-3.5" strokeWidth={2.5} aria-hidden />
                  {selectedSlot.name}
                </span>
                <span className="inline-flex items-center rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-[0.75rem] font-bold text-primary-900">
                  {modeLabel}
                </span>
                {selectedSlot.cutoffLabel ? (
                  <span className="text-[0.75rem] font-medium text-muted-foreground">
                    {selectedSlot.cutoffLabel}
                  </span>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 max-w-md text-[0.8125rem] font-medium leading-relaxed text-muted-foreground sm:text-sm">
                Choose when you want it ready — we&apos;ll show only the kitchens
                taking orders for that window.
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-stretch gap-2.5 sm:flex-row sm:items-center md:flex-col md:items-stretch">
            {hasSlot ? (
              <>
                {onOrderRequest ? (
                  <Button
                    type="button"
                    onClick={onOrderRequest}
                    className="h-10 rounded-full border-0 bg-primary px-5 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 sm:min-w-[11rem]"
                  >
                    <UtensilsCrossed
                      className="size-4"
                      strokeWidth={2.5}
                      aria-hidden
                    />
                    Browse kitchens
                  </Button>
                ) : (
                  <Button
                    asChild
                    className="h-10 rounded-full border-0 bg-primary px-5 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 sm:min-w-[11rem]"
                  >
                    <Link href={orderHref}>
                      <UtensilsCrossed
                        className="size-4"
                        strokeWidth={2.5}
                        aria-hidden
                      />
                      Browse kitchens
                    </Link>
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={onEditSlot}
                  className="h-10 rounded-full border-primary-200 bg-white px-5 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-900 hover:bg-primary-50"
                >
                  <PencilLine className="size-4" strokeWidth={2.5} aria-hidden />
                  Edit slot
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={onEditSlot}
                className="h-11 rounded-full border-0 bg-primary px-6 text-[0.6875rem] font-bold uppercase tracking-wide text-primary-foreground shadow-sm hover:bg-primary/90 sm:min-w-[12rem]"
              >
                <CalendarClock
                  className="size-4"
                  strokeWidth={2.5}
                  aria-hidden
                />
                Pick date &amp; slot
              </Button>
            )}
          </div>
        </article>
    </>
  );

  if (embedded) {
    return (
      <div className="flex w-full flex-col gap-6 sm:gap-7">{heroBody}</div>
    );
  }

  return (
    <section
      className={cn(
        "relative flex w-full flex-col overflow-hidden bg-primary",
        merged
          ? "rounded-b-2xl md:rounded-b-[1.25rem]"
          : "rounded-2xl md:rounded-[1.25rem]",
      )}
    >
      <div
        className={cn(
          "flex w-full flex-col gap-6 py-7 sm:gap-7 sm:py-9 md:py-10",
          merged ? "px-3 sm:px-4 md:px-4" : "px-4 sm:px-6 md:px-8",
        )}
      >
        {heroBody}
      </div>
    </section>
  );
}
