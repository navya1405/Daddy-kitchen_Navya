import { Suspense } from "react";
import { headers } from "next/headers";

import { PublicFooterGate } from "@/components/public/layout/public-footer-gate";
import { PublicLayoutFrame } from "@/components/public/public-layout-frame";
import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { PublicBottomDock } from "@/components/public/public-bottom-dock";
import type { PublicRoleNavTarget } from "@/components/public/public-bottom-nav";
import { PublicBreadcrumbsBar } from "@/components/public/public-breadcrumbs-bar";
import { PublicSearchBar } from "@/components/public/public-search-bar";
import { PublicTopBar } from "@/components/public/public-top-bar";
import { PublicOutletClosedBanner } from "@/components/public/public-outlet-closed-banner";
import { SelectedOutletValidator } from "@/components/public/selected-outlet-validator";
import { readAdminAuthStateSafely } from "@/lib/admin-auth";
import { fetchActiveOutlets } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { getServerSessionSafely } from "@/lib/safe-auth";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const [runtime, selectedOutletCode, sessionResult] = await Promise.all([
    getRequestRuntimeConfig(),
    readSelectedOutletCookie(),
    getServerSessionSafely({ headers: requestHeaders }),
  ]);
  const session = sessionResult.status === "ok" ? sessionResult.session : null;
  const outlets = await fetchActiveOutlets(runtime);
  const selectedOutlet = selectedOutletCode
    ? (outlets.find((outlet) => outlet.code === selectedOutletCode) ?? null)
    : null;
  const authStateResult = session
    ? await readAdminAuthStateSafely(session.user.id, runtime.market.market)
    : null;
  const authState =
    authStateResult?.status === "ok" ? authStateResult.authState : null;
  const roleNavTargets: PublicRoleNavTarget[] = [];
  const memberships = authState?.memberships ?? [];

  if (memberships.some((membership) => membership.role === "super_admin")) {
    roleNavTargets.push("superadmin");
  }
  if (memberships.some((membership) => membership.role === "outlet_admin")) {
    roleNavTargets.push("admin");
  }
  if (memberships.some((membership) => membership.role === "kitchen_staff")) {
    roleNavTargets.push("kds");
  }
  if (memberships.some((membership) => membership.role === "counter_staff")) {
    roleNavTargets.push("counter");
  }
  if (memberships.some((membership) => membership.role === "delivery_staff")) {
    roleNavTargets.push("delivery");
  }

  return (
    <PublicLayoutFrame>
      <div className="sticky top-0 z-40 shrink-0 border-b border-border/70 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <PublicTopBar
          initialOutlets={outlets}
          initialSelectedOutlet={selectedOutlet}
          user={
            session?.user
              ? { name: session.user.name, email: session.user.email }
              : null
          }
        />
        <Suspense fallback={null}>
          <PublicSearchBar />
        </Suspense>
        <Suspense fallback={null}>
          <PublicOutletClosedBanner />
        </Suspense>
      </div>
      <Suspense fallback={null}>
        <PublicBreadcrumbsBar initialOutlets={outlets} />
      </Suspense>
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </main>
      {/* Footer shows only on primary-nav tab pages; the gate always renders
          the dock clearance so the floating dock never overlaps content. */}
      <PublicFooterGate />
      <PublicBottomDock
        locale={runtime.market.locale}
        roleNavTargets={roleNavTargets}
      />
      <OutletSelectorMount initialOutlets={outlets} />
      <SelectedOutletValidator />
    </PublicLayoutFrame>
  );
}
