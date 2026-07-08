"use client";

import { useMemo, useState } from "react";
import { Loader2, Pencil, Plus, PowerOff } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type {
  AdminPromoCodeDto,
  Market,
  PromoCodeType,
  PromoDiscountType,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  PromoCodeForm,
  type PromoCodeFormPayload,
} from "@/components/admin/promo-code-form";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { useAdminBrands } from "@/hooks/admin/brand/use-brands";
import {
  useAdminPromoCodes,
  useCreateAdminPromoCode,
  useDeactivateAdminPromoCode,
  useUpdateAdminPromoCode,
} from "@/hooks/admin/promotions/use-promo-codes";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type PromoCodesManagerProps = {
  market: Market;
};

type EditState =
  | { mode: "create" }
  | { mode: "edit"; promoCode: AdminPromoCodeDto }
  | null;

const TYPE_FILTERS: Array<{ label: string; value: "all" | PromoCodeType }> = [
  { label: "All types", value: "all" },
  { label: "Promo", value: "promo" },
  { label: "Corporate", value: "corporate" },
];

const STATUS_FILTERS: Array<{
  label: string;
  value: "all" | "active" | "inactive";
}> = [
  { label: "All statuses", value: "all" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

function formatDiscount(promo: AdminPromoCodeDto, locale: string) {
  const currency = marketDefaults[promo.market ?? "UK"].currency;
  switch (promo.discountType as PromoDiscountType) {
    case "fixed_amount":
      return promo.amountMinor != null
        ? formatMoney(promo.amountMinor, currency, locale)
        : "—";
    case "percentage":
      return promo.percentageBasisPoints != null
        ? `${promo.percentageBasisPoints / 100}%`
        : "—";
    case "free_delivery":
      return "Free delivery";
    default:
      return "—";
  }
}

export function PromoCodesManager({ market }: PromoCodesManagerProps) {
  const locale = marketDefaults[market].locale;
  const currency = marketDefaults[market].currency;

  const promoQuery = useAdminPromoCodes(market);
  const brandsQuery = useAdminBrands(market);
  const createMutation = useCreateAdminPromoCode(market);
  const updateMutation = useUpdateAdminPromoCode(market);
  const deactivateMutation = useDeactivateAdminPromoCode(market);

  const [editState, setEditState] = useState<EditState>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    useState<AdminPromoCodeDto | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | PromoCodeType>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [formError, setFormError] = useState<string | null>(null);

  const promoCodes = promoQuery.data ?? [];
  const filtered = useMemo(() => {
    const searchTerm = search.trim().toUpperCase();
    return promoCodes.filter((promo) => {
      if (typeFilter !== "all" && promo.type !== typeFilter) return false;
      if (statusFilter === "active" && !promo.isActive) return false;
      if (statusFilter === "inactive" && promo.isActive) return false;
      if (
        searchTerm &&
        !promo.code.includes(searchTerm) &&
        !promo.name.toUpperCase().includes(searchTerm)
      ) {
        return false;
      }
      return true;
    });
  }, [promoCodes, search, statusFilter, typeFilter]);

  function closeDialog() {
    setEditState(null);
    setFormError(null);
  }

  async function handleSubmit(payload: PromoCodeFormPayload) {
    if (!editState) return;
    setFormError(null);
    try {
      if (editState.mode === "create") {
        await createMutation.mutateAsync(payload);
      } else {
        await updateMutation.mutateAsync({
          id: editState.promoCode.id,
          data: payload,
        });
      }
      setEditState(null);
    } catch (error) {
      const message = getErrorMessage(error, "Could not save promo code.");
      setFormError(message);
      toast.error(message);
    }
  }

  async function handleDeactivate() {
    if (!confirmDeactivate) return;
    try {
      await deactivateMutation.mutateAsync(confirmDeactivate.id);
      setConfirmDeactivate(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't deactivate the promo code."));
    }
  }

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">Promotions</h1>
          <p className="text-sm text-muted-foreground">
            Manage promo codes and corporate codes available at checkout.
          </p>
        </div>
        <Button
          className="gap-1"
          onClick={() => {
            setFormError(null);
            setEditState({ mode: "create" });
          }}
        >
          <Plus className="size-4" /> Add promo code
        </Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto]">
        <Input
          placeholder="Search by code or name"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          value={typeFilter}
          onValueChange={(value) =>
            setTypeFilter(value as "all" | PromoCodeType)
          }
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TYPE_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(value) =>
            setStatusFilter(value as "all" | "active" | "inactive")
          }
        >
          <SelectTrigger className="sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {promoQuery.isPending ? (
        <PromoCodesTableShimmer />
      ) : promoQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load promo codes"
          description={
            promoQuery.error instanceof Error
              ? promoQuery.error.message
              : "We couldn't fetch promo codes."
          }
          actions={
            <Button variant="outline" onClick={() => void promoQuery.refetch()}>
              Try again
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {promoCodes.length === 0
            ? "No promo codes yet."
            : "No promo codes match the current filters."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <div className="hidden overflow-x-auto md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Redemptions</TableHead>
                  <TableHead>Discount given</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((promo) => (
                  <TableRow key={promo.id}>
                    <TableCell className="font-semibold">
                      {promo.code}
                    </TableCell>
                    <TableCell>{promo.name}</TableCell>
                    <TableCell className="capitalize">{promo.type}</TableCell>
                    <TableCell>{formatDiscount(promo, locale)}</TableCell>
                    <TableCell>
                      <StatusBadge isActive={promo.isActive} />
                    </TableCell>
                    <TableCell>{promo.stats.redemptionCount}</TableCell>
                    <TableCell>
                      {formatMoney(
                        promo.stats.totalDiscountMinor,
                        currency,
                        locale,
                      )}
                    </TableCell>
                    <TableCell>
                      {formatMoney(promo.stats.revenueMinor, currency, locale)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFormError(null);
                            setEditState({ mode: "edit", promoCode: promo });
                          }}
                          className="gap-1"
                        >
                          <Pencil className="size-3.5" /> Edit
                        </Button>
                        {promo.isActive ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmDeactivate(promo)}
                            className="border-destructive/50 text-destructive hover:bg-destructive/10"
                          >
                            <PowerOff className="size-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="divide-y divide-border md:hidden">
            {filtered.map((promo) => (
              <li key={promo.id} className="space-y-2 px-4 py-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{promo.code}</p>
                    <p className="text-xs text-muted-foreground">
                      {promo.name}
                    </p>
                  </div>
                  <StatusBadge isActive={promo.isActive} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatDiscount(promo, locale)} · {promo.type} ·{" "}
                  {promo.stats.redemptionCount} redemptions
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setFormError(null);
                      setEditState({ mode: "edit", promoCode: promo });
                    }}
                  >
                    Edit
                  </Button>
                  {promo.isActive ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmDeactivate(promo)}
                      className="border-destructive/50 text-destructive hover:bg-destructive/10"
                    >
                      Deactivate
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Dialog
        open={editState !== null}
        onOpenChange={(next) => {
          if (!next) closeDialog();
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editState?.mode === "edit"
                ? "Edit promo code"
                : "Add promo code"}
            </DialogTitle>
            <DialogDescription>
              {editState?.mode === "edit"
                ? "Update this promo or corporate code."
                : "Create a new promo or corporate code."}
            </DialogDescription>
          </DialogHeader>
          {editState ? (
            <PromoCodeForm
              key={editState.mode === "edit" ? editState.promoCode.id : "new"}
              mode={editState.mode}
              initial={editState.mode === "edit" ? editState.promoCode : null}
              brands={brandsQuery.data ?? []}
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              submitError={formError}
              onSubmit={handleSubmit}
              onCancel={closeDialog}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmDeactivate !== null}
        onOpenChange={(next) => {
          if (!next) setConfirmDeactivate(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate promo code</DialogTitle>
            <DialogDescription>
              {confirmDeactivate
                ? `Deactivate ${confirmDeactivate.code}? Customers will no longer be able to apply it at checkout.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDeactivate(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeactivate}
              disabled={deactivateMutation.isPending}
            >
              Deactivate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function PromoCodesTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-hidden rounded-md border border-border bg-card"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Discount</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Redemptions</TableHead>
            <TableHead>Discount given</TableHead>
            <TableHead>Revenue</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-28" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-14" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-8" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-24 rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <ul className="divide-y divide-border md:hidden">
          {Array.from({ length: 3 }, (_, index) => (
            <li key={index} className="space-y-2 px-4 py-4">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1.5">
                  <Shimmer className="h-4 w-20" />
                  <Shimmer className="h-3 w-32" />
                </div>
                <Shimmer className="h-5 w-16 rounded-full" />
              </div>
              <Shimmer className="h-3 w-48" />
              <div className="flex gap-2">
                <Shimmer className="h-8 flex-1 rounded-md" />
                <Shimmer className="h-8 w-24 rounded-md" />
              </div>
            </li>
          ))}
        </ul>
      }
    />
  );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent",
        isActive
          ? "bg-emerald-100 text-emerald-700"
          : "bg-rose-100 text-rose-700",
      )}
    >
      {isActive ? "Active" : "Inactive"}
    </Badge>
  );
}
