import type { Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

/** Advance notice before the selected slot (market-local wall comparison). */
export const PREORDER_LEAD_MS = 5 * 60 * 60 * 1000;

/** First / last pickup slot (minutes from midnight, wall clock in outlet TZ). */
const SLOT_FIRST = 11 * 60 + 0;
const SLOT_LAST = 21 * 60 + 30;
const STEP = 30;

export const PREORDER_DAY_RANGE = 7;

export type ZonedParts = {
  y: number;
  mo: number;
  d: number;
  h: number;
  min: number;
};

export function marketTimeZone(market: Market): string {
  return marketDefaults[market].timezone;
}

// Constructing an `Intl.DateTimeFormat` is expensive (ICU init); reuse one per
// time zone instead of building a fresh instance on every call.
const zonedFormatterCache = new Map<string, Intl.DateTimeFormat>();

function zonedFormatter(timeZone: string): Intl.DateTimeFormat {
  let fmt = zonedFormatterCache.get(timeZone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    zonedFormatterCache.set(timeZone, fmt);
  }
  return fmt;
}

function partsInTz(utcMillis: number, timeZone: string): ZonedParts {
  const parts = zonedFormatter(timeZone).formatToParts(new Date(utcMillis));
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    +(parts.find((p) => p.type === type)?.value ?? NaN);

  const y = pick("year");
  const mo = pick("month");
  const d = pick("day");
  const h = pick("hour");
  const min = pick("minute");
  if ([y, mo, d, h, min].some(Number.isNaN)) {
    return { y: 1970, mo: 1, d: 1, h: 0, min: 0 };
  }
  return { y, mo, d, h, min };
}

/** Time-zone offset (tz wall clock − UTC) at a given instant, in whole minutes of ms. */
function tzOffsetMsAt(utcMillis: number, timeZone: string): number {
  const p = partsInTz(utcMillis, timeZone);
  const wallAsUtc = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.min);
  const minuteFloor = Math.floor(utcMillis / 60_000) * 60_000;
  return wallAsUtc - minuteFloor;
}

/**
 * Inverse of zoned formatter: UTC instant matching given wall-clock in IANA TZ.
 *
 * Computes the instant directly from the zone offset (two `formatToParts`
 * calls, with a refine pass to settle DST boundaries) instead of scanning the
 * day minute-by-minute. Returns null for wall-clock times that don't exist
 * (e.g. inside a DST spring-forward gap), matching the previous semantics.
 */
export function utcInstantForWallClock(
  y: number,
  mo: number,
  da: number,
  h: number,
  mi: number,
  timeZone: string,
): Date | null {
  const wallAsUtc = Date.UTC(y, mo - 1, da, h, mi);
  const offset = tzOffsetMsAt(wallAsUtc, timeZone);
  let ms = wallAsUtc - offset;
  const refined = tzOffsetMsAt(ms, timeZone);
  if (refined !== offset) {
    ms = wallAsUtc - refined;
  }
  const check = partsInTz(ms, timeZone);
  if (
    check.y !== y ||
    check.mo !== mo ||
    check.d !== da ||
    check.h !== h ||
    check.min !== mi
  ) {
    return null;
  }
  return new Date(ms);
}

/** YYYY-MM-DD for calendar "today" in `timeZone` at instant `nowMs`. */
export function calendarYmdInZone(nowMs: number, timeZone: string): string {
  const p = partsInTz(nowMs, timeZone);
  return `${p.y}-${String(p.mo).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** Every fixed pickup slot label (HH:MM). */
export function allPreorderSlotLabels(): string[] {
  const out: string[] = [];
  for (let m = SLOT_FIRST; m <= SLOT_LAST; m += STEP) {
    const h = Math.floor(m / 60);
    const mi = m % 60;
    out.push(`${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`);
  }
  return out;
}

function parseSlotLabel(hm: string): [number, number] | null {
  const ok = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hm);
  if (!ok) return null;
  return [+ok[1]!, +ok[2]!];
}

/** Slots permitted for `calendarYmd` given lead-time vs `nowMs`. */
export function eligibleSlotsForCalendarDay(
  calendarYmd: string,
  timeZone: string,
  nowMs: number,
): string[] {
  const [yStr, moStr, dStr] = calendarYmd.split("-");
  const y = +yStr!;
  const mo = +moStr!;
  const d = +dStr!;
  if (!Number.isFinite(y + mo + d)) return [];

  const todayYmd = calendarYmdInZone(nowMs, timeZone);
  const minStartUtc =
    todayYmd === calendarYmd
      ? nowMs + PREORDER_LEAD_MS
      : Number.NEGATIVE_INFINITY;

  return allPreorderSlotLabels().filter((slot) => {
    const hhmm = parseSlotLabel(slot);
    if (!hhmm) return false;
    const inst = utcInstantForWallClock(y, mo, d, hhmm[0], hhmm[1], timeZone);
    if (!inst) return false;
    return inst.getTime() >= minStartUtc - 999;
  });
}

export function earliestPreorderCalendarDay(
  timeZone: string,
  nowMs: number,
): string {
  let probe = calendarYmdInZone(nowMs, timeZone);
  for (let i = 0; i < 8; i++) {
    if (eligibleSlotsForCalendarDay(probe, timeZone, nowMs).length > 0) {
      return probe;
    }
    const segs = probe.split("-");
    const y = +segs[0]!;
    const mo = +segs[1]!;
    const d = +segs[2]!;
    if (!Number.isFinite(y + mo + d)) return probe;
    const noon = utcInstantForWallClock(y, mo, d, 12, 0, timeZone);
    if (!noon) return probe;
    probe = calendarYmdInZone(noon.getTime() + 24 * 60 * 60 * 1000, timeZone);
  }
  return probe;
}

export function latestPreorderCalendarDay(
  timeZone: string,
  nowMs: number,
): string {
  return calendarYmdInZone(
    nowMs + PREORDER_DAY_RANGE * 24 * 60 * 60 * 1000,
    timeZone,
  );
}

export function isValidPreorderDateParam(
  ymd: string,
  timeZone: string,
  nowMs: number,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const minDay = earliestPreorderCalendarDay(timeZone, nowMs);
  const maxDay = latestPreorderCalendarDay(timeZone, nowMs);
  return ymd >= minDay && ymd <= maxDay;
}

/** First eligible slot HH:MM after lead rules, else null. */
export function defaultPreorderSlotForDay(
  calendarYmd: string,
  timeZone: string,
  nowMs: number,
): string | null {
  const list = eligibleSlotsForCalendarDay(calendarYmd, timeZone, nowMs);
  return list[0] ?? null;
}

/** Outlet/explore deep links for server-validated preorder context */
export function preorderUrlSearchParams(args: {
  date: string;
  slot?: string | null;
}): string {
  const p = new URLSearchParams({
    mode: "preorder",
    date: args.date,
  });
  const s = args.slot?.trim();
  if (s) p.set("slot", s);
  return `?${p.toString()}`;
}

export function formatPreorderSummary(
  locale: string,
  timeZone: string,
  calendarYmd: string,
  slotHm: string,
): string | null {
  const [yStr, moStr, dStr] = calendarYmd.split("-");
  const y = +yStr!;
  const mo = +moStr!;
  const d = +dStr!;
  const hhmm = parseSlotLabel(slotHm);
  if (!Number.isFinite(y + mo + d) || !hhmm) return null;
  const inst = utcInstantForWallClock(y, mo, d, hhmm[0], hhmm[1], timeZone);
  if (!inst) return null;

  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone,
    }).format(inst);
  } catch {
    return `${calendarYmd} · ${slotHm}`;
  }
}
