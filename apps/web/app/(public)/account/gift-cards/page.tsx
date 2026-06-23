import {
  CustomerGiftCardListDtoSchema,
  GiftCardDenominationsDtoSchema,
  GiftCardPurchaseHistoryDtoSchema,
} from "@repo/shared";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { BuyGiftCardForm } from "@/components/account/gift-cards/buy-gift-card-form";
import { MyGiftCardPurchasesList } from "@/components/account/gift-cards/my-gift-card-purchases-list";
import { MyGiftCardsList } from "@/components/account/gift-cards/my-gift-cards-list";
import { GuestAccountShell } from "@/components/public/guest-account-shell";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { Button } from "@/components/ui/button";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function AccountGiftCardsPage() {
  const runtime = await getRequestRuntimeConfig();
  const requestHeaders = await headers();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <PageShell>
        <PageStatusPanel
          title="Gift cards unavailable"
          description={sessionResult.message}
        />
      </PageShell>
    );
  }

  if (!sessionResult.session) {
    return <GuestAccountShell market={runtime.market.market} />;
  }

  const [denominations, giftCards, purchases] = await Promise.all([
    fetchAuthorizedApi({
      path: "/account/gift-cards/denominations",
      schema: GiftCardDenominationsDtoSchema,
    }),
    fetchAuthorizedApi({
      path: "/account/gift-cards",
      schema: CustomerGiftCardListDtoSchema,
    }),
    fetchAuthorizedApi({
      path: "/account/gift-cards/purchases",
      schema: GiftCardPurchaseHistoryDtoSchema,
    }),
  ]);

  if (denominations.status === "unauthenticated") {
    return <GuestAccountShell market={runtime.market.market} />;
  }

  if (denominations.status !== "ok") {
    return (
      <PageShell>
        <PageStatusPanel
          title="Gift cards unavailable"
          description={denominations.message}
        />
      </PageShell>
    );
  }

  const { locale, market } = runtime.market;
  const ownedGiftCards = giftCards.status === "ok" ? giftCards.data.giftCards : [];
  const sentPurchases =
    purchases.status === "ok" ? purchases.data.purchases : [];
  const canBuy = denominations.data.enabled;

  return (
    <PageShell>
      <header className="flex items-center gap-3">
        <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
          <Link href="/account">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
            Account
          </p>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight">
            Gift cards
          </h1>
        </div>
      </header>

      {canBuy ? (
        <BuyGiftCardForm
          market={market}
          locale={locale}
          denominations={denominations.data}
        />
      ) : (
        <PageStatusPanel
          title="Gift cards are coming soon"
          description="Buying gift cards isn't available in your region just yet. We're getting payments ready — check back soon."
        />
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          My gift cards
        </h2>
        <MyGiftCardsList giftCards={ownedGiftCards} locale={locale} />
      </section>

      {sentPurchases.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Gift cards you&apos;ve bought
          </h2>
          <MyGiftCardPurchasesList
            purchases={sentPurchases}
            locale={locale}
          />
        </section>
      ) : null}
    </PageShell>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      {children}
    </main>
  );
}
