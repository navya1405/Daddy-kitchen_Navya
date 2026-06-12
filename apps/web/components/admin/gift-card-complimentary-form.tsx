"use client";

import { useState } from "react";

import type { Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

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

export type ComplimentaryGiftCardPayload = {
  amountMinor: number;
  currencyCode: string;
  recipientName?: string | null;
  recipientEmail?: string | null;
  note?: string | null;
  outletId?: string | null;
};

type Props = {
  market: Market;
  isSubmitting: boolean;
  submitError?: string | null;
  outlets?: Array<{ id: string; name: string; market: string }>;
  showOutletPicker?: boolean;
  onSubmit: (payload: ComplimentaryGiftCardPayload) => Promise<void> | void;
  onCancel: () => void;
};

export function ComplimentaryGiftCardForm({
  market,
  isSubmitting,
  submitError,
  outlets,
  showOutletPicker,
  onSubmit,
  onCancel,
}: Props) {
  const defaultCurrency = marketDefaults[market].currency;
  const [amount, setAmount] = useState("");
  const [currencyCode, setCurrencyCode] = useState<string>(defaultCurrency);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [note, setNote] = useState("");
  const [outletId, setOutletId] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);
    const amountNumber = Number(amount);
    if (!Number.isFinite(amountNumber) || amountNumber <= 0) {
      setLocalError("Enter a positive amount.");
      return;
    }
    if (
      recipientEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())
    ) {
      setLocalError("Enter a valid email or leave blank.");
      return;
    }

    const payload: ComplimentaryGiftCardPayload = {
      amountMinor: Math.round(amountNumber * 100),
      currencyCode: currencyCode.trim().toUpperCase(),
      recipientName: recipientName.trim() ? recipientName.trim() : null,
      recipientEmail: recipientEmail.trim() ? recipientEmail.trim() : null,
      note: note.trim() ? note.trim() : null,
    };
    if (showOutletPicker) {
      payload.outletId = outletId || null;
    }
    await onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {(localError || submitError) && (
        <Alert variant="destructive">
          <AlertDescription>{localError ?? submitError}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="gc-amount">Amount</Label>
          <Input
            id="gc-amount"
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            required
          />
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
          <Label htmlFor="gc-recipient">Recipient name</Label>
          <Input
            id="gc-recipient"
            value={recipientName}
            onChange={(event) => setRecipientName(event.target.value)}
            placeholder="Optional"
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="gc-email">Recipient email</Label>
          <Input
            id="gc-email"
            type="email"
            value={recipientEmail}
            onChange={(event) => setRecipientEmail(event.target.value)}
            placeholder="Optional"
          />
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
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            placeholder="Optional internal note"
          />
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
