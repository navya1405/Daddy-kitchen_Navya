"use client";

import { LogOut, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useState } from "react";

import type { AdminAuthState } from "@/lib/admin-auth";
import { authClient } from "@/lib/auth-client";
import type { Market, ProtectedSuperAdminData } from "@repo/shared";
import { SimpleLogin } from "@/components/auth/simple-login";
import { OutletsManager } from "@/components/superadmin/outlets-manager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type SuperadminDashboardProps = {
  market: Market;
  authState: AdminAuthState | null;
  protectedData: ProtectedSuperAdminData | null;
  errorMessage: string | null;
};

export function SuperadminDashboard({
  market,
  authState,
  protectedData,
  errorMessage,
}: SuperadminDashboardProps) {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);

  const isSignedIn = authState !== null;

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

  if (!isSignedIn) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg items-center justify-center px-4 py-8">
        <SimpleLogin
          areaLabel="Superadmin"
          marketLabel={market}
          callbackURL="/superadmin"
          title="Superadmin sign in"
          description="Sign in to access market control operations."
        />
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[80rem] flex-col gap-6 px-4 py-8 md:px-8 lg:px-12">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="default">Superadmin</Badge>
            <Badge variant="secondary">{market}</Badge>
          </div>
          <h1 className="text-4xl font-bold">{authState.user.name}</h1>
          <p className="text-muted-foreground mt-1">{authState.user.email}</p>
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

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
            <ShieldCheck className="size-5 text-muted-foreground" />
            <div className="grid gap-1">
              <CardTitle>Superadmin API Payload</CardTitle>
              <CardDescription>
                Role-protected data from from the backend.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            {protectedData ? (
              <div className="grid gap-6">
                <div className="grid gap-2">
                  <p className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    Control Surface
                  </p>
                  <ul className="list-disc list-inside space-y-1">
                    {protectedData.controls.map((control) => (
                      <li key={control} className="text-sm text-foreground">
                        {control}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="rounded-md bg-destructive/10 p-4">
                <p className="text-sm text-destructive font-medium">
                  {errorMessage ??
                    "The API rejects this route for users without a `super_admin` membership."}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {protectedData && <OutletsManager market={market} />}
    </main>
  );
}
