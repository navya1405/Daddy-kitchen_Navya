"use client";

import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";

import type {
  Market,
  SuperAdminGiftCardDenominationConfigDto,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";
import { useUpdateSuperAdminDenominationConfig } from "@/hooks/superadmin/promotions/use-superadmin-promotions";

type Props = {
  market: Market;
  config: SuperAdminGiftCardDenominationConfigDto | null;
};

export function DenominationEditor({ market, config }: Props) {
  const currency = config?.currencyCode ?? marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;
  const [amounts, setAmounts] = useState<number[]>(config?.amountsMinor ?? []);
  const [isActive, setIsActive] = useState(config?.isActive ?? true);
  const [newAmount, setNewAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const updateMutation = useUpdateSuperAdminDenominationConfig(market);

  function addAmount() {
    const parsed = Number(newAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a positive amount.");
      return;
    }
    const minor = Math.round(parsed * 100);
    if (amounts.includes(minor)) {
      setError("That amount already exists.");
      return;
    }
    setAmounts([...amounts, minor].sort((a, b) => a - b));
    setNewAmount("");
    setError(null);
  }

  function removeAmount(value: number) {
    setAmounts(amounts.filter((amount) => amount !== value));
  }

  async function handleSave() {
    setError(null);
    setSuccess(false);
    if (amounts.length === 0) {
      setError("Add at least one denomination.");
      return;
    }
    try {
      await updateMutation.mutateAsync({
        currencyCode: currency,
        amountsMinor: amounts,
        isActive,
      });
      setSuccess(true);
    } catch (mutationError) {
      const message = getErrorMessage(
        mutationError,
        "Could not save denominations.",
      );
      setError(message);
      toast.error(message);
    }
  }

  return (
    <section className="space-y-4 rounded-md border border-border bg-card p-5">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">{market} denominations</h3>
          <p className="text-xs text-muted-foreground">
            Customer-facing gift card values in {currency}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id={`denom-active-${market}`}
            checked={isActive}
            onCheckedChange={setIsActive}
          />
          <Label htmlFor={`denom-active-${market}`}>Active</Label>
        </div>
      </header>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
      {success ? (
        <Alert>
          <AlertDescription>Denominations saved.</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {amounts.length === 0 ? (
          <p className="text-xs text-muted-foreground">No amounts set.</p>
        ) : (
          amounts.map((amount) => (
            <Badge
              key={amount}
              variant="outline"
              className="gap-1 border-border bg-surface-warm px-3 py-1"
            >
              {formatMoney(amount, currency, locale)}
              <button
                type="button"
                onClick={() => removeAmount(amount)}
                className="ml-1 text-muted-foreground hover:text-destructive"
                aria-label={`Remove ${amount}`}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))
        )}
      </div>

      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-2">
          <Label htmlFor={`denom-new-${market}`}>Add amount</Label>
          <Input
            id={`denom-new-${market}`}
            type="number"
            min="0.01"
            step="0.01"
            value={newAmount}
            onChange={(event) => setNewAmount(event.target.value)}
            placeholder={`e.g. 25`}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={addAmount}
          className="gap-1"
        >
          <Plus className="size-3.5" /> Add
        </Button>
      </div>

      <div className="flex items-center justify-end">
        <Button
          type="button"
          onClick={handleSave}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? (
            <>
              <Loader2 className="mr-1 size-3.5 animate-spin" /> Saving…
            </>
          ) : (
            "Save denominations"
          )}
        </Button>
      </div>
    </section>
  );
}
