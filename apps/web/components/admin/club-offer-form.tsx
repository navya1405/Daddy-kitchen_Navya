"use client";

import { useState } from "react";

import type {
  AdminPromoCodeDto,
  PromoDiscountType,
  SuperAdminCreatePromoCodeInput,
} from "@repo/shared";

import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  clearFieldError,
  FIELD_LIMITS,
  hasFieldErrors,
  validatePercentageValue,
  validatePromoCode,
  validateRequired,
} from "@/lib/form-validation";

export type ClubOfferFormPayload = SuperAdminCreatePromoCodeInput;

type Mode = "create" | "edit";

type ClubOfferFormProps = {
  mode: Mode;
  initial?: AdminPromoCodeDto | null;
  isSubmitting: boolean;
  submitError?: string | null;
  onSubmit: (payload: ClubOfferFormPayload) => Promise<void> | void;
  onCancel: () => void;
};

const DISCOUNT_OPTIONS: Array<{ value: PromoDiscountType; label: string }> = [
  { value: "fixed_amount", label: "Fixed amount" },
  { value: "percentage", label: "Percentage" },
  { value: "free_delivery", label: "Free delivery" },
];

/**
 * The four Daddy's Club audience buckets, each mapping to a raw
 * `clubMinOrders`/`clubMaxOrders` window enforced server-side.
 */
type AudienceKey = "all" | "newcomers" | "early" | "regulars";

type AudienceOption = {
  value: AudienceKey;
  label: string;
  min: number | null;
  max: number | null;
};

const AUDIENCE_ALL: AudienceOption = {
  value: "all",
  label: "All members",
  min: null,
  max: null,
};

const AUDIENCE_OPTIONS: AudienceOption[] = [
  AUDIENCE_ALL,
  { value: "newcomers", label: "No orders yet", min: 0, max: 0 },
  { value: "early", label: "1–4 orders", min: 1, max: 4 },
  { value: "regulars", label: "5+ orders", min: 5, max: null },
];

function audienceFromBounds(
  min: number | null,
  max: number | null,
): AudienceKey {
  const match = AUDIENCE_OPTIONS.find(
    (option) => option.min === min && option.max === max,
  );
  return match?.value ?? "all";
}

function toMajor(minor: number | null | undefined): string {
  if (minor == null) return "";
  return (minor / 100).toFixed(2);
}

function fromMajor(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 100);
}

function toIsoOrUndefined(value: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 16);
}

