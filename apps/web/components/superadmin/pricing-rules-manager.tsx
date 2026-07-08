"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  AdminCreatePricingRuleInput,
  AdminPricingRuleDto,
  AdminUpdatePricingRuleInput,
  Market,
  PricingCalculationType,
  PricingRuleAppliesTo,
  PricingRuleKind,
} from "@repo/shared";

import { Button } from "@/components/ui/button";
import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  useUpdateSuperadminPricingRule,
} from "@/hooks/superadmin/pricing/use-pricing-rules";
import { getErrorMessage } from "@/lib/error";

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
  const updateRule = useUpdateSuperadminPricingRule(market);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<PricingRuleKind>("tax");
  const [calculationType, setCalculationType] =
    useState<PricingCalculationType>("percentage");
  const [rateBps, setRateBps] = useState("250");
  const [amountMinor, setAmountMinor] = useState("");
  const [currencyCode, setCurrencyCode] = useState(defaultCurrency(market));
  const [appliesTo, setAppliesTo] = useState<PricingRuleAppliesTo>(
    "items_after_discount",
  );
  const [isTaxable, setIsTaxable] = useState(false);
  const [donationAmounts, setDonationAmounts] = useState(
    DEFAULT_DONATION_AMOUNTS[market].join(", "),
  );
  const [toggleTarget, setToggleTarget] = useState<{
    rule: AdminPricingRuleDto;
    mode: "activate" | "deactivate";
  } | null>(null);
  const [editTarget, setEditTarget] = useState<AdminPricingRuleDto | null>(
    null,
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

    try {
      await createRule.mutateAsync(input);
      resetForm();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create pricing rule."));
    }
  }

  const submitDisabled =
    createRule.isPending ||
    code.trim().length < 2 ||
    name.trim().length < 2 ||
    (!isDonation && isPercentage && !rateBps) ||
    (isDonation && parsedAmounts.length === 0) ||
    (!isDonation && !isPercentage && !amountMinor);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-primary">
          Superadmin · Pricing
        </p>
        <h1 className="text-2xl font-extrabold leading-tight">Pricing rules</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Configure taxes, fees, and optional donation amounts for new checkout
          quotes in <strong>{market}</strong>. Existing order snapshots never
          change when rules are updated.
        </p>
      </header>

      <Card>
        <CardHeader className="px-6">
          <CardTitle className="text-xl">Create rule</CardTitle>
          <CardDescription className="max-w-none text-sm leading-snug">
            Pick a kind. Percentage rates use basis points (250 = 2.5%). Fixed
            amounts and donation choices use minor units (paise / pence).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 px-6">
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

      <Card>
        <CardHeader className="px-6">
          <CardTitle className="text-xl">Rules for {market}</CardTitle>
          <CardDescription className="max-w-none text-sm leading-snug">
            Active rules apply to new quotes only. Deactivating or reactivating
            a rule never changes existing order totals — every order keeps a
            snapshot of the rule values used at checkout.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6">
          {rules.isLoading ? (
            <PricingRulesTableShimmer />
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
                      <TableCell className="text-xs">
                        {rule.appliesTo}
                      </TableCell>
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
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditTarget(rule)}
                          >
                            Edit
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setToggleTarget({
                                rule,
                                mode: rule.isActive ? "deactivate" : "activate",
                              })
                            }
                          >
                            {rule.isActive ? "Deactivate" : "Activate"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ConfirmToggleDialog
        target={toggleTarget}
        onClose={() => setToggleTarget(null)}
        onConfirm={async () => {
          if (!toggleTarget) return;
          try {
            if (toggleTarget.mode === "deactivate") {
              await deactivateRule.mutateAsync(toggleTarget.rule.id);
            } else {
              await updateRule.mutateAsync({
                id: toggleTarget.rule.id,
                data: { isActive: true },
              });
            }
            setToggleTarget(null);
          } catch (error) {
            toast.error(
              getErrorMessage(error, "Could not update the pricing rule."),
            );
          }
        }}
        isPending={deactivateRule.isPending || updateRule.isPending}
        errorMessage={
          deactivateRule.isError
            ? deactivateRule.error.message
            : updateRule.isError
              ? updateRule.error.message
              : null
        }
      />

      <EditRuleDialog
        rule={editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={async (data) => {
          if (!editTarget) return;
          try {
            await updateRule.mutateAsync({ id: editTarget.id, data });
            setEditTarget(null);
          } catch (error) {
            toast.error(
              getErrorMessage(error, "Could not update the pricing rule."),
            );
          }
        }}
        isPending={updateRule.isPending}
        errorMessage={updateRule.isError ? updateRule.error.message : null}
      />
    </div>
  );
}

