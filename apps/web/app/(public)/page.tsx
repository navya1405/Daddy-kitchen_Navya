import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchActiveBranches } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function PublicHomePage() {
  const runtime = await getRequestRuntimeConfig();
  const branches = await fetchActiveBranches(runtime);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[96rem] flex-col gap-4 px-4 py-4 sm:px-5 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-6 px-5 py-6 md:grid-cols-[1.1fr_0.9fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge>{runtime.market.market}</Badge>
            <Badge variant="secondary">{runtime.market.currency}</Badge>
            <Badge variant="outline">{runtime.market.taxMode}</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Phase 4 - Customer Flow</p>
            <h1 className="max-w-3xl text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              Pick your branch first, then order across multiple kitchens in one
              checkout.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              Branches are filtered by the active market from your host.
              Checkout is guest-only and uses mocked payment with visible
              provider labels.
            </p>
          </div>
        </div>
        <Card className="warm-panel px-4 py-4 sm:px-5 sm:py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <p className="editorial-label">Runtime context</p>
            <CardTitle className="text-2xl">Current market settings</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Market", runtime.market.market],
              ["Currency", runtime.market.currency],
              ["Tax label", runtime.market.taxMode],
              [
                "Payment provider",
                runtime.market.paymentProvider === "stripe"
                  ? "Stripe"
                  : "Razorpay",
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-b-border py-3 last:border-b-0"
              >
                <p className="editorial-label">{label}</p>
                <p className="text-base capitalize">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="home-shell px-5 py-6 md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="editorial-label">Branch picker</p>
            <h2 className="text-3xl leading-[0.95] sm:text-4xl">
              Choose a branch
            </h2>
          </div>
          <Badge variant="outline">{branches.length} active branches</Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {branches.length === 0 ? (
            <p className="col-span-full border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
              No active branches are available for this market yet.
            </p>
          ) : (
            branches.map((branch) => (
              <Card key={branch.id} className="px-4 py-4">
                <CardHeader className="gap-2 px-0 pb-3">
                  <Badge variant="secondary" className="w-fit">
                    {branch.code}
                  </Badge>
                  <CardTitle className="text-2xl leading-tight">
                    {branch.name}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">{branch.city}</p>
                </CardHeader>
                <CardContent className="grid gap-4 px-0 pb-0">
                  <p className="text-sm leading-7 text-muted-foreground">
                    {branch.address}
                  </p>
                  <Button asChild>
                    <Link href={`/branches/${branch.code}`}>Start order</Link>
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
