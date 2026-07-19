"use client";

import { useState } from "react";

import type {
  MenuItemDto,
  PreOrderCatalogAvailability,
  PreOrderMode,
} from "@repo/shared";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DepositFormState } from "@/lib/preorder";
import { cn } from "@/lib/utils";

export function TextField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
  description,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
  description?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        min={type === "number" ? 0 : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {description ? (
        <p className="text-xs leading-snug text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function PreOrderModeSelect({
  value,
  onChange,
}: {
  value: PreOrderMode;
  onChange: (value: PreOrderMode) => void;
}) {
  return (
    <Select
      value={value}
      onValueChange={(mode) => onChange(mode as PreOrderMode)}
    >
      <SelectTrigger>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="advance">Advance</SelectItem>
        <SelectItem value="pay_later">Pay later</SelectItem>
        <SelectItem value="both">Both</SelectItem>
      </SelectContent>
    </Select>
  );
}

/** Short status hint shown beside an item in the search results. */
function itemPreOrderHint(item: MenuItemDto): string | null {
  if (item.isPreOrderOnly) return "Preorder only";
  if (item.preOrderMode) return "Preorder";
  return null;
}

/**
 * Searchable single-select over menu items. Lists every passed item (the caller
 * decides the candidate set) with a type-ahead filter, so admins can find and
 * add any item without leaving the picker.
 */
export function MenuItemSearchSelect({
  items,
  value,
  onChange,
  disabled = false,
  emptyHint = "No items found.",
}: {
  items: MenuItemDto[];
  value: string;
  onChange: (menuItemId: string) => void;
  disabled?: boolean;
  emptyHint?: string;
}) {
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const filtered = term
    ? items.filter((item) => item.name.toLowerCase().includes(term))
    : items;

  return (
    <div className="space-y-2">
      <Input
        type="search"
        placeholder="Search menu items…"
        value={search}
        disabled={disabled}
        onChange={(event) => setSearch(event.target.value)}
      />
      <div className="max-h-44 overflow-y-auto rounded-md border border-border">
        {filtered.length === 0 ? (
          <p className="p-3 text-xs text-muted-foreground">{emptyHint}</p>
        ) : (
          filtered.map((item) => {
            const hint = itemPreOrderHint(item);
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => onChange(item.id)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted",
                  value === item.id && "bg-primary/10 font-medium",
                )}
              >
                <span className="truncate">{item.name}</span>
                {hint ? (
                  <span className="shrink-0 text-[0.625rem] uppercase tracking-wide text-muted-foreground">
                    {hint}
                  </span>
                ) : null}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

export const CATALOG_AVAILABILITY_LABELS: Record<
  PreOrderCatalogAvailability,
  string
> = {
  preorder_and_delivery: "Preorder + delivery",
  preorder_only: "Preorder only",
};

/**
 * Picks how the item sits in the catalog when added to pre-order. "Preorder
 * only" sets a global MenuItem flag, so we warn that it affects the whole
 * catalog, not just this template/slot.
 */
export function CatalogAvailabilityField({
  value,
  onChange,
}: {
  value: PreOrderCatalogAvailability;
  onChange: (value: PreOrderCatalogAvailability) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>Catalog availability</Label>
      <Select
        value={value}
        onValueChange={(next) =>
          onChange(next as PreOrderCatalogAvailability)
        }
      >
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="preorder_and_delivery">
            {CATALOG_AVAILABILITY_LABELS.preorder_and_delivery}
          </SelectItem>
          <SelectItem value="preorder_only">
            {CATALOG_AVAILABILITY_LABELS.preorder_only}
          </SelectItem>
        </SelectContent>
      </Select>
      {value === "preorder_only" ? (
        <p className="text-xs text-amber-700">
          Hides this item from normal delivery across the catalog.
        </p>
      ) : null}
    </div>
  );
}

/**
 * Deposit configuration control: a type selector plus the relevant value field,
 * kept inside a single self-contained block so it always occupies exactly one
 * grid cell. (Spreading the value field as a sibling used to shift the
 * surrounding grid whenever the deposit type changed.) Conversion logic lives in
 * `lib/preorder`.
 */
export function DepositFields({
  value,
  onChange,
}: {
  value: DepositFormState;
  onChange: (next: DepositFormState) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>Deposit</Label>
      <div className="flex gap-2">
        <Select
          value={value.depositType}
          onValueChange={(depositType) =>
            onChange({
              ...value,
              depositType: depositType as DepositFormState["depositType"],
            })
          }
        >
          <SelectTrigger className="flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            <SelectItem value="fixed_amount">Fixed</SelectItem>
            <SelectItem value="percentage">Percent</SelectItem>
          </SelectContent>
        </Select>
        {value.depositType === "fixed_amount" ? (
          <Input
            type="number"
            min={0}
            placeholder="Amount"
            aria-label="Deposit amount"
            className="w-24"
            value={value.depositValueMajor}
            onChange={(event) =>
              onChange({ ...value, depositValueMajor: event.target.value })
            }
          />
        ) : null}
        {value.depositType === "percentage" ? (
          <Input
            type="number"
            min={0}
            placeholder="%"
            aria-label="Deposit percent"
            className="w-24"
            value={value.depositPercent}
            onChange={(event) =>
              onChange({ ...value, depositPercent: event.target.value })
            }
          />
        ) : null}
      </div>
    </div>
  );
}
