"use client";

import { Clock3, Info, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Market, OutletOperatingHours } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useAdminOutletAvailability,
  useUpdateAdminOutletAvailability,
} from "@/hooks/admin/use-outlet-availability";
import { getErrorMessage } from "@/lib/error";
import { utcInstantForWallClock } from "@/lib/pre-order-schedule";

const DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;
const DEFAULT_HOURS: OutletOperatingHours = Object.fromEntries(
  DAYS.map((day) => [day, ["09:00-22:00"]]),
) as OutletOperatingHours;
const TIMEZONE_OPTIONS = [
  "Europe/London",
  "Asia/Kolkata",
  "UTC",
  "Europe/Dublin",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Singapore",
] as const;

function timezoneOptions(current: string) {
  return current && !TIMEZONE_OPTIONS.includes(current as (typeof TIMEZONE_OPTIONS)[number])
    ? [current, ...TIMEZONE_OPTIONS]
    : TIMEZONE_OPTIONS;
}

function zonedDateParts(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    weekday: value("weekday").toLowerCase() as (typeof DAYS)[number],
    year: Number(value("year")),
    month: Number(value("month")),
    day: Number(value("day")),
    minutes: Number(value("hour")) * 60 + Number(value("minute")),
  };
}

function addDays(date: Date, days: number) {
  const copy = new Date(date);
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

function parseInterval(interval: string) {
  const [start, end] = interval.split("-");
  const startParts = (start ?? "").split(":").map(Number);
  const endParts = (end ?? "").split(":").map(Number);
  const startHour = startParts[0] ?? NaN;
  const startMinute = startParts[1] ?? NaN;
  const endHour = endParts[0] ?? NaN;
  const endMinute = endParts[1] ?? NaN;
  if (
    !Number.isFinite(startHour) ||
    !Number.isFinite(startMinute) ||
    !Number.isFinite(endHour) ||
    !Number.isFinite(endMinute)
  ) {
    return null;
  }
  return {
    start: startHour * 60 + startMinute,
    end: endHour * 60 + endMinute,
  };
}

function todayIntervalContainsMinute(interval: string, minuteOfDay: number) {
  const parsed = parseInterval(interval);
  if (!parsed || parsed.start === parsed.end) return false;
  if (parsed.end > parsed.start) {
    return parsed.start <= minuteOfDay && minuteOfDay < parsed.end;
  }
  return minuteOfDay >= parsed.start;
}

function yesterdayIntervalContainsMinute(interval: string, minuteOfDay: number) {
  const parsed = parseInterval(interval);
  if (!parsed || parsed.end >= parsed.start) return false;
  return minuteOfDay < parsed.end;
}

function scheduleOpenNow(hours: OutletOperatingHours, timezone: string) {
  try {
    const now = new Date();
    const today = zonedDateParts(now, timezone);
    const yesterday = zonedDateParts(addDays(now, -1), timezone);
    return (
      (hours[today.weekday] ?? []).some((interval) =>
        todayIntervalContainsMinute(interval, today.minutes),
      ) ||
      (hours[yesterday.weekday] ?? []).some((interval) =>
        yesterdayIntervalContainsMinute(interval, today.minutes),
      )
    );
  } catch {
    return false;
  }
}

function resolveCustomCloseUntil(
  value: string,
  timezone: string,
): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  return (
    utcInstantForWallClock(
      Number(year),
      Number(month),
      Number(day),
      Number(hour),
      Number(minute),
      timezone,
    )?.toISOString() ?? null
  );
}

