import { headers } from "next/headers";
import Link from "next/link";

import { AccountOrderListDtoSchema } from "@repo/shared";

import { OrdersHubPage } from "@/components/public/orders-hub-page";
import { Button } from "@/components/ui/button";
import { PageStatusPanel } from "@/components/shared/page-status-panel";
import { fetchGuestTrackedOrders } from "@/lib/public-api";
import { fetchAuthorizedApi } from "@/lib/protected-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function OrdersHubRoutePage() {
  const requestHeaders = await headers();
  const [runtime, sessionResult] = await Promise.all([
    getRequestRuntimeConfig(),
    getServerSessionSafely({ headers: requestHeaders }),
  ]);

  if (sessionResult.status === "unavailable") {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <PageStatusPanel
          title="Unable to check your session"
          description={sessionResult.message}
          actions={
            <Button asChild variant="outline">
              <Link href="/">Back to home</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const session = sessionResult.session;

  if (session?.user) {
    const ordersResult = await fetchAuthorizedApi({
      path: "/account/orders",
      schema: AccountOrderListDtoSchema,
    });

    if (ordersResult.status === "ok") {
      return (
        <OrdersHubPage
          locale={runtime.market.locale}
          viewer="signed-in"
          accountOrders={ordersResult.data.orders}
        />
      );
    }

    if (ordersResult.status === "unauthenticated") {
      const tracked = await fetchGuestTrackedOrders(
        runtime,
        requestHeaders.get("cookie"),
      );

      return (
        <OrdersHubPage
          locale={runtime.market.locale}
          viewer="signed-out"
          guestTrackedOrders={tracked?.orders ?? []}
        />
      );
    }

    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <PageStatusPanel
          title="Unable to load orders"
          description={ordersResult.message}
          actions={
            <Button asChild variant="outline">
              <Link href="/account">Back to account</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const tracked = await fetchGuestTrackedOrders(
    runtime,
    requestHeaders.get("cookie"),
  );

  return (
    <OrdersHubPage
      locale={runtime.market.locale}
      viewer="signed-out"
      guestTrackedOrders={tracked?.orders ?? []}
    />
  );
}
