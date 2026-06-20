import type {
  AdminPreOrderSlotDto,
  AdminPreOrderTemplateDto,
  PreOrderDepositType,
  PreOrderMode,
} from "@repo/shared";

/** Convert a `datetime-local` value to an ISO string, or null when empty. */
export function toIsoOrNull(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

/** Parse an optional integer text input, returning null when blank. */
export function toOptionalInt(value: string): number | null {
  return value.trim() ? Number.parseInt(value, 10) : null;
}

export function modeLabel(mode: PreOrderMode): string {
  if (mode === "both") return "Advance + pay later";
  if (mode === "advance") return "Advance";
  return "Pay later";
}

// ---------------------------------------------------------------------------
// Deposit form state + conversions
//
// The API stores deposits as minor units (cents) for fixed amounts and basis
// points (1% = 100bps) for percentages. The form works in human units (major
// currency, whole percent), so all the conversion lives here in one place.
// ---------------------------------------------------------------------------

export type DepositFormState = {
  depositType: PreOrderDepositType | "none";
  depositValueMajor: string;
  depositPercent: string;
};

export const emptyDeposit: DepositFormState = {
  depositType: "none",
  depositValueMajor: "",
  depositPercent: "",
};

export type DepositPayload = {
  depositType: PreOrderDepositType | null;
  depositValueMinor: number | null;
  depositBasisPoints: number | null;
};

/** Build the API deposit payload from form state. */
export function buildDepositPayload(form: DepositFormState): DepositPayload {
  const depositType = form.depositType === "none" ? null : form.depositType;
  return {
    depositType,
    depositValueMinor:
      depositType === "fixed_amount" && form.depositValueMajor.trim()
        ? Math.round(Number.parseFloat(form.depositValueMajor) * 100)
        : null,
    depositBasisPoints:
      depositType === "percentage" && form.depositPercent.trim()
        ? Math.round(Number.parseFloat(form.depositPercent) * 100)
        : null,
  };
}

/** Hydrate deposit form state from a stored deposit (for edit flows). */
export function depositStateFromValues(values: {
  depositType: PreOrderDepositType | null;
  depositValueMinor: number | null;
  depositBasisPoints: number | null;
}): DepositFormState {
  return {
    depositType: values.depositType ?? "none",
    depositValueMajor:
      values.depositValueMinor == null
        ? ""
        : (values.depositValueMinor / 100).toString(),
    depositPercent:
      values.depositBasisPoints == null
        ? ""
        : (values.depositBasisPoints / 100).toString(),
  };
}

export function depositLabel(values: {
  depositType: PreOrderDepositType | null;
  depositValueMinor: number | null;
  depositBasisPoints: number | null;
}): string {
  if (values.depositType === "fixed_amount") {
    return values.depositValueMinor == null
      ? "Fixed"
      : `${(values.depositValueMinor / 100).toFixed(2)}`;
  }
  if (values.depositType === "percentage") {
    return values.depositBasisPoints == null
      ? "Percentage"
      : `${(values.depositBasisPoints / 100).toFixed(2)}%`;
  }
  return "None";
}

// ---------------------------------------------------------------------------
// Template form state
//
// A template mirrors a slot's config minus the date, with cutoffs entered as
// relative offsets (hours before fulfillment). Numeric fields are kept as text
// while editing and converted to the API payload on submit.
// ---------------------------------------------------------------------------

export type TemplateFormState = {
  code: string;
  name: string;
  mode: PreOrderMode;
  deposit: DepositFormState;
  advanceCapacity: string;
  payLaterCapacity: string;
  bookingCutoffHoursBefore: string;
  amendmentCutoffHoursBefore: string;
  cancellationWindowHours: string;
  isActive: boolean;
};

export const emptyTemplateForm: TemplateFormState = {
  code: "",
  name: "",
  mode: "both",
  deposit: emptyDeposit,
  advanceCapacity: "",
  payLaterCapacity: "",
  bookingCutoffHoursBefore: "",
  amendmentCutoffHoursBefore: "",
  cancellationWindowHours: "",
  isActive: true,
};

/** Hydrate the template form from an existing template (edit flow). */
export function templateFormFromDto(
  template: AdminPreOrderTemplateDto,
): TemplateFormState {
  const toText = (value: number | null) =>
    value == null ? "" : value.toString();
  return {
    code: template.code,
    name: template.name,
    mode: template.mode,
    deposit: depositStateFromValues(template),
    advanceCapacity: toText(template.advanceCapacity),
    payLaterCapacity: toText(template.payLaterCapacity),
    bookingCutoffHoursBefore: toText(template.bookingCutoffHoursBefore),
    amendmentCutoffHoursBefore: toText(template.amendmentCutoffHoursBefore),
    cancellationWindowHours: toText(template.cancellationWindowHours),
    isActive: template.isActive,
  };
}

/** Build the create/update template payload from form state. */
export function buildTemplatePayload(form: TemplateFormState) {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    mode: form.mode,
    ...buildDepositPayload(form.deposit),
    advanceCapacity: toOptionalInt(form.advanceCapacity),
    payLaterCapacity: toOptionalInt(form.payLaterCapacity),
    bookingCutoffHoursBefore: toOptionalInt(form.bookingCutoffHoursBefore),
    amendmentCutoffHoursBefore: toOptionalInt(form.amendmentCutoffHoursBefore),
    cancellationWindowHours: toOptionalInt(form.cancellationWindowHours),
    isActive: form.isActive,
  };
}

