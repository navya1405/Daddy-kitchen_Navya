"use client";

import { useState } from "react";
import { CalendarPlus, Trash2 } from "lucide-react";

import type {
  AdminPreOrderTemplateDto,
  AdminPublishPreOrderTemplateInput,
  AdminPublishPreOrderTemplateResultDto,
} from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  expandWeeklyRecurrence,
  toOptionalInt,
  WEEKDAY_LABELS,
} from "@/lib/preorder";
import {
  clearFieldError,
  FIELD_LIMITS,
  hasFieldErrors,
} from "@/lib/form-validation";
import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { cn } from "@/lib/utils";

type StagedDate = {
  fulfillmentDate: string;
  slotTime: string;
  advanceCapacity: string;
  payLaterCapacity: string;
  bookingCutoffHoursBefore: string;
};

function newStaged(fulfillmentDate: string, slotTime: string): StagedDate {
  return {
    fulfillmentDate,
    slotTime,
    advanceCapacity: "",
    payLaterCapacity: "",
    bookingCutoffHoursBefore: "",
  };
}

function todayDateInputValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function stagedKey(entry: Pick<StagedDate, "fulfillmentDate" | "slotTime">) {
  return `${entry.fulfillmentDate}-${entry.slotTime}`;
}

function hasDuplicateStagedDates(dates: StagedDate[]) {
  const seen = new Set<string>();
  for (const entry of dates) {
    const key = stagedKey(entry);
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

/** Build the publish payload, attaching an overrides object only when set. */
function toPublishInput(
  dates: StagedDate[],
): AdminPublishPreOrderTemplateInput {
  return {
    dates: dates.map((entry) => {
      const overrides = {
        advanceCapacity: toOptionalInt(entry.advanceCapacity),
        payLaterCapacity: toOptionalInt(entry.payLaterCapacity),
        bookingCutoffHoursBefore: toOptionalInt(entry.bookingCutoffHoursBefore),
      };
      const hasOverride = Object.values(overrides).some((v) => v !== null);
      return {
        fulfillmentDate: entry.fulfillmentDate,
        slotTime: entry.slotTime,
        ...(hasOverride ? { overrides } : {}),
      };
    }),
  };
}

const RESULT_STYLES: Record<string, string> = {
  created: "text-emerald-700",
  skipped: "text-amber-700",
  failed: "text-rose-700",
};

export function PublishDialog({
  template,
  open,
  onOpenChange,
  isPublishing,
  result,
  onPublish,
  onReset,
}: {
  template: AdminPreOrderTemplateDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPublishing: boolean;
  result: AdminPublishPreOrderTemplateResultDto | null;
  onPublish: (input: AdminPublishPreOrderTemplateInput) => void;
  onReset: () => void;
}) {
  const [defaultTime, setDefaultTime] = useState("18:00");
  const [singleDate, setSingleDate] = useState("");
  const [recurStart, setRecurStart] = useState("");
  const [recurWeekday, setRecurWeekday] = useState("6");
  const [recurCount, setRecurCount] = useState("4");
  const [dates, setDates] = useState<StagedDate[]>([]);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});
  const todayDate = todayDateInputValue();

  function addSingle() {
    if (!singleDate) return;
    if (singleDate < todayDate) {
      setFieldErrors({
        dates:
          "Pre-order slots can only be published for today or a future date.",
      });
      return;
    }
    const nextDate = newStaged(singleDate, defaultTime);
    if (dates.some((d) => stagedKey(d) === stagedKey(nextDate))) {
      setFieldErrors({ dates: "This date and time is already staged." });
      return;
    }
    if (dates.length >= FIELD_LIMITS.preOrderPublishDates) {
      setFieldErrors({
        dates: `You can publish up to ${FIELD_LIMITS.preOrderPublishDates} dates at once.`,
      });
      return;
    }
    setDates((prev) =>
      [...prev, nextDate].sort(
        (a, b) =>
          a.fulfillmentDate.localeCompare(b.fulfillmentDate) ||
          a.slotTime.localeCompare(b.slotTime),
      ),
    );
    setSingleDate("");
    setFieldErrors((prev) => clearFieldError(prev, "dates"));
  }

  function generateRecurrence() {
    const generated = expandWeeklyRecurrence(
      recurStart,
      Number.parseInt(recurWeekday, 10),
      Number.parseInt(recurCount, 10) || 0,
    ).filter((date) => date >= todayDate);
    if (generated.length === 0) {
      setFieldErrors({
        dates:
          "Recurrence must start today or later and include at least one eligible date.",
      });
      return;
    }
    const existing = new Set(dates.map(stagedKey));
    const merged = [...dates];
    let stoppedAtLimit = false;
    for (const date of generated) {
      if (merged.length >= FIELD_LIMITS.preOrderPublishDates) {
        stoppedAtLimit = true;
        break;
      }
      const nextDate = newStaged(date, defaultTime);
      if (!existing.has(stagedKey(nextDate))) merged.push(nextDate);
    }
    setDates(
      merged.sort(
        (a, b) =>
          a.fulfillmentDate.localeCompare(b.fulfillmentDate) ||
          a.slotTime.localeCompare(b.slotTime),
      ),
    );
    setFieldErrors((prev) =>
      stoppedAtLimit
        ? {
            ...prev,
            dates: `You can publish up to ${FIELD_LIMITS.preOrderPublishDates} dates at once.`,
          }
        : clearFieldError(prev, "dates"),
    );
  }

  function patchDate(index: number, patch: Partial<StagedDate>) {
    setDates((prev) =>
      prev.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)),
    );
    if ("slotTime" in patch) {
      setFieldErrors((prev) =>
        clearFieldError(clearFieldError(prev, "slotTimes"), "dates"),
      );
    }
  }

  function removeDate(index: number) {
    setDates((prev) => prev.filter((_, i) => i !== index));
  }

  function handlePublish() {
    const nextErrors: Record<string, string | undefined> = {
      dates:
        dates.length === 0
          ? "Add at least one date to publish."
          : dates.length > FIELD_LIMITS.preOrderPublishDates
            ? `You can publish up to ${FIELD_LIMITS.preOrderPublishDates} dates at once.`
            : hasDuplicateStagedDates(dates)
              ? "Each staged row needs a unique date and time."
            : undefined,
      slotTimes: dates.some((d) => !d.slotTime)
        ? "Every date needs a slot time."
        : undefined,
      pastDates: dates.some((d) => d.fulfillmentDate < todayDate)
        ? "Remove past dates before publishing."
        : undefined,
    };
    setFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) return;
    onPublish(toPublishInput(dates));
  }

  function handleOpenChange(next: boolean) {
    if (!next) {
      // Reset everything when the dialog closes.
      setDates([]);
      setSingleDate("");
      setRecurStart("");
      setFieldErrors({});
      onReset();
    }
    onOpenChange(next);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Publish “{template.name}”</DialogTitle>
          <DialogDescription>
            Fan this template out to one or many dates. Each published slot is
            independent — editing the template later won’t change them.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <PublishResult result={result} />
        ) : (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
              <div className="space-y-1.5">
                <Label>Default time</Label>
                <Input
                  type="time"
                  value={defaultTime}
                  onChange={(event) => setDefaultTime(event.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <p className="text-sm font-medium">Add a single date</p>
                <div className="flex gap-2">
                  <Input
                    type="date"
                    min={todayDate}
                    value={singleDate}
                    onChange={(event) => {
                      setSingleDate(event.target.value);
                      setFieldErrors((prev) => clearFieldError(prev, "dates"));
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addSingle}
                    disabled={!singleDate}
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Weekly recurrence</p>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    min={todayDate}
                    value={recurStart}
                    onChange={(event) => {
                      setRecurStart(event.target.value);
                      setFieldErrors((prev) => clearFieldError(prev, "dates"));
                    }}
                  />
                  <Select value={recurWeekday} onValueChange={setRecurWeekday}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WEEKDAY_LABELS.map((label, index) => (
                        <SelectItem key={label} value={index.toString()}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    min={1}
                    max={52}
                    value={recurCount}
                    onChange={(event) => setRecurCount(event.target.value)}
                    placeholder="Occurrences"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={generateRecurrence}
                    disabled={!recurStart}
                  >
                    Generate
                  </Button>
                </div>
              </div>
            </div>

            {dates.length === 0 ? (
              <div className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No dates staged yet. Add a date or generate a recurrence.
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  {dates.length} date{dates.length === 1 ? "" : "s"} to publish
                  <span className="ml-2 font-normal text-muted-foreground">
                    (override fields are optional — blank uses the template
                    default)
                  </span>
                </p>
                <div className="overflow-x-auto rounded-md border border-border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left">Date</th>
                        <th className="px-3 py-2 text-left">Time</th>
                        <th className="px-3 py-2 text-left">Adv cap</th>
                        <th className="px-3 py-2 text-left">PL cap</th>
                        <th className="px-3 py-2 text-left">Cutoff h</th>
                        <th className="px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {dates.map((entry, index) => (
                        <tr
                          key={stagedKey(entry)}
                          className="border-t border-border"
                        >
                          <td className="px-3 py-2 font-medium">
                            {entry.fulfillmentDate}
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="time"
                              className={cn(
                                "h-8 w-28",
                                fieldErrorInputClass(
                                  Boolean(fieldErrors.slotTimes && !entry.slotTime),
                                ),
                              )}
                              value={entry.slotTime}
                              aria-invalid={Boolean(
                                fieldErrors.slotTimes && !entry.slotTime,
                              )}
                              onChange={(event) =>
                                patchDate(index, { slotTime: event.target.value })
                              }
                            />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="number"
                              min={0}
                              className="h-8 w-20"
                              value={entry.advanceCapacity}
                              onChange={(event) =>
                                patchDate(index, {
                                  advanceCapacity: event.target.value,
                                })
                              }
                            />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="number"
                              min={0}
                              className="h-8 w-20"
                              value={entry.payLaterCapacity}
                              onChange={(event) =>
                                patchDate(index, {
                                  payLaterCapacity: event.target.value,
                                })
                              }
                            />
                          </td>
                          <td className="px-3 py-2">
                            <Input
                              type="number"
                              min={0}
                              className="h-8 w-20"
                              value={entry.bookingCutoffHoursBefore}
                              onChange={(event) =>
                                patchDate(index, {
                                  bookingCutoffHoursBefore: event.target.value,
                                })
                              }
                            />
                          </td>
                          <td className="px-3 py-2 text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={() => removeDate(index)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <FieldError message={fieldErrors.slotTimes} />
                <FieldError message={fieldErrors.pastDates} />
              </div>
            )}
            <FieldError message={fieldErrors.dates} />

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handlePublish}
                disabled={isPublishing || dates.length === 0}
                className="gap-1"
              >
                <CalendarPlus className="size-4" />
                Publish {dates.length || ""}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function PublishResult({
  result,
}: {
  result: AdminPublishPreOrderTemplateResultDto;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <Badge variant="outline" className="text-emerald-700">
          {result.createdCount} created
        </Badge>
        <Badge variant="outline" className="text-amber-700">
          {result.skippedCount} skipped
        </Badge>
        <Badge variant="outline" className="text-rose-700">
          {result.failedCount} failed
        </Badge>
      </div>
      <div className="overflow-hidden rounded-md border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Date</th>
              <th className="px-3 py-2 text-left">Time</th>
              <th className="px-3 py-2 text-left">Status</th>
              <th className="px-3 py-2 text-left">Detail</th>
            </tr>
          </thead>
          <tbody>
            {result.results.map((entry) => (
              <tr
                key={`${entry.fulfillmentDate}-${entry.slotTime}`}
                className="border-t border-border"
              >
                <td className="px-3 py-2 font-medium">
                  {entry.fulfillmentDate}
                </td>
                <td className="px-3 py-2">{entry.slotTime}</td>
                <td
                  className={`px-3 py-2 font-medium ${RESULT_STYLES[entry.status] ?? ""}`}
                >
                  {entry.status}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {entry.reason ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
