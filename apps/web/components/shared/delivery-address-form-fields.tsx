"use client";

import { Plus } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { DeliveryAddressDraft } from "@/lib/delivery-address-draft";

type DeliveryAddressFormFieldsProps = {
  idPrefix: string;
  value: DeliveryAddressDraft;
  onChange: (value: DeliveryAddressDraft) => void;
  disabled?: boolean;
  className?: string;
  /** Account page uses add/edit heading; omit in dialogs or other compact UIs. */
  mode?: "add" | "edit";
};

/**
 * Standard delivery address fields (label, full address, landmark) — keep in sync
 * everywhere we collect a user’s address.
 */
export function DeliveryAddressFormFields({
  idPrefix,
  value,
  onChange,
  disabled,
  className,
  mode,
}: DeliveryAddressFormFieldsProps) {
  return (
    <div className={cn("space-y-4", className)}>
      {mode ? (
        <div className="flex items-center gap-2">
          <Plus className="size-5 text-primary" strokeWidth={2} aria-hidden />
          <h2 className="text-base font-bold text-foreground">
            {mode === "edit" ? "Edit address" : "Add address"}
          </h2>
        </div>
      ) : null}
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-label`}>Label</Label>
        <Input
          id={`${idPrefix}-label`}
          placeholder="Home, Office, Mum’s flat…"
          autoComplete="off"
          disabled={disabled}
          value={value.label}
          onChange={(e) => onChange({ ...value, label: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-address`}>Full address</Label>
        <Input
          id={`${idPrefix}-address`}
          placeholder="House / flat, street, area, postcode"
          autoComplete="street-address"
          disabled={disabled}
          value={value.address}
          onChange={(e) => onChange({ ...value, address: e.target.value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-landmark`}>Landmark (optional)</Label>
        <Input
          id={`${idPrefix}-landmark`}
          placeholder="Opposite the park gates…"
          autoComplete="off"
          disabled={disabled}
          value={value.landmark}
          onChange={(e) => onChange({ ...value, landmark: e.target.value })}
        />
      </div>
    </div>
  );
}
