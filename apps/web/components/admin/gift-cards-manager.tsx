"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Shimmer } from "@/components/shared/skeletons/shimmer-block";
import { ShimmerTable } from "@/components/shared/skeletons/shimmer-table";

import type {
  AdminGiftCardDto,
  AdminListGiftCardsQuery,
  GiftCardStatus,
  Market,
} from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  ComplimentaryGiftCardForm,
  type ComplimentaryGiftCardPayload,
} from "@/components/admin/gift-card-complimentary-form";
import { GiftCardDetailSheet } from "@/components/admin/gift-card-detail-sheet";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAdminGiftCards,
  useIssueAdminComplimentaryGiftCard,
} from "@/hooks/admin/promotions/use-gift-cards";
import { searchAdminUsers } from "@/services/admin/users.service";
import { getErrorMessage } from "@/lib/error";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type GiftCardsManagerProps = {
  market: Market;
};

type Scope = NonNullable<AdminListGiftCardsQuery["scope"]>;

const SCOPES: Array<{ label: string; value: Scope }> = [
  { label: "All", value: "all" },
  { label: "Issued here", value: "issued" },
  { label: "Redeemed here", value: "redeemed" },
];

const SCOPE_HINTS: Record<Scope, string> = {
  all: "Gift cards issued at or redeemed against an order at this outlet.",
  issued: "Gift cards that were issued at this outlet.",
  redeemed:
    "Gift cards spent on an order at this outlet, wherever they were issued.",
};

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

export function GiftCardsManager({ market }: GiftCardsManagerProps) {
  const locale = marketDefaults[market].locale;
  const [scope, setScope] = useState<Scope>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | GiftCardStatus>(
    "all",
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [issueOpen, setIssueOpen] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const query: AdminListGiftCardsQuery = useMemo(
    () => ({
      scope,
      status: statusFilter === "all" ? undefined : statusFilter,
      search: debouncedSearch.trim() ? debouncedSearch.trim() : undefined,
    }),
    [debouncedSearch, scope, statusFilter],
  );

  const giftCardsQuery = useAdminGiftCards(market, query);
  const issueMutation = useIssueAdminComplimentaryGiftCard(market);

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDebouncedSearch(search);
  }

  async function handleIssue(payload: ComplimentaryGiftCardPayload) {
    setIssueError(null);
    try {
      const created = await issueMutation.mutateAsync({
        amountMinor: payload.amountMinor,
        currencyCode: payload.currencyCode,
        recipientUserId: payload.recipientUserId,
        note: payload.note ?? null,
      });
      setIssueOpen(false);
      setSelectedId(created.id);
    } catch (error) {
      const message = getErrorMessage(error, "Could not issue gift card.");
      setIssueError(message);
      toast.error(message);
    }
  }

  const giftCards = giftCardsQuery.data ?? [];

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">Gift Cards</h1>
          <p className="text-sm text-muted-foreground">
            View gift cards issued at or redeemed at this outlet, and issue
            complimentary cards.
          </p>
        </div>
        <Button
          className="gap-1"
          onClick={() => {
            setIssueError(null);
            setIssueOpen(true);
          }}
        >
          <Plus className="size-4" /> Issue complimentary
        </Button>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={scope} onValueChange={(value) => setScope(value as Scope)}>
          <TabsList>
            {SCOPES.map((option) => (
              <TabsTrigger key={option.value} value={option.value}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-1 gap-3 sm:max-w-md"
        >
          <Input
            placeholder="Search by code, recipient, or email"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            value={statusFilter}
            onValueChange={(value) =>
              setStatusFilter(value as "all" | GiftCardStatus)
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
      </div>

      <p className="-mt-2 text-xs text-muted-foreground">{SCOPE_HINTS[scope]}</p>

      {giftCardsQuery.isPending ? (
        <GiftCardsTableShimmer />
      ) : giftCardsQuery.isError ? (
        <PageStatusPanel
          title="Couldn't load gift cards"
          description={
            giftCardsQuery.error instanceof Error
              ? giftCardsQuery.error.message
              : "We couldn't fetch gift cards."
          }
          actions={
            <Button
              variant="outline"
              onClick={() => void giftCardsQuery.refetch()}
            >
              Try again
            </Button>
          }
        />
      ) : giftCards.length === 0 ? (
        <div className="rounded-md border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No gift cards yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-md border border-border bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Balance</TableHead>
                  <TableHead>Initial</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Market</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {giftCards.map((card) => (
                  <TableRow
                    key={card.id}
                    className="cursor-pointer"
                    onClick={() => setSelectedId(card.id)}
                  >
                    <TableCell className="font-semibold">{card.code}</TableCell>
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
                    <TableCell className="text-muted-foreground">
                      {formatMoney(
                        card.initialBalanceMinor,
                        card.currencyCode,
                        locale,
                      )}
                    </TableCell>
                    <TableCell>
                      <GiftCardStatusBadge status={card.status} />
                    </TableCell>
                    <TableCell>{card.market}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatRelative(card.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedId(card.id);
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
              Create an active gift card with a ledger entry of type
              complimentary.
            </DialogDescription>
          </DialogHeader>
          <ComplimentaryGiftCardForm
            market={market}
            isSubmitting={issueMutation.isPending}
            submitError={issueError}
            searchUsers={(query) =>
              searchAdminUsers({ search: query, page: 1, pageSize: 10 }).then(
                (result) => result.users,
              )
            }
            onSubmit={handleIssue}
            onCancel={() => setIssueOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <GiftCardDetailSheet
        market={market}
        giftCardId={selectedId}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </section>
  );
}

function GiftCardsTableShimmer() {
  return (
    <ShimmerTable
      className="overflow-hidden rounded-md border border-border bg-card"
      header={
        <TableHeader>
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Recipient</TableHead>
            <TableHead>Balance</TableHead>
            <TableHead>Initial</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Market</TableHead>
            <TableHead>Issued</TableHead>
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
            <Shimmer className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-5 w-16 rounded-full" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-4 w-10" />
          </TableCell>
          <TableCell>
            <Shimmer className="h-3 w-24" />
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
                <TableHead>Initial</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Market</TableHead>
                <TableHead>Issued</TableHead>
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
                    <Shimmer className="h-4 w-16" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-5 w-16 rounded-full" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-4 w-10" />
                  </TableCell>
                  <TableCell>
                    <Shimmer className="h-3 w-24" />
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

function GiftCardStatusBadge({ status }: { status: GiftCardStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-transparent capitalize",
        status === "active"
          ? "bg-emerald-100 text-emerald-700"
          : status === "exhausted"
            ? "bg-slate-100 text-slate-700"
            : "bg-rose-100 text-rose-700",
      )}
    >
      {status}
    </Badge>
  );
}

function formatRelative(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export type { AdminGiftCardDto };
