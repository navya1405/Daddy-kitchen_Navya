"use client";

import { useMemo, useState } from "react";

import type {
  AdminCreatePromoCodeInput,
  AdminPromoCodeDto,
  BrandDto,
  PromoCodeType,
  PromoDiscountType,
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

export type PromoCodeFormPayload = AdminCreatePromoCodeInput & {
  outletId?: string | null;
};

type Mode = "create" | "edit";

type PromoCodeFormProps = {
  mode: Mode;
  initial?: AdminPromoCodeDto | null;
  brands: BrandDto[];
  outlets?: Array<{ id: string; name: string; market: string }>;
  showOutletPicker?: boolean;
  isSubmitting: boolean;
  submitError?: string | null;
  onSubmit: (payload: PromoCodeFormPayload) => Promise<void> | void;
  onCancel: () => void;
};

const TYPE_OPTIONS: Array<{ value: PromoCodeType; label: string }> = [
  { value: "promo", label: "Promo" },
  { value: "corporate", label: "Corporate" },
];

const DISCOUNT_OPTIONS: Array<{ value: PromoDiscountType; label: string }> = [
  { value: "fixed_amount", label: "Fixed amount" },
  { value: "percentage", label: "Percentage" },
  { value: "free_delivery", label: "Free delivery" },
];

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

export function PromoCodeForm({
  mode,
  initial,
  brands,
  outlets,
  showOutletPicker,
  isSubmitting,
  submitError,
  onSubmit,
  onCancel,
}: PromoCodeFormProps) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [type, setType] = useState<PromoCodeType>(initial?.type ?? "promo");
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [organizationName, setOrganizationName] = useState(
    initial?.organizationName ?? "",
  );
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
  const [brandId, setBrandId] = useState<string>(initial?.brandId ?? "");
  const [outletId, setOutletId] = useState<string>(initial?.outletId ?? "");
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

  const filteredOutlets = useMemo(() => outlets ?? [], [outlets]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: Record<string, string | undefined> = {
      code:
        mode === "create"
          ? validatePromoCode(code, "Enter a promo code.")
          : undefined,
      amount:
        discountType === "fixed_amount"
          ? validateRequired(
              amountMajor,
              "Fixed amount promo codes require an amount.",
            )
          : undefined,
      percentage:
        discountType === "percentage"
          ? validatePercentageValue(
              percentage,
              "Percentage promo codes require a percentage value.",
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

    const payload: PromoCodeFormPayload = {
      code: code.trim().toUpperCase(),
      type,
      name: name.trim(),
      description: description.trim() ? description.trim() : null,
      organizationName: organizationName.trim()
        ? organizationName.trim()
        : null,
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
      brandId: brandId || null,
      validFrom: toIsoOrUndefined(validFrom),
      validTo: validTo ? (toIsoOrUndefined(validTo) ?? null) : null,
      isActive,
    };

    if (showOutletPicker) {
      payload.outletId = outletId || null;
    }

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
          <Label htmlFor="promo-code">Code</Label>
          <Input
            id="promo-code"
            value={code}
            onChange={(event) => {
              setCode(event.target.value.toUpperCase().replace(/\s+/g, ""));
              setFieldErrors((prev) => clearFieldError(prev, "code"));
            }}
            placeholder="WELCOME10"
            disabled={mode === "edit"}
            maxLength={FIELD_LIMITS.promoCode}
            aria-invalid={Boolean(fieldErrors.code)}
            className={fieldErrorInputClass(Boolean(fieldErrors.code))}
          />
          <FieldError message={fieldErrors.code} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="promo-type">Type</Label>
          <Select
            value={type}
            onValueChange={(value) => setType(value as PromoCodeType)}
          >
            <SelectTrigger id="promo-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="promo-name">Display name</Label>
          <Input
            id="promo-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Welcome offer"
            required
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="promo-description">Description</Label>
          <Textarea
            id="promo-description"
            value={description ?? ""}
            onChange={(event) => setDescription(event.target.value)}
            rows={2}
            placeholder="Shown internally for reference"
          />
        </div>

        {type === "corporate" ? (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="promo-org">Organisation name</Label>
            <Input
              id="promo-org"
              value={organizationName ?? ""}
              onChange={(event) => setOrganizationName(event.target.value)}
              placeholder="Partner company"
            />
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="promo-discount-type">Discount type</Label>
          <Select
            value={discountType}
            onValueChange={(value) =>
              setDiscountType(value as PromoDiscountType)
            }
          >
            <SelectTrigger id="promo-discount-type">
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
            <Label htmlFor="promo-amount">Amount</Label>
            <Input
              id="promo-amount"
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
              <Label htmlFor="promo-percent">Percentage</Label>
              <Input
                id="promo-percent"
                type="number"
                min="0.01"
                step="0.01"
                max="100"
                value={percentage}
                onChange={(event) => {
                  setPercentage(event.target.value);
                  setFieldErrors((prev) => clearFieldError(prev, "percentage"));
                }}
                placeholder="10"
                aria-invalid={Boolean(fieldErrors.percentage)}
                className={fieldErrorInputClass(Boolean(fieldErrors.percentage))}
              />
              <FieldError message={fieldErrors.percentage} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="promo-max-discount">Max discount</Label>
              <Input
                id="promo-max-discount"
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
          <Label htmlFor="promo-min-order">Minimum order</Label>
          <Input
            id="promo-min-order"
            type="number"
            min="0"
            step="0.01"
            value={minimumOrderMajor}
            onChange={(event) => setMinimumOrderMajor(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="promo-usage-limit">Total usage limit</Label>
          <Input
            id="promo-usage-limit"
            type="number"
            min="1"
            value={usageLimit}
            onChange={(event) => setUsageLimit(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="promo-per-user-limit">Per-user limit</Label>
          <Input
            id="promo-per-user-limit"
            type="number"
            min="1"
            value={perUserLimit}
            onChange={(event) => setPerUserLimit(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="promo-brand">Brand restriction</Label>
          <Select
            value={brandId || "any"}
            onValueChange={(value) => setBrandId(value === "any" ? "" : value)}
          >
            <SelectTrigger id="promo-brand">
              <SelectValue placeholder="Any brand" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="any">Any brand</SelectItem>
              {brands.map((brand) => (
                <SelectItem key={brand.id} value={brand.id}>
                  {brand.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {showOutletPicker ? (
          <div className="space-y-2">
            <Label htmlFor="promo-outlet">Outlet restriction</Label>
            <Select
              value={outletId || "any"}
              onValueChange={(value) =>
                setOutletId(value === "any" ? "" : value)
              }
            >
              <SelectTrigger id="promo-outlet">
                <SelectValue placeholder="Any outlet" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any outlet</SelectItem>
                {filteredOutlets.map((outlet) => (
                  <SelectItem key={outlet.id} value={outlet.id}>
                    {outlet.name} ({outlet.market})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="promo-valid-from">Valid from</Label>
          <Input
            id="promo-valid-from"
            type="datetime-local"
            value={validFrom}
            onChange={(event) => setValidFrom(event.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="promo-valid-to">Valid to</Label>
          <Input
            id="promo-valid-to"
            type="datetime-local"
            value={validTo}
            onChange={(event) => setValidTo(event.target.value)}
          />
        </div>

        <div className="flex items-center gap-3 sm:col-span-2">
          <Switch
            id="promo-active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
          <Label htmlFor="promo-active">Active</Label>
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
              : "Create promo code"}
        </Button>
      </div>
    </form>
  );
}
