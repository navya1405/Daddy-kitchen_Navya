import { Suspense } from "react";
import { headers } from "next/headers";

import { OutletSelectorMount } from "@/components/public/outlet-selector-mount";
import { PublicBottomDock } from "@/components/public/public-bottom-dock";
import { PublicBreadcrumbsBar } from "@/components/public/public-breadcrumbs-bar";
import { PublicSearchBar } from "@/components/public/public-search-bar";
import { PublicTopBar } from "@/components/public/public-top-bar";
import { SelectedOutletValidator } from "@/components/public/selected-outlet-validator";
import { readAdminAuthState } from "@/lib/admin-auth";
import { auth } from "@/lib/auth";
import { fetchActiveOutlets } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";
import { readSelectedOutletCookie } from "@/lib/storage/selected-outlet-server";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  const [runtime, selectedOutletCode, session] = await Promise.all([
    getRequestRuntimeConfig(),
    readSelectedOutletCookie(),
    auth.api.getSession({ headers: requestHeaders }),
  ]);
  const outlets = await fetchActiveOutlets(runtime);
  const selectedOutlet = selectedOutletCode
    ? (outlets.find((outlet) => outlet.code === selectedOutletCode) ?? null)
    : null;
  const authState = session
    ? await readAdminAuthState(session.user.id, runtime.market.market)
    : null;
  const staffNavTarget = authState?.memberships.some(
    (membership) => membership.role === "kitchen_staff",
  )
    ? "kds"
    : authState?.memberships.some(
          (membership) => membership.role === "counter_staff",
        )
      ? "counter"
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="sticky top-0 z-40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <PublicTopBar
          initialOutlets={outlets}
          initialSelectedOutlet={selectedOutlet}
          user={session?.user ? { name: session.user.name, email: session.user.email } : null}
        />
        <Suspense fallback={null}>
          <PublicSearchBar />
        </Suspense>
      </div>
      <PublicBreadcrumbsBar initialOutlets={outlets} />
      <main className="flex-1 pb-[calc(5.5rem+5.75rem+1rem+env(safe-area-inset-bottom,0px))]">
        {children}
      </main>
      <PublicBottomDock
        locale={runtime.market.locale}
        staffNavTarget={staffNavTarget}
      />
      <OutletSelectorMount initialOutlets={outlets} />
      <SelectedOutletValidator />
    </div>
  );
}
