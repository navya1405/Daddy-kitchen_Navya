"use client";

import { useMemo, useState } from "react";
import type {
  AdminCreatePricingRuleInput,
  AdminPricingRuleDto,
  Market,
  PricingCalculationType,
  PricingRuleAppliesTo,
  PricingRuleKind,
} from "@repo/shared";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useCreateSuperadminPricingRule,
  useDeactivateSuperadminPricingRule,
  useSuperadminPricingRules,
} from "@/hooks/superadmin/pricing/use-pricing-rules";

type PricingRulesManagerProps = {
  market: Market;
};

const KIND_OPTIONS: { value: PricingRuleKind; label: string }[] = [
  { value: "tax", label: "Tax" },
  { value: "fee", label: "Fee" },
  { value: "donation", label: "Donation" },
];

const CALCULATION_OPTIONS: { value: PricingCalculationType; label: string }[] =
  [
    { value: "percentage", label: "Percentage (bps)" },
    { value: "fixed", label: "Fixed amount (minor)" },
  ];

const APPLIES_TO_OPTIONS: { value: PricingRuleAppliesTo; label: string }[] = [
  { value: "items_after_discount", label: "Items (after discount)" },
  { value: "delivery_fee", label: "Delivery fee" },
];

const DEFAULT_DONATION_AMOUNTS: Record<Market, number[]> = {
  IN: [500, 1000, 2000],
  UK: [50, 100, 200],
};

function defaultCurrency(market: Market) {
  return market === "UK" ? "GBP" : "INR";
}

function describeValue(rule: AdminPricingRuleDto): string {
  if (rule.calculationType === "percentage") {
    const rate = rule.rateBps ?? 0;
    return `${(rate / 100).toFixed(2)}% (${rate} bps)`;
  }
  return `${rule.amountMinor ?? 0} minor`;
}

function donationSummary(rule: AdminPricingRuleDto): string | null {
  const amounts = rule.metadata?.donation?.allowedAmountsMinor;
  if (!amounts || amounts.length === 0) return null;
  return `Choices: ${amounts.join(", ")}`;
}