export function ClubOfferForm({
  mode,
  initial,
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: ClubOfferFormProps) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [clubTag, setClubTag] = useState(initial?.clubTag ?? "");
  const [discountType, setDiscountType] = useState<PromoDiscountType>(
    initial?.discountType ?? "fixed_amount",
  );
  const [amountMajor, setAmountMajor] = useState(toMajor(initial?.amountMinor));
  const [percentage, setPercentage] = useState(
    initial?.percentageBasisPoints != null
      ? String(initial.percentageBasisPoints / 100)
      : "",
  );
  const [maxDiscountMajor, setMaxDiscountMajor] = useState(
    toMajor(initial?.maxDiscountMinor),
  );
  const [minimumOrderMajor, setMinimumOrderMajor] = useState(
    toMajor(initial?.minimumOrderMinor),
  );
  const [usageLimit, setUsageLimit] = useState(
    initial?.usageLimit != null ? String(initial.usageLimit) : "",
  );
  const [perUserLimit, setPerUserLimit] = useState(
    initial?.perUserLimit != null ? String(initial.perUserLimit) : "",
  );
  const [audience, setAudience] = useState<AudienceKey>(
    initial
      ? audienceFromBounds(initial.clubMinOrders, initial.clubMaxOrders)
      : "all",
  );
  const [validFrom, setValidFrom] = useState(
    initial?.validFrom ? toDateInput(initial.validFrom) : "",
  );
  const [validTo, setValidTo] = useState(
    initial?.validTo ? toDateInput(initial.validTo) : "",
  );
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: Record<string, string | undefined> = {
      code:
        mode === "create"
          ? validatePromoCode(code, "Enter an offer code.")
          : undefined,
      amount:
        discountType === "fixed_amount"
          ? validateRequired(
              amountMajor,
              "Fixed amount offers require an amount.",
            )
          : undefined,
      percentage:
        discountType === "percentage"
          ? validatePercentageValue(
              percentage,
              "Percentage offers require a percentage value.",
            )
          : undefined,
    };
    setFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors)) return;

    const usageLimitNumber = usageLimit.trim() ? Number(usageLimit) : null;
    const perUserLimitNumber = perUserLimit.trim()
      ? Number(perUserLimit)
      : null;
    const percentageNumber = percentage.trim() ? Number(percentage) : null;
    const selectedAudience =
      AUDIENCE_OPTIONS.find((option) => option.value === audience) ??
      AUDIENCE_ALL;

    const payload: ClubOfferFormPayload = {
      code: code.trim().toUpperCase(),
      type: "promo",
      name: name.trim(),
      description: description.trim() ? description.trim() : null,
      organizationName: null,
      discountType,
      amountMinor:
        discountType === "fixed_amount" ? fromMajor(amountMajor) : null,
      percentageBasisPoints:
        discountType === "percentage" && percentageNumber !== null
          ? Math.round(percentageNumber * 100)
          : null,
      maxDiscountMinor:
        discountType === "percentage" ? fromMajor(maxDiscountMajor) : null,
      minimumOrderMinor: fromMajor(minimumOrderMajor),
      usageLimit: usageLimitNumber,
      perUserLimit: perUserLimitNumber,
      brandId: null,
      outletId: null,
      validFrom: toIsoOrUndefined(validFrom),
      validTo: validTo ? (toIsoOrUndefined(validTo) ?? null) : null,
      isActive,
      clubVisible: true,
      clubTag: clubTag.trim() ? clubTag.trim() : null,
      clubMinOrders: selectedAudience.min,
      clubMaxOrders: selectedAudience.max,
    };

    await onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitError ? (
        <Alert variant="destructive">
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="club-code">Code</Label>
          <Input
            id="club-code"
            value={code}
            onChange={(event) => {
              setCode(event.target.value.toUpperCase().replace(/\s+/g, ""));
              setFieldErrors((prev) => clearFieldError(prev, "code"));
            }}
            placeholder="MEMBERS20"
            disabled={mode === "edit"}
            maxLength={FIELD_LIMITS.promoCode}
            aria-invalid={Boolean(fieldErrors.code)}
            className={fieldErrorInputClass(Boolean(fieldErrors.code))}
          />
          <FieldError message={fieldErrors.code} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-tag">Tag label</Label>
          <Input
            id="club-tag"
            value={clubTag ?? ""}
            onChange={(event) => setClubTag(event.target.value)}
            placeholder="Members only"
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="club-name">Display name</Label>
          <Input
            id="club-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="20% off your next order"
            required
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="club-description">Description</Label>
          <Textarea
            id="club-description"
            value={description ?? ""}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="Shown on the customer's club page"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-audience">Audience</Label>
          <Select
            value={audience}
            onValueChange={(value) => setAudience(value as AudienceKey)}
          >
            <SelectTrigger id="club-audience">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AUDIENCE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-discount-type">Discount type</Label>
          <Select
            value={discountType}
            onValueChange={(value) =>
              setDiscountType(value as PromoDiscountType)
            }
          >
            <SelectTrigger id="club-discount-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DISCOUNT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {discountType === "fixed_amount" ? (
          <div className="space-y-2">
            <Label htmlFor="club-amount">Amount</Label>
            <Input
              id="club-amount"
              type="number"
              min="0"
              step="0.01"
              value={amountMajor}
              onChange={(event) => {
                setAmountMajor(event.target.value);
                setFieldErrors((prev) => clearFieldError(prev, "amount"));
              }}
              placeholder="10.00"
              aria-invalid={Boolean(fieldErrors.amount)}
              className={fieldErrorInputClass(Boolean(fieldErrors.amount))}
            />
            <FieldError message={fieldErrors.amount} />
          </div>
        ) : null}

        {discountType === "percentage" ? (
          <>
            <div className="space-y-2">
              <Label htmlFor="club-percent">Percentage</Label>
              <Input
                id="club-percent"
                type="number"
                min="0.01"
                step="0.01"
                max="100"
                value={percentage}
                onChange={(event) => {
                  setPercentage(event.target.value);
                  setFieldErrors((prev) => clearFieldError(prev, "percentage"));
                }}
                placeholder="20"
                aria-invalid={Boolean(fieldErrors.percentage)}
                className={fieldErrorInputClass(Boolean(fieldErrors.percentage))}
              />
              <FieldError message={fieldErrors.percentage} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="club-max-discount">Max discount</Label>
              <Input
                id="club-max-discount"
                type="number"
                min="0"
                step="0.01"
                value={maxDiscountMajor}
                onChange={(event) => setMaxDiscountMajor(event.target.value)}
                placeholder="Optional cap"
              />
            </div>
          </>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="club-min-order">Minimum order</Label>
          <Input
            id="club-min-order"
            type="number"
            min="0"
            step="0.01"
            value={minimumOrderMajor}
            onChange={(event) => setMinimumOrderMajor(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-usage-limit">Total usage limit</Label>
          <Input
            id="club-usage-limit"
            type="number"
            min="1"
            value={usageLimit}
            onChange={(event) => setUsageLimit(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-per-user-limit">Per-user limit</Label>
          <Input
            id="club-per-user-limit"
            type="number"
            min="1"
            value={perUserLimit}
            onChange={(event) => setPerUserLimit(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-valid-from">Valid from</Label>
          <Input
            id="club-valid-from"
            type="datetime-local"
            value={validFrom}
            onChange={(event) => setValidFrom(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="club-valid-to">Valid to</Label>
          <Input
            id="club-valid-to"
            type="datetime-local"
            value={validTo}
            onChange={(event) => setValidTo(event.target.value)}
          />
        </div>

        <div className="flex items-center gap-3 sm:col-span-2">
          <Switch
            id="club-active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
          <Label htmlFor="club-active">Active</Label>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Saving…"
            : mode === "edit"
              ? "Save changes"
              : "Create offer"}
        </Button>
      </div>
    </form>
  );
}
