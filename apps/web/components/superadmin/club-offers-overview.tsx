"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, PowerOff } from "lucide-react";
import { toast } from "sonner";

import type {
  AdminPromoCodeDto,
  Market,
  PromoDiscountType,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";
import {
  ClubOfferForm,
  type ClubOfferFormPayload,
} from "@/components/admin/club-offer-form";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useCreateSuperAdminClubOffer,
  useDeactivateSuperAdminClubOffer,
  useSuperAdminClubOffers,
  useUpdateSuperAdminClubOffer,
} from "@/hooks/superadmin/club/use-superadmin-club";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Props = { market: Market };

type OfferEditState =
  | { mode: "create" }
  | { mode: "edit"; offer: AdminPromoCodeDto }
  | null;

function ClubOffersTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-hidden rounded-md border border-border bg-card"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Tag</TableHead>
            <TableHead>Discount</TableHead>
            <TableHead>Audience</TableHead>
            <TableHead>Redemptions</TableHead>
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
            <Shimmer className="h-3 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-24" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-8" />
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
                <TableHead>Tag</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Audience</TableHead>
                <TableHead>Redemptions</TableHead>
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
                    <Shimmer className="h-3 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-20" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-24" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-8" />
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

function formatDiscount(offer: AdminPromoCodeDto, locale: string) {
  const currency = marketDefaults[offer.market ?? "UK"].currency;
  switch (offer.discountType as PromoDiscountType) {
    case "fixed_amount":
      return offer.amountMinor != null
        ? formatMoney(offer.amountMinor, currency, locale)
        : "—";
    case "percentage":
      return offer.percentageBasisPoints != null
        ? `${offer.percentageBasisPoints / 100}%`
        : "—";
    case "free_delivery":
      return "Free delivery";
    default:
      return "—";
  }
}

function formatAudience(offer: AdminPromoCodeDto) {
  const { clubMinOrders: min, clubMaxOrders: max } = offer;
  if (min == null && max == null) return "All members";
  if (min === 0 && max === 0) return "No orders yet";
  if (min != null && max != null) return `${min}–${max} orders`;
  if (min != null) return `${min}+ orders`;
  return `Up to ${max} orders`;
}

export function SuperAdminClubOffersOverview({ market }: Props) {
  const locale = marketDefaults[market].locale;

  const offersQuery = useSuperAdminClubOffers(market);
  const createMutation = useCreateSuperAdminClubOffer(market);
  const updateMutation = useUpdateSuperAdminClubOffer(market);
  const deactivateMutation = useDeactivateSuperAdminClubOffer(market);

  const [offerEdit, setOfferEdit] = useState<OfferEditState>(null);
  const [offerError, setOfferError] = useState<string | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] =
    useState<AdminPromoCodeDto | null>(null);
  const [search, setSearch] = useState("");

  const filteredOffers = useMemo(() => {
    const offers = offersQuery.data ?? [];
    const term = search.trim().toUpperCase();
    if (!term) return offers;
    return offers.filter(
      (offer) =>
        offer.code.includes(term) ||
        offer.name.toUpperCase().includes(term) ||
        (offer.clubTag?.toUpperCase().includes(term) ?? false),
    );
  }, [offersQuery.data, search]);

  async function handleSubmit(payload: ClubOfferFormPayload) {
    if (!offerEdit) return;
    setOfferError(null);
    try {
      if (offerEdit.mode === "create") {
        await createMutation.mutateAsync(payload);
      } else {
        await updateMutation.mutateAsync({
          id: offerEdit.offer.id,
          data: payload,
        });
      }
      setOfferEdit(null);
    } catch (error) {
      const message = getErrorMessage(error, "Could not save club offer.");
      setOfferError(message);
      toast.error(message);
    }
  }

  async function handleDeactivate() {
    if (!confirmDeactivate) return;
    try {
      await deactivateMutation.mutateAsync(confirmDeactivate.id);
      setConfirmDeactivate(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not deactivate club offer."));
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-1">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
          Owner Dashboard
        </p>
        <h1 className="text-2xl font-semibold text-foreground">
          Daddy&apos;s Club
        </h1>
        <p className="text-sm text-muted-foreground">
          Member offers customers copy from the club page and paste at checkout.
          Audience targeting is enforced at checkout for {market}.
        </p>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Input
          placeholder="Search by code, name, or tag"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="sm:max-w-md"
        />
        <Button
          className="gap-1"
          onClick={() => {
            setOfferError(null);
            setOfferEdit({ mode: "create" });
          }}
        >
          <Plus className="size-4" /> Add club offer
        </Button>
      </div>

      {offersQuery.isPending ? (
        <ClubOffersTableShimmer />
      ) : offersQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load club offers"
          description={
            offersQuery.error instanceof Error ? offersQuery.error.message : ""
          }
          actions={
            <Button variant="outline" onClick={() => void offersQuery.refetch()}>
              Try again
            </Button>
          }
        />
      ) : filteredOffers.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          {search.trim()
            ? "No club offers match your search."
            : "No club offers yet. Add one to feature it on the club page."}
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Tag</TableHead>
                  <TableHead>Discount</TableHead>
                  <TableHead>Audience</TableHead>
                  <TableHead>Redemptions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOffers.map((offer) => (
                  <TableRow key={offer.id}>
                    <TableCell className="font-semibold">
                      {offer.code}
                    </TableCell>
                    <TableCell>{offer.name}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {offer.clubTag ?? "—"}
                    </TableCell>
                    <TableCell>{formatDiscount(offer, locale)}</TableCell>
                    <TableCell>{formatAudience(offer)}</TableCell>
                    <TableCell>{offer.stats.redemptionCount}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={cn(
                          "border-transparent",
                          offer.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700",
                        )}
                      >
                        {offer.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setOfferError(null);
                            setOfferEdit({ mode: "edit", offer });
                          }}
                          className="gap-1"
                        >
                          <Pencil className="size-3.5" /> Edit
                        </Button>
                        {offer.isActive ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmDeactivate(offer)}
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

      <Dialog
        open={offerEdit !== null}
        onOpenChange={(next) => {
          if (!next) setOfferEdit(null);
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {offerEdit?.mode === "edit" ? "Edit club offer" : "Add club offer"}
            </DialogTitle>
            <DialogDescription>
              Daddy&apos;s Club offer for {market}.
            </DialogDescription>
          </DialogHeader>
          {offerEdit ? (
            <ClubOfferForm
              key={offerEdit.mode === "edit" ? offerEdit.offer.id : "new"}
              mode={offerEdit.mode}
              initial={offerEdit.mode === "edit" ? offerEdit.offer : null}
              isSubmitting={createMutation.isPending || updateMutation.isPending}
              submitError={offerError}
              onSubmit={handleSubmit}
              onCancel={() => setOfferEdit(null)}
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
            <DialogTitle>Deactivate club offer</DialogTitle>
            <DialogDescription>
              {confirmDeactivate
                ? `Deactivate ${confirmDeactivate.code}? It will stop showing on the club page.`
                : null}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeactivate(null)}>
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
