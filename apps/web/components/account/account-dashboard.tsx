import { User, ShieldCheck, LifeBuoy } from "lucide-react";
import type { ProtectedAccountData } from "@repo/shared";

import { EmailAuthPanel } from "@/components/auth/email-auth-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SUPPORT_MAILTO, SUPPORT_EMAIL } from "@/lib/support-contact";

type AccountDashboardProps = {
  market: string;
  accountData: ProtectedAccountData;
};

export function AccountDashboard({
  market,
  accountData,
}: AccountDashboardProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-8 px-4 py-10 md:px-8 lg:py-14">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between border-b border-border pb-8">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Badge variant="secondary">Customer Account</Badge>
            <Badge variant="outline">{market}</Badge>
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Your Account</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Manage your personal data and settings.
          </p>
        </div>

        <div className="w-full md:w-auto">
          {/* We reuse the signed-in state of EmailAuthPanel just to show the signout button cleanly if we want, 
              but it's better to just render the signout directly. Since EmailAuthPanel handles logout internally, 
              let's just render the minimal signed-in view of it. */}
          <EmailAuthPanel
            areaLabel=""
            marketLabel=""
            callbackURL="/account"
            title=""
            description=""
            authenticatedTitle={accountData.user.name}
            authenticatedDescription={accountData.user.email}
            signedIn={true}
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
            <User className="size-5 text-muted-foreground" />
            <CardTitle>Profile Details</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 grid gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Name</p>
              <p className="text-base font-medium">{accountData.user.name}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-base font-medium">{accountData.user.email}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 lg:col-span-3">
          <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
            <LifeBuoy className="size-5 text-muted-foreground" />
            <CardTitle>Help &amp; support</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Reach our team — we reply on working days typically within one business day.{" "}
              <span className="font-medium text-foreground">{SUPPORT_EMAIL}</span>
            </p>
            <Button asChild className="shrink-0 rounded-full font-semibold">
              <a href={SUPPORT_MAILTO}>Email support</a>
            </Button>
          </CardContent>
        </Card>

        {accountData.memberships.length > 0 && (
          <Card className="md:col-span-2">
            <CardHeader className="flex flex-row items-center gap-3 space-y-0 border-b border-border pb-4">
              <ShieldCheck className="size-5 text-muted-foreground" />
              <CardTitle>Business Memberships</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 grid gap-4 md:grid-cols-2">
              {accountData.memberships.map((membership) => (
                <div
                  key={membership.id}
                  className="border border-border rounded-lg p-4 bg-muted/20"
                >
                  <p className="font-semibold">
                    {membership.role.replace("_", " ")}
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {membership.outletName ?? "Global scope"}
                    {membership.outletCode ? ` • ${membership.outletCode}` : ""}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </main>
  );
}
