"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";

import type { AdminUserSearchItemDto, Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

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
import { Textarea } from "@/components/ui/textarea";
import {
  clearFieldError,
  FIELD_LIMITS,
  hasFieldErrors,
  validateOptionalMax,
} from "@/lib/form-validation";

export type ComplimentaryGiftCardPayload = {
  amountMinor: number;
  currencyCode: string;
  recipientUserId: string;
  note?: string | null;
  outletId?: string | null;
};

type Props = {
  market: Market;
  isSubmitting: boolean;
  submitError?: string | null;
  outlets?: Array<{ id: string; name: string; market: string }>;
  showOutletPicker?: boolean;
  /**
   * Searches registered accounts by email. Injected so the same form can back
   * the admin (`/admin/users/search`) and superadmin (`/superadmin/users/search`)
   * surfaces without coupling to either service.
   */
  searchUsers: (query: string) => Promise<AdminUserSearchItemDto[]>;
  onSubmit: (payload: ComplimentaryGiftCardPayload) => Promise<void> | void;
  onCancel: () => void;
};

export function ComplimentaryGiftCardForm({
  market,
  isSubmitting,
  submitError,
  outlets,
  showOutletPicker,
  searchUsers,
  onSubmit,
  onCancel,
}: Props) {
  const defaultCurrency = marketDefaults[market].currency;
  const [amount, setAmount] = useState("");
  const [currencyCode, setCurrencyCode] = useState<string>(defaultCurrency);
  const [note, setNote] = useState("");
  const [outletId, setOutletId] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string | undefined>
  >({});

  const [recipientSearch, setRecipientSearch] = useState("");
  const [recipientResults, setRecipientResults] = useState<
    AdminUserSearchItemDto[]
  >([]);
  const [recipientLoading, setRecipientLoading] = useState(false);
  const [recipientError, setRecipientError] = useState<string | null>(null);
  const [selectedRecipient, setSelectedRecipient] =
    useState<AdminUserSearchItemDto | null>(null);

  // Debounced typeahead. A recipient being selected suspends searching so the
  // dropdown stays closed until the admin explicitly changes their pick.
  useEffect(() => {
    const term = recipientSearch.trim();
    if (selectedRecipient || term.length < 1) {
      setRecipientResults([]);
      setRecipientLoading(false);
      return;
    }

    let cancelled = false;
    setRecipientLoading(true);
    setRecipientError(null);
    const handle = setTimeout(() => {
      searchUsers(term)
        .then((users) => {
          if (!cancelled) setRecipientResults(users);
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setRecipientResults([]);
            setRecipientError(
              error instanceof Error
                ? error.message
                : "Could not search accounts.",
            );
          }
        })
        .finally(() => {
          if (!cancelled) setRecipientLoading(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [recipientSearch, selectedRecipient, searchUsers]);

  const inputRef = useRef<HTMLInputElement>(null);

  function selectRecipient(user: AdminUserSearchItemDto) {
    setSelectedRecipient(user);
    setRecipientResults([]);
    setRecipientSearch("");
    setFieldErrors((prev) => clearFieldError(prev, "recipient"));
  }

  function clearRecipient() {
    setSelectedRecipient(null);
    setRecipientSearch("");
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountNumber = Number(amount);
    const nextErrors: Record<string, string | undefined> = {
      amount:
        !Number.isFinite(amountNumber) || amountNumber <= 0
          ? "Enter a positive amount."
          : undefined,
      recipient: !selectedRecipient
        ? "Search and select a recipient account."
        : undefined,
      note: validateOptionalMax(note, FIELD_LIMITS.giftCardNote),
    };
    setFieldErrors(nextErrors);
    if (hasFieldErrors(nextErrors) || !selectedRecipient) return;

    const payload: ComplimentaryGiftCardPayload = {
      amountMinor: Math.round(amountNumber * 100),
      currencyCode: currencyCode.trim().toUpperCase(),
      recipientUserId: selectedRecipient.id,
      note: note.trim() ? note.trim() : null,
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
          <Label htmlFor="gc-amount">Amount</Label>
          <Input
            id="gc-amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setFieldErrors((prev) => clearFieldError(prev, "amount"));
            }}
            aria-invalid={Boolean(fieldErrors.amount)}
            className={fieldErrorInputClass(Boolean(fieldErrors.amount))}
          />
          <FieldError message={fieldErrors.amount} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="gc-currency">Currency</Label>
          <Input
            id="gc-currency"
            value={currencyCode}
            onChange={(event) =>
              setCurrencyCode(event.target.value.toUpperCase())
            }
            maxLength={3}
            required
          />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="gc-recipient">Recipient account</Label>
          {selectedRecipient ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/40 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {selectedRecipient.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {selectedRecipient.email}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1"
                onClick={clearRecipient}
              >
                <X className="size-4" /> Change
              </Button>
            </div>
          ) : (
            <div className="relative">
              <Input
                id="gc-recipient"
                ref={inputRef}
                value={recipientSearch}
                onChange={(event) => {
                  setRecipientSearch(event.target.value);
                  setFieldErrors((prev) => clearFieldError(prev, "recipient"));
                }}
                placeholder="Search by email"
                autoComplete="off"
                aria-invalid={Boolean(fieldErrors.recipient)}
                className={fieldErrorInputClass(Boolean(fieldErrors.recipient))}
              />
              {recipientLoading ? (
                <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : null}
              {recipientSearch.trim().length >= 1 &&
              (recipientResults.length > 0 ||
                (!recipientLoading && !recipientError)) ? (
                <div className="absolute z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-border bg-popover shadow-md">
                  {recipientResults.length === 0 && !recipientLoading ? (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      No accounts match this email.
                    </p>
                  ) : (
                    recipientResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => selectRecipient(user)}
                        className="flex w-full flex-col items-start gap-0.5 px-3 py-2 text-left hover:bg-accent hover:text-accent-foreground"
                      >
                        <span className="text-sm font-medium">
                          {user.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          )}
          {recipientError ? (
            <p className="text-xs text-destructive">{recipientError}</p>
          ) : fieldErrors.recipient ? (
            <FieldError message={fieldErrors.recipient} />
          ) : (
            <p className="text-xs text-muted-foreground">
              Gift cards are issued to a registered account.
            </p>
          )}
        </div>

        {showOutletPicker ? (
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="gc-outlet">Issued from outlet</Label>
            <Select
              value={outletId || "any"}
              onValueChange={(value) =>
                setOutletId(value === "any" ? "" : value)
              }
            >
              <SelectTrigger id="gc-outlet">
                <SelectValue placeholder="Platform-issued" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Platform-issued (no outlet)</SelectItem>
                {(outlets ?? []).map((outlet) => (
                  <SelectItem key={outlet.id} value={outlet.id}>
                    {outlet.name} ({outlet.market})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="gc-note">Note</Label>
          <Textarea
            id="gc-note"
            value={note}
            onChange={(event) => {
              setNote(event.target.value);
              setFieldErrors((prev) => clearFieldError(prev, "note"));
            }}
            rows={2}
            placeholder="Optional internal note"
            maxLength={FIELD_LIMITS.giftCardNote}
            aria-invalid={Boolean(fieldErrors.note)}
            className={fieldErrorInputClass(Boolean(fieldErrors.note))}
          />
          <FieldError message={fieldErrors.note} />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Issuing…" : "Issue gift card"}
        </Button>
      </div>
    </form>
  );
}
