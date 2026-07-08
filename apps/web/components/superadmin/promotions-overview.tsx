"use client";

import { useMemo, useState } from "react";
import { Loader2, Pencil, Plus, PowerOff } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type {
  AdminListGiftCardsQuery,
  AdminPromoCodeDto,
  GiftCardStatus,
  Market,
  PromoCodeType,
  PromoDiscountType,
  SuperAdminCreatePromoCodeInput,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { Skeleton } from "@/components/ui/skeleton";
import {
  ComplimentaryGiftCardForm,
  type ComplimentaryGiftCardPayload,
} from "@/components/admin/gift-card-complimentary-form";
import {
  PromoCodeForm,
  type PromoCodeFormPayload,
} from "@/components/admin/promo-code-form";
import { DenominationEditor } from "@/components/superadmin/denomination-editor";
import { SuperAdminGiftCardDetailSheet } from "@/components/superadmin/superadmin-giftcard-detail-sheet";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminBrands } from "@/hooks/admin/brand/use-brands";
import { useSuperAdminOutlets } from "@/hooks/superadmin/outlets/use-outlets";
import {
  useCreateSuperAdminPromoCode,
  useDeactivateSuperAdminPromoCode,
  useIssueSuperAdminComplimentaryGiftCard,
  useSuperAdminDenominationConfigs,
  useSuperAdminGiftCardReports,
  useSuperAdminGiftCards,
  useSuperAdminPromoCodes,
  useSuperAdminPromoReports,
  useUpdateSuperAdminPromoCode,
} from "@/hooks/superadmin/promotions/use-superadmin-promotions";
import { searchSuperAdminUsers } from "@/services/superadmin/users.service";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Props = { market: Market };

type PromoEditState =
  | { mode: "create" }
  | { mode: "edit"; promoCode: AdminPromoCodeDto }
  | null;