export function OutletAvailabilityCard({ market }: { market: Market }) {
  const query = useAdminOutletAvailability(market);
  const update = useUpdateAdminOutletAvailability(market);
  const [hours, setHours] = useState(DEFAULT_HOURS);
  const [timezone, setTimezone] = useState("");
  const [usingDefaults, setUsingDefaults] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [scheduleConfirmOpen, setScheduleConfirmOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [closeUntil, setCloseUntil] = useState<"next" | "manual" | "custom">(
    "next",
  );
  const [customUntil, setCustomUntil] = useState("");

  useEffect(() => {
    if (!query.data) return;
    setHours(query.data.operatingHours ?? DEFAULT_HOURS);
    setTimezone(query.data.timezone);
    setUsingDefaults(query.data.operatingHours == null);
  }, [query.data]);

  async function patch(
    input: Parameters<typeof update.mutateAsync>[0],
    message: string,
  ): Promise<boolean> {
    try {
      await update.mutateAsync(input);
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Couldn't update outlet availability."),
      );
      return false;
    }
  }

  async function closeOutlet() {
    const customInstant =
      closeUntil === "custom"
        ? resolveCustomCloseUntil(customUntil, timezone)
        : null;
    if (
      closeUntil === "custom" &&
      (!customInstant || new Date(customInstant) <= new Date())
    ) {
      toast.error("Choose a future date and time in the outlet timezone.");
      return;
    }

    const saved = await patch(
      {
        orderingOverride: "closed",
        orderingOverrideReason: reason.trim() || null,
        orderingOverrideUntil:
          closeUntil === "next"
            ? (query.data?.effective.nextOpenAt ?? null)
            : closeUntil === "custom"
              ? customInstant
              : null,
      },
      "Outlet closed for ordering.",
    );
    if (saved) setCloseOpen(false);
  }

  async function saveSchedule() {
    const saved = await patch(
      { operatingHours: hours, timezone },
      "Schedule saved.",
    );
    if (saved) {
      setUsingDefaults(false);
      setScheduleConfirmOpen(false);
    }
  }

  if (query.isPending)
    return (
      <Card>
        <CardContent className="p-6 text-sm text-muted-foreground">
          Loading outlet availability…
        </CardContent>
      </Card>
    );
  if (query.isError || !query.data)
    return (
      <Card>
        <CardContent className="flex items-center justify-between gap-4 p-6">
          <p className="text-sm text-destructive">
            Could not load outlet availability.
          </p>
          <Button variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );

  const data = query.data;
  const effective = data.effective;
  const scheduleWillBeOpenNow = scheduleOpenNow(hours, timezone);
  const scheduleSaveWillCloseNow =
    effective.source === "schedule" && effective.open && !scheduleWillBeOpenNow;
  const transition = effective.nextTransitionAt
    ? new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: effective.timezone,
      }).format(new Date(effective.nextTransitionAt))
    : null;

  return (
    <Card className="border-primary/30 shadow-sm">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="flex items-center gap-2">
                <Clock3 className="size-5 text-primary" />
                Outlet Availability
              </CardTitle>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                aria-label="How outlet availability works"
                onClick={() => setHelpOpen(true)}
              >
                <Info className="size-4" />
              </Button>
            </div>
            <CardDescription className="mt-1">
              Controls outlet ordering. Individual kitchen statuses remain
              unchanged.
            </CardDescription>
          </div>
          <Badge
            className={
              effective.open
                ? "bg-emerald-100 text-emerald-800"
                : "bg-muted text-foreground"
            }
          >
            {effective.open ? "Open" : "Closed"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-2 text-sm sm:grid-cols-3">
          <p>
            <span className="text-muted-foreground">Source:</span>{" "}
            {effective.source === "schedule"
              ? "Automatic schedule"
              : "Manual override"}
          </p>
          <p>
            <span className="text-muted-foreground">Timezone:</span>{" "}
            {effective.timezone}
          </p>
          <p>
            <span className="text-muted-foreground">Next:</span>{" "}
            {transition ??
              (effective.open ? "No scheduled close" : "No scheduled opening")}
          </p>
        </div>
        <div
          className="flex flex-wrap gap-2"
          aria-label="Outlet operating mode"
        >
          <Button
            variant={data.orderingOverride === null ? "default" : "outline"}
            disabled={update.isPending}
            onClick={() =>
              void patch(
                {
                  orderingOverride: null,
                  orderingOverrideUntil: null,
                  orderingOverrideReason: null,
                },
                "Outlet now follows its schedule.",
              )
            }
          >
            Follow schedule
          </Button>
          <Button
            variant={data.orderingOverride === "open" ? "default" : "outline"}
            disabled={update.isPending}
            onClick={() =>
              void patch(
                {
                  orderingOverride: "open",
                  orderingOverrideUntil: null,
                  orderingOverrideReason: null,
                },
                "Outlet opened for ordering.",
              )
            }
          >
            Open now
          </Button>
          <Button
            variant={data.orderingOverride === "closed" ? "default" : "outline"}
            disabled={update.isPending}
            onClick={() => {
              setCloseUntil(effective.nextOpenAt ? "next" : "manual");
              setCloseOpen(true);
            }}
          >
            Close now
          </Button>
        </div>

        <div className="space-y-4 border-t pt-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="outlet-timezone">Schedule timezone</Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger id="outlet-timezone" className="w-64">
                  <SelectValue placeholder="Choose timezone" />
                </SelectTrigger>
                <SelectContent>
                  {timezoneOptions(timezone).map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="max-w-md text-xs text-muted-foreground">
                Times below are interpreted in this outlet timezone. For example,
                08:00 in Europe/London means 8 AM London time, including daylight
                saving changes.
              </p>
            </div>
            {usingDefaults ? (
              <Badge variant="outline">Unsaved default hours</Badge>
            ) : null}
          </div>
          <div className="space-y-3">
            {DAYS.map((day) => (
              <div
                key={day}
                className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[7rem_1fr] sm:items-start"
              >
                <Label className="pt-2 capitalize">{day}</Label>
                <div className="space-y-2">
                  {hours[day].length === 0 ? (
                    <p className="py-2 text-sm text-muted-foreground">Closed</p>
                  ) : (
                    hours[day].map((interval, index) => {
                      const [start, end] = interval.split("-");
                      return (
                        <div
                          key={index}
                          className="flex flex-wrap items-center gap-2"
                        >
                          <Input
                            type="time"
                            value={start}
                            className="w-32"
                            onChange={(e) =>
                              setHours((current) => ({
                                ...current,
                                [day]: current[day].map((value, i) =>
                                  i === index
                                    ? `${e.target.value}-${end}`
                                    : value,
                                ),
                              }))
                            }
                          />
                          <span>to</span>
                          <Input
                            type="time"
                            value={end}
                            className="w-32"
                            onChange={(e) =>
                              setHours((current) => ({
                                ...current,
                                [day]: current[day].map((value, i) =>
                                  i === index
                                    ? `${start}-${e.target.value}`
                                    : value,
                                ),
                              }))
                            }
                          />
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Remove ${day} interval`}
                            onClick={() =>
                              setHours((current) => ({
                                ...current,
                                [day]: current[day].filter(
                                  (_, i) => i !== index,
                                ),
                              }))
                            }
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      );
                    })
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setHours((current) => ({
                        ...current,
                        [day]: [...current[day], "09:00-17:00"],
                      }))
                    }
                  >
                    <Plus className="size-4" />
                    Add interval
                  </Button>
                </div>
              </div>
            ))}
          </div>
          <Button
            disabled={update.isPending || !timezone.trim()}
            onClick={() => setScheduleConfirmOpen(true)}
          >
            Save schedule
          </Button>
        </div>
      </CardContent>

      <Dialog open={scheduleConfirmOpen} onOpenChange={setScheduleConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save outlet schedule?</DialogTitle>
            <DialogDescription>
              This updates the automatic weekly opening hours for the outlet.
              Kitchen statuses and menu-item availability are not changed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              The outlet will follow these hours in <strong>{timezone}</strong> as
              soon as you save.
            </p>
            {scheduleSaveWillCloseNow ? (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-amber-950">
                The outlet is currently open, but the edited schedule is closed
                for the current day and time. Saving now will immediately close
                delivery and takeaway ordering until the next open interval.
                Preorders still follow the preorder slot rules unless you use
                Close now.
              </div>
            ) : scheduleWillBeOpenNow ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-950">
                The edited schedule is open at the current time, so the outlet
                should remain open after saving unless a manual override is set.
              </div>
            ) : (
              <div className="rounded-2xl border border-border bg-muted/40 p-3 text-foreground">
                The edited schedule does not open the outlet at the current day
                and time. This is not an immediate-closure warning unless the
                outlet is currently open.
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setScheduleConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button disabled={update.isPending} onClick={() => void saveSchedule()}>
              Save schedule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close outlet ordering?</DialogTitle>
            <DialogDescription>
              This blocks instant and preorder ordering until the override ends.
              Kitchen statuses are not changed.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="closure-reason">Reason (optional)</Label>
              <Input
                id="closure-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="For example, maintenance"
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Duration</legend>
              {effective.nextOpenAt ? (
                <label className="flex gap-2 text-sm">
                  <input
                    type="radio"
                    checked={closeUntil === "next"}
                    onChange={() => setCloseUntil("next")}
                  />
                  Until next scheduled opening
                </label>
              ) : null}
              <label className="flex gap-2 text-sm">
                <input
                  type="radio"
                  checked={closeUntil === "custom"}
                  onChange={() => setCloseUntil("custom")}
                />
                Until a date and time
              </label>
              {closeUntil === "custom" ? (
                <Input
                  type="datetime-local"
                  value={customUntil}
                  onChange={(e) => setCustomUntil(e.target.value)}
                />
              ) : null}
              <label className="flex gap-2 text-sm">
                <input
                  type="radio"
                  checked={closeUntil === "manual"}
                  onChange={() => setCloseUntil("manual")}
                />
                Until manually reopened
              </label>
            </fieldset>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={
                update.isPending || (closeUntil === "custom" && !customUntil)
              }
              onClick={() => void closeOutlet()}
            >
              Close outlet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-h-[85vh] max-w-[min(92vw,56rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>How outlet availability works</DialogTitle>
            <DialogDescription>
              This is the outlet-level ordering gate. It is enforced by the API
              during menu, cart, checkout, and order creation checks.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-5 text-sm text-muted-foreground">
            <section className="space-y-2">
              <h3 className="font-medium text-foreground">Precedence</h3>
              <ol className="list-decimal space-y-1 pl-5">
                <li>Inactive or decommissioned outlets are unavailable.</li>
                <li>Close now overrides the weekly schedule and blocks orders.</li>
                <li>Open now overrides the weekly schedule and opens the outlet.</li>
                <li>
                  Follow schedule uses the weekly hours in the outlet timezone.
                </li>
                <li>
                  Kitchen, item, fulfillment, and delivery-zone rules still apply
                  underneath.
                </li>
              </ol>
            </section>

            <section className="space-y-2">
              <h3 className="font-medium text-foreground">
                What each control does
              </h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <div className="rounded-lg border p-3">
                  <p className="font-medium text-foreground">Follow schedule</p>
                  <p>Uses the saved weekly opening hours automatically.</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="font-medium text-foreground">Open now</p>
                  <p>Temporarily allows outlet ordering outside normal hours.</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="font-medium text-foreground">Close now</p>
                  <p>Blocks instant orders and future preorders globally.</p>
                </div>
              </div>
            </section>

            <section className="space-y-2">
              <h3 className="font-medium text-foreground">Important behavior</h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Closing the outlet does not bulk-update kitchen records.
                  Kitchen statuses stay intact and resume as they were when the
                  outlet reopens.
                </li>
                <li>
                  Open now does not reopen individually closed kitchens or
                  unavailable menu items.
                </li>
                <li>
                  Outside normal hours, instant ordering is blocked, but future
                  preorders can still be accepted when a valid slot exists.
                </li>
                <li>
                  Close now is an emergency/global closure and blocks both
                  instant orders and preorders until the override ends.
                </li>
              </ul>
            </section>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
