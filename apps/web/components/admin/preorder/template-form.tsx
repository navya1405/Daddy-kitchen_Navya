"use client";

import { Plus } from "lucide-react";

import {
  DepositFields,
  PreOrderModeSelect,
  TextField,
} from "@/components/admin/preorder/form-fields";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { TemplateFormState } from "@/lib/preorder";

/**
 * Create / edit form for a pre-order template. Cutoffs are entered as relative
 * offsets (hours before fulfillment); publish resolves them per date.
 */
export function TemplateForm({
  form,
  setForm,
  isSubmitting,
  isEditing,
  onSubmit,
}: {
  form: TemplateFormState;
  setForm: (next: TemplateFormState) => void;
  isSubmitting: boolean;
  isEditing: boolean;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <TextField
          label="Code"
          value={form.code}
          onChange={(code) => setForm({ ...form, code })}
          required
        />
        <TextField
          label="Name"
          value={form.name}
          onChange={(name) => setForm({ ...form, name })}
          required
        />
        <div className="space-y-1.5">
          <Label>Mode</Label>
          <PreOrderModeSelect
            value={form.mode}
            onChange={(mode) => setForm({ ...form, mode })}
          />
        </div>
      </div>
      <details className="rounded-2xl border border-border bg-muted/30 p-3">
        <summary className="cursor-pointer text-sm font-medium text-foreground">
          Advanced settings
          <span className="ml-2 font-normal text-muted-foreground">
            deposit, capacity, cutoffs
          </span>
        </summary>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <DepositFields
            value={form.deposit}
            onChange={(deposit) => setForm({ ...form, deposit })}
          />
          <TextField
            label="Advance capacity"
            type="number"
            placeholder="Unlimited"
            description="Blank = unlimited advance bookings."
            value={form.advanceCapacity}
            onChange={(advanceCapacity) => setForm({ ...form, advanceCapacity })}
          />
          <TextField
            label="Pay-later capacity"
            type="number"
            placeholder="Unlimited"
            description="Blank = unlimited pay-later bookings."
            value={form.payLaterCapacity}
            onChange={(payLaterCapacity) =>
              setForm({ ...form, payLaterCapacity })
            }
          />
          <TextField
            label="Booking cutoff (hours before)"
            type="number"
            placeholder="No cutoff"
            description="Blank = customers can book until the slot closes manually."
            value={form.bookingCutoffHoursBefore}
            onChange={(bookingCutoffHoursBefore) =>
              setForm({ ...form, bookingCutoffHoursBefore })
            }
          />
          <TextField
            label="Amendment cutoff (hours before)"
            type="number"
            placeholder="No cutoff"
            description="Blank = no amendment cutoff is set."
            value={form.amendmentCutoffHoursBefore}
            onChange={(amendmentCutoffHoursBefore) =>
              setForm({ ...form, amendmentCutoffHoursBefore })
            }
          />
          <TextField
            label="Cancellation window (hours)"
            type="number"
            placeholder="Free cancellation anytime"
            description="Blank = no non-refundable window; paid advance amounts remain refundable when customers cancel."
            value={form.cancellationWindowHours}
            onChange={(cancellationWindowHours) =>
              setForm({ ...form, cancellationWindowHours })
            }
          />
        </div>
      </details>
      <label className="flex items-center gap-2 text-sm">
        <Switch
          checked={form.isActive}
          onCheckedChange={(isActive) => setForm({ ...form, isActive })}
        />
        Active template
      </label>
      <Button type="submit" disabled={isSubmitting} className="w-full gap-1">
        <Plus className="size-4" />
        {isEditing ? "Save template" : "Create template"}
      </Button>
    </form>
  );
}