const STATUS_FILTERS: Array<{
  label: string;
  value: "all" | GiftCardStatus;
}> = [
  { label: "All statuses", value: "all" },
  { label: "Active", value: "active" },
  { label: "Exhausted", value: "exhausted" },
  { label: "Expired", value: "expired" },
  { label: "Cancelled", value: "cancelled" },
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

export function SuperAdminPromotionsOverview({ market }: Props) {
  const locale = marketDefaults[market].locale;
  const currency = marketDefaults[market].currency;

  const promoReportQuery = useSuperAdminPromoReports(market);
  const giftCardReportQuery = useSuperAdminGiftCardReports(market);
  const promosQuery = useSuperAdminPromoCodes(market);
  const denominationsQuery = useSuperAdminDenominationConfigs(market);
  const brandsQuery = useAdminBrands(market);
  const outletsQuery = useSuperAdminOutlets(market);

  const createMutation = useCreateSuperAdminPromoCode(market);
  const updateMutation = useUpdateSuperAdminPromoCode(market);
  const deactivateMutation = useDeactivateSuperAdminPromoCode(market);
  const issueMutation = useIssueSuperAdminComplimentaryGiftCard(market);

  const [promoEdit, setPromoEdit] = useState<PromoEditState>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    useState<AdminPromoCodeDto | null>(null);
  const [promoSearch, setPromoSearch] = useState("");
  const [promoTypeFilter, setPromoTypeFilter] = useState<"all" | PromoCodeType>(
    "all",
  );

  const [giftSearch, setGiftSearch] = useState("");
  const [giftQuerySearch, setGiftQuerySearch] = useState("");
  const [giftStatusFilter, setGiftStatusFilter] = useState<
    "all" | GiftCardStatus
  >("all");
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [selectedGiftCardId, setSelectedGiftCardId] = useState<string | null>(
    null,
  );

  const giftQuery: AdminListGiftCardsQuery = useMemo(
    () => ({
      scope: "all",
      status: giftStatusFilter === "all" ? undefined : giftStatusFilter,
      search: giftQuerySearch.trim() ? giftQuerySearch.trim() : undefined,
    }),
    [giftQuerySearch, giftStatusFilter],
  );
  const giftsQuery = useSuperAdminGiftCards(market, giftQuery);

  const filteredPromos = useMemo(() => {
    const promos = promosQuery.data ?? [];
    const term = promoSearch.trim().toUpperCase();
    return promos.filter((promo) => {
      if (promoTypeFilter !== "all" && promo.type !== promoTypeFilter)
        return false;
      if (
        term &&
        !promo.code.includes(term) &&
        !promo.name.toUpperCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [promoSearch, promoTypeFilter, promosQuery.data]);

  async function handlePromoSubmit(payload: PromoCodeFormPayload) {
    if (!promoEdit) return;
    setPromoError(null);
    try {
      if (promoEdit.mode === "create") {
        const createInput: SuperAdminCreatePromoCodeInput = {
          ...payload,
          outletId: payload.outletId ?? null,
        };
        await createMutation.mutateAsync(createInput);
      } else {
        await updateMutation.mutateAsync({
          id: promoEdit.promoCode.id,
          data: payload,
        });
      }
      setPromoEdit(null);
    } catch (error) {
      const message = getErrorMessage(error, "Could not save promo code.");
      setPromoError(message);
      toast.error(message);
    }
  }

  async function handleDeactivate() {
    if (!confirmDeactivate) return;
    try {
      await deactivateMutation.mutateAsync(confirmDeactivate.id);
      setConfirmDeactivate(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not deactivate promo code."));
    }
  }

  async function handleIssueGiftCard(payload: ComplimentaryGiftCardPayload) {
    setIssueError(null);
    try {
      const created = await issueMutation.mutateAsync({
        amountMinor: payload.amountMinor,
        currencyCode: payload.currencyCode,
        recipientUserId: payload.recipientUserId,
        note: payload.note ?? null,
        outletId: payload.outletId ?? null,
      });
      setIssueOpen(false);
      setSelectedGiftCardId(created.id);
    } catch (error) {
      const message = getErrorMessage(error, "Could not issue gift card.");
      setIssueError(message);
      toast.error(message);
    }
  }

  function submitGiftSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGiftQuerySearch(giftSearch);
  }

  const outletOptions = (outletsQuery.data ?? []).map((outlet) => ({
    id: outlet.id,
    name: outlet.name,
    market: outlet.market,
  }));

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Owner Dashboard
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Gift Cards & Promos
        </h1>
        <p className="text-sm text-muted-foreground">
          Platform-wide promo and gift card oversight for {market}.
        </p>
      </header>

      <Tabs defaultValue="reports" className="space-y-6">
        <TabsList>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="promos">Promo Codes</TabsTrigger>
          <TabsTrigger value="gift-cards">Gift Cards</TabsTrigger>
          <TabsTrigger value="denominations">Denominations</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <ReportCard
              title="Promo codes"
              loading={promoReportQuery.isPending}
              error={
                promoReportQuery.isError ? promoReportQuery.error.message : null
              }
              entries={
                promoReportQuery.data
                  ? [
                      {
                        label: "Total codes",
                        value: promoReportQuery.data.promoCodeCount,
                      },
                      {
                        label: "Active",
                        value: promoReportQuery.data.activePromoCodeCount,
                      },
                      {
                        label: "Redemptions",
                        value: promoReportQuery.data.redemptionCount,
                      },
                      {
                        label: "Total discount given",
                        value: formatMoney(
                          promoReportQuery.data.totalDiscountMinor,
                          currency,
                          locale,
                        ),
                      },
                      {
                        label: "Revenue from redemptions",
                        value: formatMoney(
                          promoReportQuery.data.revenueMinor,
                          currency,
                          locale,
                        ),
                      },
                    ]
                  : []
              }
            />
            <ReportCard
              title="Gift cards"
              loading={giftCardReportQuery.isPending}
              error={
                giftCardReportQuery.isError
                  ? giftCardReportQuery.error.message
                  : null
              }
              entries={
                giftCardReportQuery.data
                  ? [
                      {
                        label: "Total gift cards",
                        value: giftCardReportQuery.data.giftCardCount,
                      },
                      {
                        label: "Active",
                        value: giftCardReportQuery.data.activeGiftCardCount,
                      },
                      {
                        label: "Issued",
                        value: formatMoney(
                          giftCardReportQuery.data.issuedMinor,
                          currency,
                          locale,
                        ),
                      },
                      {
                        label: "Redeemed",
                        value: formatMoney(
                          giftCardReportQuery.data.redeemedMinor,
                          currency,
                          locale,
                        ),
                      },
                      {
                        label: "Outstanding balance",
                        value: formatMoney(
                          giftCardReportQuery.data.outstandingBalanceMinor,
                          currency,
                          locale,
                        ),
                      },
                    ]
                  : []
              }
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Switch markets via the region picker to view{" "}
            {market === "UK" ? "India" : "UK"} reports.
          </p>
        </TabsContent>

        <TabsContent value="promos" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid flex-1 gap-3 sm:max-w-2xl sm:grid-cols-[1fr_auto]">
              <Input
                placeholder="Search by code or name"
                value={promoSearch}
                onChange={(event) => setPromoSearch(event.target.value)}
              />
              <Select
                value={promoTypeFilter}
                onValueChange={(value) =>
                  setPromoTypeFilter(value as "all" | PromoCodeType)
                }
              >
                <SelectTrigger className="sm:w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="promo">Promo</SelectItem>
                  <SelectItem value="corporate">Corporate</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              className="gap-1"
              onClick={() => {
                setPromoError(null);
                setPromoEdit({ mode: "create" });
              }}
            >
              <Plus className="size-4" /> Add promo code
            </Button>
          </div>

          {promosQuery.isPending ? (
            <SuperAdminPromosTableShimmer />
          ) : promosQuery.isError ? (
            <PageStatusPanel
              title="Couldn't load promo codes"
              description={
                promosQuery.error instanceof Error
                  ? promosQuery.error.message
                  : ""
              }
              actions={
                <Button
                  variant="outline"
                  onClick={() => void promosQuery.refetch()}
                >
                  Try again
                </Button>
              }
            />
          ) : filteredPromos.length === 0 ? (
            <EmptyRow label="No promo codes match the current filters." />
          ) : (
            <div className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Discount</TableHead>
                      <TableHead>Outlet</TableHead>
                      <TableHead>Redemptions</TableHead>
                      <TableHead>Discount given</TableHead>
                      <TableHead>Revenue</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPromos.map((promo) => (
                      <TableRow key={promo.id}>
                        <TableCell className="font-semibold">
                          {promo.code}
                        </TableCell>
                        <TableCell>{promo.name}</TableCell>
                        <TableCell className="capitalize">
                          {promo.type}
                        </TableCell>
                        <TableCell>{formatDiscount(promo, locale)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {promo.outletName ?? "Any outlet"}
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
                          {formatMoney(
                            promo.stats.revenueMinor,
                            currency,
                            locale,
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={cn(
                              "border-transparent",
                              promo.isActive
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700",
                            )}
                          >
                            {promo.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setPromoError(null);
                                setPromoEdit({
                                  mode: "edit",
                                  promoCode: promo,
                                });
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
            </div>
          )}
        </TabsContent>

        <TabsContent value="gift-cards" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              onSubmit={submitGiftSearch}
              className="flex flex-1 gap-3 sm:max-w-2xl"
            >
              <Input
                placeholder="Search by code, recipient, or email"
                value={giftSearch}
                onChange={(event) => setGiftSearch(event.target.value)}
              />
              <Select
                value={giftStatusFilter}
                onValueChange={(value) =>
                  setGiftStatusFilter(value as "all" | GiftCardStatus)
                }
              >
                <SelectTrigger className="w-40">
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
            </form>
            <Button
              className="gap-1"
              onClick={() => {
                setIssueError(null);
                setIssueOpen(true);
              }}
            >
              <Plus className="size-4" /> Issue complimentary
            </Button>
          </div>

          {giftsQuery.isPending ? (
            <SuperAdminGiftCardsTableShimmer />
          ) : giftsQuery.isError ? (
            <PageStatusPanel
              title="Couldn't load gift cards"
              description={
                giftsQuery.error instanceof Error
                  ? giftsQuery.error.message
                  : ""
              }
              actions={
                <Button
                  variant="outline"
                  onClick={() => void giftsQuery.refetch()}
                >
                  Try again
                </Button>
              }
            />
          ) : (giftsQuery.data ?? []).length === 0 ? (
            <EmptyRow label="No gift cards yet." />
          ) : (
            <div className="overflow-hidden rounded-md border border-border bg-card">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Recipient</TableHead>
                      <TableHead>Balance</TableHead>
                      <TableHead>Market</TableHead>
                      <TableHead>Outlet</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(giftsQuery.data ?? []).map((card) => (
                      <TableRow
                        key={card.id}
                        className="cursor-pointer"
                        onClick={() => setSelectedGiftCardId(card.id)}
                      >
                        <TableCell className="font-semibold">
                          {card.code}
                        </TableCell>
                        <TableCell>
                          {card.recipientName ?? "—"}
                          {card.recipientEmail ? (
                            <span className="ml-1 text-xs text-muted-foreground">
                              ({card.recipientEmail})
                            </span>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          {formatMoney(
                            card.currentBalanceMinor,
                            card.currencyCode,
                            locale,
                          )}
                        </TableCell>
                        <TableCell>{card.market}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {card.issuedAtOutletName ?? "Platform"}
                        </TableCell>
                        <TableCell className="capitalize">
                          {card.status}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedGiftCardId(card.id);
                            }}
                          >
                            View
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="denominations" className="space-y-4">
          {denominationsQuery.isPending ? (
            <DenominationsFormShimmer />
          ) : denominationsQuery.isError ? (
            <PageStatusPanel
              title="Couldn't load denominations"
              description={
                denominationsQuery.error instanceof Error
                  ? denominationsQuery.error.message
                  : ""
              }
              actions={
                <Button
                  variant="outline"
                  onClick={() => void denominationsQuery.refetch()}
                >
                  Try again
                </Button>
              }
            />
          ) : (
            <DenominationEditor
              key={`${market}-${denominationsQuery.data?.[0]?.updatedAt ?? "none"}`}
              market={market}
              config={
                (denominationsQuery.data ?? []).find(
                  (entry) => entry.market === market,
                ) ?? null
              }
            />
          )}
        </TabsContent>
      </Tabs>

      <Dialog
        open={promoEdit !== null}
        onOpenChange={(next) => {
          if (!next) setPromoEdit(null);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {promoEdit?.mode === "edit"
                ? "Edit promo code"
                : "Add promo code"}
            </DialogTitle>
            <DialogDescription>
              Promo or corporate codes for {market}.
            </DialogDescription>
          </DialogHeader>
          {promoEdit ? (
            <PromoCodeForm
              key={promoEdit.mode === "edit" ? promoEdit.promoCode.id : "new"}
              mode={promoEdit.mode}
              initial={promoEdit.mode === "edit" ? promoEdit.promoCode : null}
              brands={brandsQuery.data ?? []}
              outlets={outletOptions}
              showOutletPicker
              isSubmitting={
                createMutation.isPending || updateMutation.isPending
              }
              submitError={promoError}
              onSubmit={handlePromoSubmit}
              onCancel={() => setPromoEdit(null)}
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
                ? `Deactivate ${confirmDeactivate.code}?`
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

      <Dialog
        open={issueOpen}
        onOpenChange={(next) => {
          if (!next) setIssueOpen(false);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Issue complimentary gift card</DialogTitle>
            <DialogDescription>
              Issue across any outlet in the current market.
            </DialogDescription>
          </DialogHeader>
          <ComplimentaryGiftCardForm
            market={market}
            isSubmitting={issueMutation.isPending}
            submitError={issueError}
            outlets={outletOptions}
            showOutletPicker
            searchUsers={(query) =>
              searchSuperAdminUsers({
                search: query,
                page: 1,
                pageSize: 10,
              }).then((result) => result.users)
            }
            onSubmit={handleIssueGiftCard}
            onCancel={() => setIssueOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <SuperAdminGiftCardDetailSheet
        market={market}
        giftCardId={selectedGiftCardId}
        onOpenChange={(open) => {
          if (!open) setSelectedGiftCardId(null);
        }}
      />
    </section>
  );
}

function SuperAdminPromosTableShimmer() {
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
            <TableHead>Outlet</TableHead>
            <TableHead>Redemptions</TableHead>
            <TableHead>Discount given</TableHead>
            <TableHead>Revenue</TableHead>
            <TableHead>Status</TableHead>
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
            <Shimmer className="h-3 w-24" />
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
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-24 rounded-md" />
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
                <TableHead>Type</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Outlet</TableHead>
                <TableHead>Redemptions</TableHead>
                <TableHead>Discount given</TableHead>
                <TableHead>Revenue</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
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
                    <Shimmer className="h-3 w-24" />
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
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-8 w-24 rounded-md" />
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

function SuperAdminGiftCardsTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-hidden rounded-md border border-border bg-card"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Recipient</TableHead>
            <TableHead>Balance</TableHead>
            <TableHead>Market</TableHead>
            <TableHead>Outlet</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
      }
      renderCells={() => (
        <>
          <TableCell>
            <Shimmer className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-36" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-10" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-3 w-24" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell className="text-right">
            <Shimmer className="ml-auto h-8 w-14 rounded-md" />
          </TableCell>
        </>
      )}
      mobile={
        <div className="overflow-x-auto md:hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Recipient</TableHead>
                <TableHead>Balance</TableHead>
                <TableHead>Market</TableHead>
                <TableHead>Outlet</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 4 }, (_, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <Shimmer className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-28" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-10" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-3 w-24" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Shimmer className="ml-auto h-8 w-14 rounded-md" />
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

function DenominationsFormShimmer() {
  return (
    <section
      className="space-y-4 rounded-md border border-border bg-card p-5"
      aria-hidden
    >
      <header className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Shimmer className="h-5 w-40" />
          <Shimmer className="h-3 w-56" />
        </div>
        <div className="flex items-center gap-2">
          <Shimmer className="h-6 w-11 rounded-full" />
          <Shimmer className="h-4 w-14" />
        </div>
      </header>
      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 4 }, (_, index) => (
          <Shimmer key={index} className="h-7 w-20 rounded-full" />
        ))}
      </div>
      <div className="flex items-end gap-2">
        <div className="flex-1 space-y-2">
          <Shimmer className="h-4 w-24" />
          <Shimmer className="h-10 w-full rounded-md" />
        </div>
        <Shimmer className="h-10 w-20 rounded-md" />
      </div>
      <div className="flex justify-end">
        <Shimmer className="h-10 w-36 rounded-md" />
      </div>
    </section>
  );
}

function ReportCard({
  title,
  loading,
  error,
  entries,
}: {
  title: string;
  loading: boolean;
  error: string | null;
  entries: Array<{ label: string; value: string | number }>;
}) {
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {loading ? (
        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : error ? (
        <p className="mt-4 text-sm text-destructive">{error}</p>
      ) : (
        <dl className="mt-4 space-y-2 text-sm">
          {entries.map((entry) => (
            <div
              key={entry.label}
              className="flex items-center justify-between"
            >
              <dt className="text-muted-foreground">{entry.label}</dt>
              <dd className="font-semibold">{entry.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function EmptyRow({ label }: { label: string }) {
  return (
    <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}
