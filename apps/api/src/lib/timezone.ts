/**
 * Timezone helpers for resolving wall-clock times in an IANA zone to absolute
 * UTC instants. We have no tz library in this app, so this uses the standard
 * `Intl.DateTimeFormat` offset technique (same algorithm date-fns-tz uses).
 */

/**
 * Offset, in milliseconds, between the given instant and how that instant reads
 * as wall-clock time in `timeZone`. Positive for zones ahead of UTC.
 */
function timeZoneOffsetMs(instant: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  const parts = formatter.formatToParts(instant);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = Number(part.value);
    }
  }

  const asUtc = Date.UTC(
    map.year ?? 0,
    (map.month ?? 1) - 1,
    map.day ?? 1,
    (map.hour ?? 0) % 24,
    map.minute ?? 0,
    map.second ?? 0,
  );

  return asUtc - instant.getTime();
}

/**
 * Resolve a wall-clock date + time-of-day in `timeZone` to the matching UTC
 * instant. `date` is "YYYY-MM-DD" and `timeOfDay` is "HH:mm".
 *
 * When `timeZone` is null/empty (outlet has no configured timezone) the
 * wall-clock time is treated as UTC.
 */
export function resolveZonedDateTime(
  date: string,
  timeOfDay: string,
  timeZone: string | null,
): Date {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const [hour = 0, minute = 0] = timeOfDay.split(":").map(Number);
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);

  if (!timeZone) {
    return new Date(naiveUtc);
  }

  // One correction pass against the offset at the naive instant is accurate for
  // all non-DST-transition times; the residual at a transition is at most one
  // hour and never lands a cutoff on the wrong day for realistic offsets.
  const offset = timeZoneOffsetMs(new Date(naiveUtc), timeZone);
  return new Date(naiveUtc - offset);
}

/**
 * Resolve a wall-clock date and time only when that local time exists.
 * Ambiguous fall-back times resolve to the later occurrence. Nonexistent
 * spring-forward times return null instead of shifting the schedule.
 */
export function resolveZonedDateTimeStrict(
  date: string,
  timeOfDay: string,
  timeZone: string,
): Date | null {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  const [hour = 0, minute = 0] = timeOfDay.split(":").map(Number);
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  const firstOffset = timeZoneOffsetMs(new Date(naiveUtc), timeZone);
  let resolvedMs = naiveUtc - firstOffset;
  const refinedOffset = timeZoneOffsetMs(new Date(resolvedMs), timeZone);

  if (refinedOffset !== firstOffset) {
    resolvedMs = naiveUtc - refinedOffset;
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(resolvedMs));
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);

  if (
    value("year") !== year ||
    value("month") !== month ||
    value("day") !== day ||
    value("hour") !== hour ||
    value("minute") !== minute
  ) {
    return null;
  }

  return new Date(resolvedMs);
}

/**
 * Format an instant as the "YYYY-MM-DD" calendar date it falls on in
 * `timeZone`. When `timeZone` is null/empty the date is read in UTC.
 */
export function formatZonedDateOnly(
  instant: Date,
  timeZone: string | null,
): string {
  if (!timeZone) {
    return instant.toISOString().slice(0, 10);
  }

  // en-CA renders dates as "YYYY-MM-DD", the format resolveZonedDateTime expects.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** Subtract a whole number of hours from an instant. */
export function subtractHours(instant: Date, hours: number): Date {
  return new Date(instant.getTime() - hours * 60 * 60 * 1000);
}
