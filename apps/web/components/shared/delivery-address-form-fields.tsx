"use client";

import { Plus } from "lucide-react";

import {
  FieldError,
  fieldErrorInputClass,
} from "@/components/shared/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FIELD_LIMITS } from "@/lib/form-validation";
import { cn } from "@/lib/utils";
import type {
  DeliveryAddressDraft,
  DeliveryAddressFieldErrors,
} from "@/lib/delivery-address-draft";

type DeliveryAddressFormFieldsProps = {
  idPrefix: string;
  value: DeliveryAddressDraft;
  onChange: (value: DeliveryAddressDraft) => void;
  disabled?: boolean;
  className?: string;
  /** Account page uses add/edit heading; omit in dialogs or other compact UIs. */
  mode?: "add" | "edit";
  errors?: DeliveryAddressFieldErrors;
  onFieldChange?: (field: keyof DeliveryAddressDraft) => void;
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
  errors = {},
  onFieldChange,
}: DeliveryAddressFormFieldsProps) {
  const update = (field: keyof DeliveryAddressDraft, next: string) => {
    onChange({ ...value, [field]: next });
    onFieldChange?.(field);
  };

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
        <Label
          htmlFor={`${idPrefix}-label`}
          className={errors.label ? "text-destructive" : undefined}
        >
          Label
        </Label>
        <Input
          id={`${idPrefix}-label`}
          placeholder="Home, Office, Mum’s flat…"
          autoComplete="off"
          disabled={disabled}
          value={value.label}
          maxLength={FIELD_LIMITS.addressLabel}
          aria-invalid={Boolean(errors.label)}
          aria-describedby={errors.label ? `${idPrefix}-label-error` : undefined}
          className={fieldErrorInputClass(Boolean(errors.label))}
          onChange={(e) => update("label", e.target.value)}
        />
        <FieldError id={`${idPrefix}-label-error`} message={errors.label} />
      </div>
      <div className="space-y-2">
        <Label
          htmlFor={`${idPrefix}-address`}
          className={errors.address ? "text-destructive" : undefined}
        >
          Full address
        </Label>
        <Input
          id={`${idPrefix}-address`}
          placeholder="House / flat, street, area, postcode"
          autoComplete="street-address"
          disabled={disabled}
          value={value.address}
          maxLength={FIELD_LIMITS.addressLine1}
          aria-invalid={Boolean(errors.address)}
          aria-describedby={
            errors.address ? `${idPrefix}-address-error` : undefined
          }
          className={fieldErrorInputClass(Boolean(errors.address))}
          onChange={(e) => update("address", e.target.value)}
        />
        <FieldError id={`${idPrefix}-address-error`} message={errors.address} />
      </div>
      <div className="space-y-2">
        <Label
          htmlFor={`${idPrefix}-landmark`}
          className={errors.landmark ? "text-destructive" : undefined}
        >
          Landmark (optional)
        </Label>
        <Input
          id={`${idPrefix}-landmark`}
          placeholder="Opposite the park gates…"
          autoComplete="off"
          disabled={disabled}
          value={value.landmark}
          maxLength={FIELD_LIMITS.deliveryLandmark}
          aria-invalid={Boolean(errors.landmark)}
          aria-describedby={
            errors.landmark ? `${idPrefix}-landmark-error` : undefined
          }
          className={fieldErrorInputClass(Boolean(errors.landmark))}
          onChange={(e) => update("landmark", e.target.value)}
        />
        <FieldError id={`${idPrefix}-landmark-error`} message={errors.landmark} />
      </div>
    </div>
  );
}
