"use client";

import { Loader2 } from "lucide-react";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type {
  AdminGiftCardDetailDto,
  AdminGiftCardLedgerDto,
  Market,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminGiftCardDetail } from "@/hooks/admin/promotions/use-gift-cards";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type Props = {
  market: Market;
  giftCardId: string | null;
  onOpenChange: (open: boolean) => void;
};

function GiftCardDetailShimmer() {
  return (
    <>
      <div className="grid gap-4 rounded-md border border-border bg-card p-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Shimmer className="h-3 w-16" />
          <Shimmer className="h-8 w-28" />
          <Shimmer className="h-3 w-24" />
        </div>
        <div className="space-y-2">
          <Shimmer className="h-3 w-14" />
          <Shimmer className="h-6 w-20 rounded-full" />
          <Shimmer className="h-3 w-32" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Shimmer className="h-3 w-20" />
          <Shimmer className="h-4 w-48" />
        </div>
      </div>

      <section>
        <h3 className="mb-2 text-sm font-semibold">Ledger</h3>
        <ShimmerTable
          className="overflow-hidden rounded-md border border-border"
          rows={4}
          header={
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Balance after</TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>When</TableHead>
              </TableRow>
            </TableHeader>
          }
          renderCells={() => (
            <>
              <TableCell>
                <Shimmer className="h-5 w-20 rounded-full" />
              </TableCell>
              <TableCell>
                <Shimmer className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Shimmer className="h-4 w-16" />
              </TableCell>
              <TableCell>
                <Shimmer className="h-3 w-20" />
              </TableCell>
              <TableCell>
                <Shimmer className="h-3 w-28" />
              </TableCell>
              <TableCell>
                <Shimmer className="h-3 w-32" />
              </TableCell>
            </>
          )}
          mobile={
            <div className="overflow-x-auto md:hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Balance after</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>When</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 3 }, (_, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <Shimmer className="h-5 w-20 rounded-full" />
                      </TableCell>
                      <TableCell>
                        <Shimmer className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Shimmer className="h-4 w-16" />
                      </TableCell>
                      <TableCell>
                        <Shimmer className="h-3 w-20" />
                      </TableCell>
                      <TableCell>
                        <Shimmer className="h-3 w-28" />
                      </TableCell>
                      <TableCell>
                        <Shimmer className="h-3 w-32" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          }
        />
      </section>
    </>
  );
}

function entryBadgeClass(entry: AdminGiftCardLedgerDto["entryType"]) {
  switch (entry) {
    case "redemption":
      return "bg-rose-100 text-rose-700";
    case "refund":
      return "bg-amber-100 text-amber-800";
    case "complimentary":
      return "bg-sky-100 text-sky-700";
    case "purchase":
      return "bg-emerald-100 text-emerald-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function GiftCardDetailSheet({
  market,
  giftCardId,
  onOpenChange,
}: Props) {
  const detailQuery = useAdminGiftCardDetail(market, giftCardId);
  const detail: AdminGiftCardDetailDto | undefined = detailQuery.data;
  const currency = detail?.currencyCode ?? marketDefaults[market].currency;
  const locale = marketDefaults[market].locale;

  return (
    <Sheet open={giftCardId !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{detail ? detail.code : "Gift card"}</SheetTitle>
          <SheetDescription>
            Gift card balance and ledger history.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-6">
          {detailQuery.isPending ? (
            <GiftCardDetailShimmer />
          ) : detailQuery.isError ? (
            <p className="rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              {detailQuery.error instanceof Error
                ? detailQuery.error.message
                : "Could not load gift card."}
            </p>
          ) : detail ? (
            <>
              <div className="grid gap-4 rounded-md border border-border bg-card p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Balance
                  </p>
                  <p className="mt-1 text-2xl font-bold">
                    {formatMoney(detail.currentBalanceMinor, currency, locale)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Issued{" "}
                    {formatMoney(detail.initialBalanceMinor, currency, locale)}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Status
                  </p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "mt-1 border-transparent capitalize",
                      detail.status === "active"
                        ? "bg-emerald-100 text-emerald-700"
                        : detail.status === "exhausted"
                          ? "bg-slate-100 text-slate-700"
                          : "bg-rose-100 text-rose-700",
                    )}
                  >
                    {detail.status}
                  </Badge>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Market {detail.market} · {detail.currencyCode}
                  </p>
                </div>
                {(detail.recipientName || detail.recipientEmail) && (
                  <div className="sm:col-span-2">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      Recipient
                    </p>
                    <p className="mt-1 text-sm">
                      {detail.recipientName ?? "—"}
                      {detail.recipientEmail
                        ? ` · ${detail.recipientEmail}`
                        : ""}
                    </p>
                  </div>
                )}
                {detail.issuedAtOutletName ? (
                  <div className="sm:col-span-2">
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">
                      Issued at
                    </p>
                    <p className="mt-1 text-sm">{detail.issuedAtOutletName}</p>
                  </div>
                ) : null}
              </div>

              <section>
                <h3 className="mb-2 text-sm font-semibold">Ledger</h3>
                {detail.ledger.length === 0 ? (
                  <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    No ledger entries yet.
                  </p>
                ) : (
                  <div className="overflow-hidden rounded-md border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Balance after</TableHead>
                          <TableHead>Order</TableHead>
                          <TableHead>Note</TableHead>
                          <TableHead>When</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detail.ledger.map((entry) => (
                          <TableRow key={entry.id}>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={cn(
                                  "border-transparent capitalize",
                                  entryBadgeClass(entry.entryType),
                                )}
                              >
                                {entry.entryType}
                              </Badge>
                            </TableCell>
                            <TableCell
                              className={cn(
                                entry.amountMinor < 0
                                  ? "text-rose-700"
                                  : "text-emerald-700",
                              )}
                            >
                              {entry.amountMinor < 0 ? "-" : "+"}
                              {formatMoney(
                                Math.abs(entry.amountMinor),
                                currency,
                                locale,
                              )}
                            </TableCell>
                            <TableCell>
                              {formatMoney(
                                entry.balanceAfterMinor,
                                currency,
                                locale,
                              )}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {entry.orderPublicId ?? "—"}
                            </TableCell>
                            <TableCell className="max-w-[16rem] text-xs text-muted-foreground">
                              {entry.note ?? "—"}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {new Date(entry.createdAt).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </section>
            </>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