// ---------------------------------------------------------------------------
// Publish helpers
// ---------------------------------------------------------------------------

/** A single date the admin intends to publish to, with its slot time. */
export type PublishDateEntry = { fulfillmentDate: string; slotTime: string };

const DAY_MS = 24 * 60 * 60 * 1000;

/** Format a "YYYY-MM-DD" date as a local ISO date string. */
function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Expand a weekly recurrence into a concrete list of dates. Starting from
 * `startDate` (a "YYYY-MM-DD" string), step forward `weekday` occurrences a week
 * apart for `occurrences` total. Purely a generator — nothing recurring is
 * stored. Returns [] for invalid input.
 */
export function expandWeeklyRecurrence(
  startDate: string,
  weekday: number,
  occurrences: number,
): string[] {
  if (!startDate || occurrences < 1) return [];
  const start = new Date(`${startDate}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) return [];

  // Advance to the first matching weekday on or after the start date.
  const offset = (weekday - start.getUTCDay() + 7) % 7;
  const first = new Date(start.getTime() + offset * DAY_MS);

  return Array.from({ length: occurrences }, (_, index) =>
    toDateString(new Date(first.getTime() + index * 7 * DAY_MS)),
  );
}

export const WEEKDAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// ---------------------------------------------------------------------------
// Slot display helpers
// ---------------------------------------------------------------------------

/** "2026-06-20" + "18:00" → "20 Jun 2026 · 18:00" (date-only when no time). */
export function slotDateTimeLabel(slot: {
  fulfillmentDate: string;
  slotTime: string | null;
}): string {
  const date = new Date(`${slot.fulfillmentDate}T00:00:00.000Z`);
  const dateLabel = Number.isNaN(date.getTime())
    ? slot.fulfillmentDate
    : date.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
  return slot.slotTime ? `${dateLabel} · ${slot.slotTime}` : dateLabel;
}

/**
 * Compact "booked / capacity (remaining left)" label for one booking mode.
 * Uncapped capacity (null) reads as "N booked · Unlimited".
 */
export function capacityLabel(
  booked: number,
  capacity: number | null,
  remaining: number | null,
): string {
  if (capacity == null) return `${booked} booked · Unlimited`;
  return `${booked}/${capacity} (${remaining ?? 0} left)`;
}

export type SlotBookingStatus = "open" | "closed" | "paused";

/**
 * Resolve a published slot's booking status: paused when deactivated, closed
 * once the order cutoff has passed, otherwise open.
 */
export function slotBookingStatus(
  slot: Pick<AdminPreOrderSlotDto, "isActive" | "orderCutoffAt">,
  now: Date = new Date(),
): SlotBookingStatus {
  if (!slot.isActive) return "paused";
  if (slot.orderCutoffAt && new Date(slot.orderCutoffAt) < now) {
    return "closed";
  }
  return "open";
}
