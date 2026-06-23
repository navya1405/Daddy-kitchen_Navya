import { Gift } from "lucide-react";
import type { CustomerGiftCardDto } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type MyGiftCardsListProps = {
  giftCards: CustomerGiftCardDto[];
  locale: string;
};

const statusStyles: Record<CustomerGiftCardDto["status"], string> = {
  active: "border-emerald-300 bg-emerald-50 text-emerald-800",
  exhausted: "border-border bg-muted text-muted-foreground",
  expired: "border-border bg-muted text-muted-foreground",
  cancelled: "border-destructive/30 bg-destructive/5 text-destructive",
};

const statusLabels: Record<CustomerGiftCardDto["status"], string> = {
  active: "Active",
  exhausted: "Used up",
  expired: "Expired",
  cancelled: "Cancelled",
};

function maskCode(code: string) {
  return code.length <= 4 ? code : `••••${code.slice(-4)}`;
}

export function MyGiftCardsList({ giftCards, locale }: MyGiftCardsListProps) {
  if (!giftCards.length) {
    return (
      <div className="rounded-3xl border border-dashed border-primary-100 bg-primary/5 p-6 text-center text-sm text-muted-foreground">
        You don&apos;t have any gift cards yet. Cards you buy for yourself, or
        ones a friend sends you, will appear here.
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {giftCards.map((card) => (
        <li
          key={card.id}
          className="flex items-center justify-between gap-4 rounded-3xl border border-primary-100 bg-card p-5 shadow-xs"
        >
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Gift className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-extrabold text-foreground">
                {formatMoney(
                  card.currentBalanceMinor,
                  card.currencyCode,
                  locale,
                )}
                <span className="ml-1 text-xs font-medium text-muted-foreground">
                  balance
                </span>
              </p>
              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                {maskCode(card.code)}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-[0.7rem] uppercase tracking-[0.08em]",
              statusStyles[card.status],
            )}
          >
            {statusLabels[card.status]}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