function ConfirmToggleDialog({
  target,
  onClose,
  onConfirm,
  isPending,
  errorMessage,
}: {
  target: { rule: AdminPricingRuleDto; mode: "activate" | "deactivate" } | null;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
  errorMessage: string | null;
}) {
  const open = target !== null;
  const isDeactivate = target?.mode === "deactivate";
  const verb = isDeactivate ? "Deactivate" : "Activate";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{verb} pricing rule?</DialogTitle>
          <DialogDescription className="space-y-2 text-sm">
            <span className="block">
              You are about to {verb.toLowerCase()}{" "}
              <span className="font-mono font-medium text-foreground">
                {target?.rule.code}
              </span>{" "}
              ({target?.rule.name}).
            </span>
            <span className="block text-muted-foreground">
              {isDeactivate
                ? "It will stop applying to new checkout quotes immediately. Existing orders are unaffected — every order keeps a snapshot of the rule values used at checkout."
                : "It will start applying to new checkout quotes immediately. Existing orders are unaffected — every order keeps a snapshot of the rule values used at checkout."}
            </span>
          </DialogDescription>
        </DialogHeader>
        {errorMessage ? (
          <p className="text-sm text-destructive">{errorMessage}</p>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="button" onClick={onConfirm} disabled={isPending}>
            {isPending ? `${verb.slice(0, -3)}ing...` : verb}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditRuleDialog({
  rule,
  onClose,
  onSubmit,
  isPending,
  errorMessage,
}: {
  rule: AdminPricingRuleDto | null;
  onClose: () => void;
  onSubmit: (data: AdminUpdatePricingRuleInput) => void;
  isPending: boolean;
  errorMessage: string | null;
}) {
  const [name, setName] = useState("");
  const [calculationType, setCalculationType] =
    useState<PricingCalculationType>("percentage");
  const [rateBps, setRateBps] = useState("");
  const [amountMinor, setAmountMinor] = useState("");
  const [currencyCode, setCurrencyCode] = useState("");
  const [appliesTo, setAppliesTo] = useState<PricingRuleAppliesTo>(
    "items_after_discount",
  );
  const [isTaxable, setIsTaxable] = useState(false);
  const [donationAmounts, setDonationAmounts] = useState("");

  useEffect(() => {
    if (!rule) return;
    setName(rule.name);
    setCalculationType(rule.calculationType);
    setRateBps(rule.rateBps != null ? String(rule.rateBps) : "");
    setAmountMinor(rule.amountMinor != null ? String(rule.amountMinor) : "");
    setCurrencyCode(rule.currencyCode);
    setAppliesTo(rule.appliesTo);
    setIsTaxable(rule.isTaxable);
    const donation = rule.metadata?.donation?.allowedAmountsMinor;
    setDonationAmounts(
      donation && donation.length > 0 ? donation.join(", ") : "",
    );
  }, [rule]);

  if (!rule) {
    return (
      <Dialog open={false} onOpenChange={() => onClose()}>
        <DialogContent />
      </Dialog>
    );
  }

  const isDonation = rule.kind === "donation";
  const isPercentage = !isDonation && calculationType === "percentage";
  const isFixed = !isDonation && calculationType === "fixed";

  const parsedAmounts = donationAmounts
    .split(",")
    .map((value) => Number.parseInt(value.trim(), 10))
    .filter((value) => Number.isFinite(value) && value > 0);

  function handleSubmit() {
    if (!rule) return;
    const data: AdminUpdatePricingRuleInput = {
      name: name.trim(),
      currencyCode: currencyCode.trim().toUpperCase(),
    };
    if (isDonation) {
      data.calculationType = "fixed";
      data.amountMinor = Number(amountMinor);
      data.metadata = { donation: { allowedAmountsMinor: parsedAmounts } };
    } else {
      data.calculationType = calculationType;
      data.appliesTo = appliesTo;
      data.isTaxable = rule.kind === "fee" ? isTaxable : false;
      if (isPercentage) {
        data.rateBps = Number(rateBps);
        data.amountMinor = null;
      } else if (isFixed) {
        data.amountMinor = Number(amountMinor);
        data.rateBps = null;
      }
    }
    onSubmit(data);
  }

  const submitDisabled =
    isPending ||
    name.trim().length < 2 ||
    (isPercentage && !rateBps) ||
    (isFixed && !amountMinor) ||
    (isDonation && (!amountMinor || parsedAmounts.length === 0));

  return (
    <Dialog
      open={rule !== null}
      onOpenChange={(next) => {
        if (!next && !isPending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Edit <span className="font-mono text-base">{rule.code}</span>
          </DialogTitle>
          <DialogDescription>
            Updates apply to new checkout quotes only. Historical orders keep
            their snapshotted values.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="edit-name">Name shown to customer</Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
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

            {isPercentage ? (
              <div className="space-y-1.5">
                <Label htmlFor="edit-rate">Rate (bps)</Label>
                <Input
                  id="edit-rate"
                  type="number"
                  min={0}
                  max={5000}
                  value={rateBps}
                  onChange={(event) => setRateBps(event.target.value)}
                />
              </div>
            ) : null}

            {isFixed ? (
              <div className="space-y-1.5">
                <Label htmlFor="edit-amount">Amount (minor)</Label>
                <Input
                  id="edit-amount"
                  type="number"
                  min={0}
                  value={amountMinor}
                  onChange={(event) => setAmountMinor(event.target.value)}
                />
              </div>
            ) : null}

            {isDonation ? (
              <div className="space-y-1.5">
                <Label htmlFor="edit-donation-default">
                  Default amount (minor)
                </Label>
                <Input
                  id="edit-donation-default"
                  type="number"
                  min={0}
                  value={amountMinor}
                  onChange={(event) => setAmountMinor(event.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Shown when the customer hasn&apos;t picked an amount yet.
                </p>
              </div>
            ) : null}

            {isDonation ? (
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="edit-donation">
                  Allowed amounts (minor units, comma-separated)
                </Label>
                <Input
                  id="edit-donation"
                  value={donationAmounts}
                  onChange={(event) => setDonationAmounts(event.target.value)}
                  placeholder="500, 1000, 2000"
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="edit-currency">Currency</Label>
              <Input
                id="edit-currency"
                value={currencyCode}
                onChange={(event) => setCurrencyCode(event.target.value)}
                maxLength={3}
              />
            </div>
          </div>

          {rule.kind === "fee" ? (
            <div className="flex items-center gap-3 rounded-md border border-border bg-muted/20 px-3 py-2">
              <Switch
                id="edit-taxable"
                checked={isTaxable}
                onCheckedChange={setIsTaxable}
              />
              <Label htmlFor="edit-taxable" className="text-sm">
                This fee is taxable (added to the tax base)
              </Label>
            </div>
          ) : null}

          {errorMessage ? (
            <p className="text-sm text-destructive">{errorMessage}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitDisabled}
          >
            {isPending ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PricingRulesTableShimmer() {
  return (
    <ShimmerTable
      className=""
      rows={5}
      header={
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
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-32" />
            <Shimmer className="mt-1 h-3 w-24" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-3 w-28" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-20 rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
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
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-32" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-3 w-28" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-8 w-20 rounded-md" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      }
    />
  );
}
