import { describe, expect, it } from "vitest";

import { evaluateOutletAvailability } from "@/modules/outlet-availability/outlet-availability.js";

const schedule = Object.fromEntries(
  [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ].map((day) => [day, ["08:00-22:30"]]),
);
const base = {
  isActive: true,
  timezone: "Europe/London",
  operatingHours: schedule,
  orderingOverride: null,
  orderingOverrideUntil: null,
} as const;

describe("evaluateOutletAvailability", () => {
  it("opens and closes from the outlet-local weekly schedule", () => {
    const open = evaluateOutletAvailability({
      ...base,
      now: new Date("2026-07-20T11:00:00Z"),
    });
    expect(open.instantOrderingOpen).toBe(true);
    expect(open.nextTransitionAt).toBe("2026-07-20T21:30:00.000Z");
    const closed = evaluateOutletAvailability({
      ...base,
      now: new Date("2026-07-20T23:00:00Z"),
    });
    expect(closed.reason).toBe("scheduled_closed");
    expect(closed.preorderOrderingOpen).toBe(true);
    expect(closed.nextOpenAt).toBe("2026-07-21T07:00:00.000Z");
    expect(closed.nextTransitionAt).toBe("2026-07-21T07:00:00.000Z");
  });

  it("supports overnight intervals", () => {
    const overnight = { ...schedule, monday: ["20:00-02:00"] };
    expect(
      evaluateOutletAvailability({
        ...base,
        operatingHours: overnight,
        now: new Date("2026-07-21T00:00:00Z"),
      }).open,
    ).toBe(true);
  });

  it("omits nonexistent DST boundaries instead of opening at the wrong time", () => {
    const springForward = {
      ...schedule,
      sunday: ["01:30-03:00"],
    };
    const availability = evaluateOutletAvailability({
      ...base,
      operatingHours: springForward,
      now: new Date("2026-03-29T00:45:00Z"),
    });

    expect(availability.open).toBe(false);
    expect(availability.nextOpenAt).toBe("2026-03-30T07:00:00.000Z");
  });

  it("merges overlapping intervals before calculating transitions", () => {
    const overlapping = {
      ...schedule,
      monday: ["09:00-12:00", "11:00-17:00"],
    };
    const availability = evaluateOutletAvailability({
      ...base,
      operatingHours: overlapping,
      now: new Date("2026-07-20T10:30:00Z"),
    });

    expect(availability.open).toBe(true);
    expect(availability.nextTransitionAt).toBe("2026-07-20T16:00:00.000Z");
    expect(availability.nextOpenAt).toBe("2026-07-21T07:00:00.000Z");
  });

  it("blocks both instant and preorder carts during a manual closure and ignores expired overrides", () => {
    const now = new Date("2026-07-20T23:00:00Z");
    const manuallyClosed = evaluateOutletAvailability({
      ...base,
      orderingOverride: "closed",
      now,
    });
    expect(manuallyClosed.instantOrderingOpen).toBe(false);
    expect(manuallyClosed.preorderOrderingOpen).toBe(false);
    expect(manuallyClosed.reason).toBe("manual_closed");
    expect(
      evaluateOutletAvailability({ ...base, orderingOverride: "open", now })
        .instantOrderingOpen,
    ).toBe(true);
    const expired = evaluateOutletAvailability({
      ...base,
      orderingOverride: "open",
      orderingOverrideUntil: new Date("2026-07-20T22:00:00Z"),
      now,
    });
    expect(expired.instantOrderingOpen).toBe(false);
    expect(expired.source).toBe("schedule");
    expect(expired.nextTransitionAt).toBe("2026-07-21T07:00:00.000Z");
  });

  it("evaluates in IANA timezones", () => {
    expect(
      evaluateOutletAvailability({
        ...base,
        timezone: "Asia/Kolkata",
        now: new Date("2026-07-20T03:00:00Z"),
      }).open,
    ).toBe(true);
  });
});
