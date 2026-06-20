import { describe, expect, it } from "vitest";

import { resolveZonedDateTime, subtractHours } from "@/lib/timezone.js";

describe("resolveZonedDateTime", () => {
  it("resolves a wall-clock time in a fixed-offset zone (IST, no DST)", () => {
    // 18:00 IST (UTC+5:30) == 12:30 UTC
    expect(
      resolveZonedDateTime("2026-06-20", "18:00", "Asia/Kolkata").toISOString(),
    ).toBe("2026-06-20T12:30:00.000Z");
  });

  it("respects summer DST in a transitioning zone (London BST)", () => {
    // June: Europe/London is BST (UTC+1) -> 18:00 local == 17:00 UTC
    expect(
      resolveZonedDateTime(
        "2026-06-20",
        "18:00",
        "Europe/London",
      ).toISOString(),
    ).toBe("2026-06-20T17:00:00.000Z");
  });

  it("respects winter standard time in the same zone (London GMT)", () => {
    // January: Europe/London is GMT (UTC+0) -> 18:00 local == 18:00 UTC
    expect(
      resolveZonedDateTime(
        "2026-01-20",
        "18:00",
        "Europe/London",
      ).toISOString(),
    ).toBe("2026-01-20T18:00:00.000Z");
  });

  it("treats a null timezone as UTC", () => {
    expect(
      resolveZonedDateTime("2026-06-20", "18:00", null).toISOString(),
    ).toBe("2026-06-20T18:00:00.000Z");
  });
});

describe("subtractHours", () => {
  it("subtracts whole hours, crossing a day boundary", () => {
    const fulfillment = new Date("2026-06-20T12:30:00.000Z");
    expect(subtractHours(fulfillment, 24).toISOString()).toBe(
      "2026-06-19T12:30:00.000Z",
    );
  });

  it("returns a new date without mutating the input", () => {
    const fulfillment = new Date("2026-06-20T12:30:00.000Z");
    subtractHours(fulfillment, 5);
    expect(fulfillment.toISOString()).toBe("2026-06-20T12:30:00.000Z");
  });
});
