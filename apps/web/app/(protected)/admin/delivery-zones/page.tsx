import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { DeliveryZonesManager } from "@/components/admin/delivery-zones-manager";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";

export default async function AdminDeliveryZonesPage() {
  const requestHeaders = await headers();
  const runtime = await getRequestRuntimeConfig();
  const sessionResult = await getServerSessionSafely({
    headers: requestHeaders,
  });

  if (sessionResult.status === "unavailable") {
    return (
      <DeliveryZonesManager market={runtime.market.market} outletCode={null} />
    );
  }

  if (!sessionResult.session) {
    redirect("/login");
  }

  const adminStateResult = await readAdminAuthStateSafely(
    sessionResult.session.user.id,
    runtime.market.market,
  );
  const outletCode =
    adminStateResult.status === "ok"
      ? (adminStateResult.authState?.accessibleOutlets[0]?.code ?? null)
      : null;

  return (
    <DeliveryZonesManager
      market={runtime.market.market}
      outletCode={outletCode}
    />
  );
}
