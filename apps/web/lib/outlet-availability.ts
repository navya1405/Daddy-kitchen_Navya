import type { CartMode } from "@/lib/cart-mode";
import type { EffectiveOutletAvailabilityDto } from "@repo/shared";

export function orderingAvailable(
  availability: EffectiveOutletAvailabilityDto | null | undefined,
  mode: CartMode,
) {
  if (!availability) return false;
  return mode.orderTiming === "pre_order"
    ? availability.preorderOrderingOpen
    : availability.instantOrderingOpen;
}

export function formatNextOpen(
  availability: EffectiveOutletAvailabilityDto,
  locale: string,
) {
  if (!availability.nextOpenAt) return "Closed until further notice";
  const date = new Date(availability.nextOpenAt);
  const now = new Date();
  const day = new Intl.DateTimeFormat(locale, {
    timeZone: availability.timezone,
    weekday: "long",
  }).format(date);
  const dateKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: availability.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const today = dateKey.format(now);
  const tomorrow = dateKey.format(new Date(now.getTime() + 86_400_000));
  const target = dateKey.format(date);
  const relative = target === today ? "today" : target === tomorrow ? "tomorrow" : day;
  const time = new Intl.DateTimeFormat(locale, {
    timeZone: availability.timezone,
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
  return `Opens ${relative} at ${time}`;
}
