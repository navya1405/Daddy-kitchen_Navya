import { Send } from "lucide-react";
import type { GiftCardPurchaseHistoryItemDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type MyGiftCardPurchasesListProps = {
  purchases: GiftCardPurchaseHistoryItemDto[];
  locale: string;
};

const statusStyles: Record<GiftCardPurchaseHistoryItemDto["status"], string> = {
  paid: "border-emerald-300 bg-emerald-50 text-emerald-800",
  pending: "border-amber-300 bg-amber-50 text-amber-800",
  failed: "border-destructive/30 bg-destructive/5 text-destructive",
};

const statusLabels: Record<GiftCardPurchaseHistoryItemDto["status"], string> = {
  paid: "Sent",
  pending: "Pending",
  failed: "Failed",
};

function formatDate(iso: string, locale: string) {
  return new Date(iso).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function MyGiftCardPurchasesList({
  purchases,
  locale,
}: MyGiftCardPurchasesListProps) {
  if (!purchases.length) {
    return (
      <div className="rounded-3xl border border-dashed border-primary-100 bg-primary/5 p-6 text-center text-sm text-muted-foreground">
        You haven&apos;t bought any gift cards yet. Cards you buy will show up
        here.
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {purchases.map((purchase) => (
        <li
          key={purchase.id}
          className="flex items-center justify-between gap-4 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs"
        >
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Send className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-extrabold text-foreground">
                {formatMoney(
                  purchase.amountMinor,
                  purchase.currencyCode,
                  locale,
                )}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {purchase.recipientEmail
                  ? `To ${purchase.recipientEmail}`
                  : "—"}
                <span className="mx-1.5">·</span>
                {formatDate(purchase.createdAt, locale)}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] uppercase tracking-[0.08em]",
              statusStyles[purchase.status],
            )}
          >
            {statusLabels[purchase.status]}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