export function PricingRulesManager({ market }: PricingRulesManagerProps) {
  const rules = useSuperadminPricingRules(market);
  const createRule = useCreateSuperadminPricingRule(market);
  const deactivateRule = useDeactivateSuperadminPricingRule(market);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<PricingRuleKind>("tax");
  const [calculationType, setCalculationType] =
    useState<PricingCalculationType>("percentage");
  const [rateBps, setRateBps] = useState("250");
  const [amountMinor, setAmountMinor] = useState("");
  const [currencyCode, setCurrencyCode] = useState(defaultCurrency(market));
  const [appliesTo, setAppliesTo] =
    useState<PricingRuleAppliesTo>("items_after_discount");
  const [isTaxable, setIsTaxable] = useState(false);
  const [donationAmounts, setDonationAmounts] = useState(
    DEFAULT_DONATION_AMOUNTS[market].join(", "),
  );

  const isDonation = kind === "donation";
  const isPercentage = calculationType === "percentage";

  const parsedAmounts = useMemo(
    () =>
      donationAmounts
        .split(",")
        .map((value) => Number.parseInt(value.trim(), 10))
        .filter((value) => Number.isFinite(value) && value > 0),
    [donationAmounts],
  );

  function resetForm() {
    setCode("");
    setName("");
    setAmountMinor("");
  }

  async function submitRule() {
    const input: AdminCreatePricingRuleInput = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      kind,
      calculationType: isDonation ? "fixed" : calculationType,
      rateBps: !isDonation && isPercentage ? Number(rateBps) : null,
      amountMinor:
        isDonation || !isPercentage
          ? Number(amountMinor || parsedAmounts[0] || 0)
          : null,
      currencyCode: currencyCode.trim().toUpperCase(),
      appliesTo,
      isTaxable: !isDonation && isTaxable,
      isCustomerOptional: isDonation,
      ...(isDonation && parsedAmounts.length > 0
        ? { metadata: { donation: { allowedAmountsMinor: parsedAmounts } } }
        : {}),
    };

    await createRule.mutateAsync(input);
    resetForm();
  }

  const submitDisabled =
    createRule.isPending ||
    code.trim().length < 2 ||
    name.trim().length < 2 ||
    (!isDonation && isPercentage && !rateBps) ||
    (isDonation && parsedAmounts.length === 0) ||
    (!isDonation && !isPercentage && !amountMinor);

  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          Superadmin · Pricing
        </p>
        <h1 className="text-2xl font-extrabold leading-tight">Pricing rules</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Configure taxes, fees, and optional donation amounts for new checkout
          quotes in <strong>{market}</strong>. Existing order snapshots never
          change when rules are updated.
        </p>
      </header>

      <Card className="gap-3 py-5">
        <CardHeader>
          <CardTitle className="text-xl">Create rule</CardTitle>
          <CardDescription className="max-w-none text-sm leading-snug">
            Pick a kind. Percentage rates use basis points (250 = 2.5%). Fixed
            amounts and donation choices use minor units (paise / pence).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pricing-code">Code</Label>
              <Input
                id="pricing-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="IN_CGST_FOOD"
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="pricing-name">Name shown to customer</Label>
              <Input
                id="pricing-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="CGST 2.5%"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Kind</Label>
              <Select
                value={kind}
                onValueChange={(value) => setKind(value as PricingRuleKind)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KIND_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!isDonation ? (
              <div className="space-y-1.5">
                <Label>Calculation</Label>
                <Select
                  value={calculationType}
                  onValueChange={(value) =>
                    setCalculationType(value as PricingCalculationType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CALCULATION_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {!isDonation ? (
              <div className="space-y-1.5">
                <Label>Applies to</Label>
                <Select
                  value={appliesTo}
                  onValueChange={(value) =>
                    setAppliesTo(value as PricingRuleAppliesTo)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLIES_TO_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            {!isDonation && isPercentage ? (
              <div className="space-y-1.5">
                <Label htmlFor="pricing-rate">Rate (bps)</Label>
                <Input
                  id="pricing-rate"
                  type="number"
                  min={0}
                  max={5000}
                  value={rateBps}
                  onChange={(event) => setRateBps(event.target.value)}
                />
              </div>
            ) : null}

            {!isDonation && !isPercentage ? (
              <div className="space-y-1.5">
                <Label htmlFor="pricing-amount">Amount (minor)</Label>
                <Input
                  id="pricing-amount"
                  type="number"
                  min={0}
                  value={amountMinor}
                  onChange={(event) => setAmountMinor(event.target.value)}
                />
              </div>
            ) : null}

            {isDonation ? (
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="pricing-donation">
                  Allowed amounts (minor units, comma-separated)
                </Label>
                <Input
                  id="pricing-donation"
                  value={donationAmounts}
                  onChange={(event) => setDonationAmounts(event.target.value)}
                  placeholder="500, 1000, 2000"
                />
                <p className="text-xs text-muted-foreground">
                  Customer picks one of these at checkout. Stored against the
                  rule for replay-safe order snapshots.
                </p>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="pricing-currency">Currency</Label>
              <Input
                id="pricing-currency"
                value={currencyCode}
                onChange={(event) => setCurrencyCode(event.target.value)}
                maxLength={3}
              />
            </div>
          </div>

          {!isDonation && kind === "fee" ? (
            <div className="flex items-center gap-3 rounded-md border border-border bg-muted/20 px-3 py-2">
              <Switch
                id="pricing-taxable"
                checked={isTaxable}
                onCheckedChange={setIsTaxable}
              />
              <Label htmlFor="pricing-taxable" className="text-sm">
                This fee is taxable (added to the tax base)
              </Label>
            </div>
          ) : null}

          <div className="flex items-center gap-3">
            <Button
              type="button"
              disabled={submitDisabled}
              onClick={submitRule}
            >
              {createRule.isPending ? "Creating..." : "Create rule"}
            </Button>
            {createRule.isError ? (
              <p className="text-sm text-destructive">
                {createRule.error.message}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card className="gap-3 py-5">
        <CardHeader>
          <CardTitle className="text-xl">Rules for {market}</CardTitle>
          <CardDescription className="max-w-none text-sm leading-snug">
            Active rules apply to new quotes only. Deactivating a rule never
            changes existing order totals.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {rules.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading rules...</p>
          ) : rules.isError ? (
            <p className="text-sm text-destructive">{rules.error.message}</p>
          ) : (rules.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No rules yet. Create your first tax or donation above.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Kind</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Applies to</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(rules.data ?? []).map((rule) => {
                  const donation = donationSummary(rule);
                  return (
                    <TableRow key={rule.id}>
                      <TableCell className="font-mono text-xs">
                        {rule.code}
                      </TableCell>
                      <TableCell className="font-medium">
                        {rule.name}
                        {donation ? (
                          <div className="text-xs text-muted-foreground">
                            {donation}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell className="capitalize">{rule.kind}</TableCell>
                      <TableCell>{describeValue(rule)}</TableCell>
                      <TableCell className="text-xs">{rule.appliesTo}</TableCell>
                      <TableCell>
                        <span
                          className={
                            rule.isActive
                              ? "rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-700"
                              : "rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                          }
                        >
                          {rule.isActive ? "Active" : "Inactive"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!rule.isActive || deactivateRule.isPending}
                          onClick={() => deactivateRule.mutate(rule.id)}
                        >
                          Deactivate
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
