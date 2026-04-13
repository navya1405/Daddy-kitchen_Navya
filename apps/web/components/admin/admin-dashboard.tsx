"use client";

import { LayoutDashboard, LogOut, Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";

import type { AdminAuthState } from "@/lib/admin-auth";
import { authClient } from "@/lib/auth-client";
import type { ProtectedAdminData } from "@repo/shared";
import { SimpleLogin } from "@/components/auth/simple-login";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type AdminRuntimeConfig = {
  market: string;
  currency: string;
  taxMode: string;
  paymentProvider: string;
};

type AdminDashboardProps = {
  runtime: AdminRuntimeConfig;
  initialAuthState: AdminAuthState | null;
  protectedData: ProtectedAdminData | null;
  protectedErrorMessage: string | null;
};

function getRoleLabel(role: AdminAuthState["memberships"][number]["role"]) {
  if (role === "super_admin") return "Super admin";
  if (role === "outlet_admin") return "Outlet admin";
  if (role === "delivery_staff") return "Delivery staff";
  return "Kitchen staff";
}

export function AdminDashboard({
  runtime,
  initialAuthState,
  protectedData,
  protectedErrorMessage,
}: AdminDashboardProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  function refreshAdminPage() {
    startTransition(() => {
      router.refresh();
    });
  }

  async function handleLogout() {
    setIsBusy(true);
    await authClient.signOut();
    refreshAdminPage();
    setIsBusy(false);
  }

  if (!initialAuthState) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg items-center justify-center px-4 py-8">
        <SimpleLogin
          areaLabel="Admin"
          marketLabel={runtime.market}
          callbackURL="/admin"
          title="Admin sign in"
          description="Sign in to access your administrative dashboard."
        />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[100rem] flex-col gap-6 px-4 py-8 md:px-8 lg:px-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-bold">{initialAuthState.user.name}</h1>
          <p className="text-muted-foreground mt-1">
            {initialAuthState.user.email}
          </p>
        </div>
        <Button
          disabled={isBusy}
          onClick={handleLogout}
          variant="outline"
          className="w-fit"
        >
          <LogOut className="mr-2 size-4" />
          Sign out
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Memberships */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
            <LayoutDashboard className="size-5 text-muted-foreground" />
            <div className="grid gap-1">
              <CardTitle>Memberships</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {initialAuthState.memberships.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active memberships.
              </p>
            ) : (
              <div className="grid gap-4">
                {initialAuthState.memberships.map((membership) => (
                  <div key={membership.id} className="grid gap-2">
                    <div className="flex gap-2">
                      <Badge>{getRoleLabel(membership.role)}</Badge>
                      <Badge variant="outline">
                        {membership.market ?? runtime.market}
                      </Badge>
                    </div>
                    <p className="font-medium">
                      {membership.outletName ?? "Global market scope"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Accessible Outlets */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
            <Store className="size-5 text-muted-foreground" />
            <CardTitle>Accessible Outlets</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {initialAuthState.accessibleOutlets.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No outlets are assigned.
              </p>
            ) : (
              <div className="grid gap-4">
                {initialAuthState.accessibleOutlets.map((outlet) => (
                  <div key={outlet.id} className="grid gap-1 border-b border-border pb-3 last:border-0 last:pb-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{outlet.name}</span>
                      <Badge variant="secondary" className="text-xs">{outlet.code}</Badge>
                    </div>
                    {outlet.city && (
                      <p className="text-sm text-muted-foreground">{outlet.city}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* API payload */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
            <LayoutDashboard className="size-5 text-muted-foreground" />
            <CardTitle>Protected API Data</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {protectedData ? (
              <div className="grid gap-4">
                <p className="font-medium">{protectedData.message}</p>
                <div className="flex flex-wrap gap-2">
                  {protectedData.permissions.map((perm) => (
                     <Badge key={perm} variant="outline">{perm}</Badge>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-destructive font-medium">
                {protectedErrorMessage ?? "Unauthorized to view API data."}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
