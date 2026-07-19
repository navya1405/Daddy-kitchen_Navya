import {
  OutletOperatingHoursSchema,
  type EffectiveOutletAvailabilityDto,
  type OutletOperatingHours,
  type OutletOrderingOverride,
} from "@repo/shared";

import {
  formatZonedDateOnly,
  resolveZonedDateTimeStrict,
} from "@/lib/timezone.js";

const weekdays = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

type Input = {
  isActive: boolean;
  timezone: string | null;
  operatingHours: unknown;
  orderingOverride: OutletOrderingOverride | null;
  orderingOverrideUntil: Date | null;
  now?: Date;
};

function validTimezone(value: string | null): string {
  if (!value) return "UTC";
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format();
    return value;
  } catch {
    return "UTC";
  }
}

function addDays(date: string, amount: number): string {
  const result = new Date(`${date}T12:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + amount);
  return result.toISOString().slice(0, 10);
}

function intervalsForDate(
  schedule: OutletOperatingHours,
  date: string,
  timezone: string,
) {
  const day = weekdays[new Date(`${date}T12:00:00.000Z`).getUTCDay()]!;
  return schedule[day].flatMap((interval) => {
    const [start, end] = interval.split("-") as [string, string];
    const overnight = end < start;
    const startAt = resolveZonedDateTimeStrict(date, start, timezone);
    const endAt = resolveZonedDateTimeStrict(
      overnight ? addDays(date, 1) : date,
      end,
      timezone,
    );

    return startAt && endAt && startAt < endAt
      ? [{ start: startAt, end: endAt }]
      : [];
  });
}

function mergeIntervals(
  intervals: Array<{ start: Date; end: Date }>,
): Array<{ start: Date; end: Date }> {
  const merged: Array<{ start: Date; end: Date }> = [];
  for (const interval of intervals) {
    const previous = merged.at(-1);
    if (!previous || interval.start > previous.end) {
      merged.push({ ...interval });
    } else if (interval.end > previous.end) {
      previous.end = interval.end;
    }
  }
  return merged;
}

function scheduleState(
  schedule: OutletOperatingHours,
  timezone: string,
  now: Date,
) {
  const today = formatZonedDateOnly(now, timezone);
  const intervals = mergeIntervals(
    [
      ...intervalsForDate(schedule, addDays(today, -1), timezone),
      ...Array.from({ length: 10 }, (_, index) =>
        intervalsForDate(schedule, addDays(today, index), timezone),
      ).flat(),
    ].sort((a, b) => a.start.getTime() - b.start.getTime()),
  );
  const current = intervals.find(
    (interval) => interval.start <= now && now < interval.end,
  );
  const next = intervals.find((interval) => interval.start > now);
  return {
    open: Boolean(current),
    nextOpenAt: next?.start.toISOString() ?? null,
    nextTransitionAt: (current?.end ?? next?.start)?.toISOString() ?? null,
  };
}

/** Malformed/null legacy schedules are intentionally treated as closed. */
export function evaluateOutletAvailability(
  input: Input,
): EffectiveOutletAvailabilityDto {
  const now = input.now ?? new Date();
  const timezone = validTimezone(input.timezone);
  const parsed = OutletOperatingHoursSchema.safeParse(input.operatingHours);
  const scheduled = parsed.success
    ? scheduleState(parsed.data, timezone, now)
    : null;
  const overrideActive =
    input.orderingOverride !== null &&
    (!input.orderingOverrideUntil || input.orderingOverrideUntil > now);

  if (!input.isActive) {
    return {
      open: false,
      instantOrderingOpen: false,
      preorderOrderingOpen: false,
      reason: "inactive",
      source: "schedule",
      nextOpenAt: null,
      nextTransitionAt: null,
      timezone,
    };
  }
  if (overrideActive) {
    const open = input.orderingOverride === "open";
    const scheduledAfterOverride =
      !open && input.orderingOverrideUntil && parsed.success
        ? scheduleState(parsed.data, timezone, input.orderingOverrideUntil)
        : null;
    const nextOpenAt = open
      ? (scheduled?.nextOpenAt ?? null)
      : input.orderingOverrideUntil
        ? scheduledAfterOverride?.open
          ? input.orderingOverrideUntil.toISOString()
          : (scheduledAfterOverride?.nextOpenAt ?? null)
        : null;

    return {
      open,
      instantOrderingOpen: open,
      preorderOrderingOpen: open,
      reason: open ? "open" : "manual_closed",
      source: "manual_override",
      nextOpenAt,
      nextTransitionAt: input.orderingOverrideUntil?.toISOString() ?? null,
      timezone,
    };
  }
  if (!scheduled) {
    return {
      open: false,
      instantOrderingOpen: false,
      preorderOrderingOpen: false,
      reason: "no_schedule",
      source: "schedule",
      nextOpenAt: null,
      nextTransitionAt: null,
      timezone,
    };
  }
  return {
    open: scheduled.open,
    instantOrderingOpen: scheduled.open,
    preorderOrderingOpen: true,
    reason: scheduled.open ? "open" : "scheduled_closed",
    source: "schedule",
    nextOpenAt: scheduled.nextOpenAt,
    nextTransitionAt: scheduled.nextTransitionAt,
    timezone,
  };
}
