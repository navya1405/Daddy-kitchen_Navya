import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchActiveBranches } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

function formatPaymentProviderLabel(paymentProvider: "stripe" | "razorpay") {
  return paymentProvider === "stripe" ? "Stripe" : "Razorpay";
}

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
            <Badge variant="outline">Frontend shell</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Phase 2</p>
            <h1 className="max-w-3xl text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              Public, admin, and kitchen areas are now reduced to clean route
              shells.
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              This home route keeps market-aware runtime behavior and seeded
              branch discovery, but removes the heavy ordering prototype so
              frontend work can start from a much smaller surface area.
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
                formatPaymentProviderLabel(runtime.market.paymentProvider),
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-b border-b-border py-3 last:border-b-0"
              >
                <p className="editorial-label">{label}</p>
                <p className="text-base">{value}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          {
            title: "Public routes",
            description:
              "Landing area for branch browsing, menu layouts, cart work, and future customer screens.",
            href: "/",
            cta: "Open public shell",
          },
          {
            title: "Admin routes",
            description:
              "Seeded staff login plus a role-aware placeholder shell for admin screen work.",
            href: "/admin",
            cta: "Open admin shell",
          },
          {
            title: "KDS routes",
            description:
              "Branch PIN login plus a queue snapshot shell for kitchen display workflows.",
            href: "/kds",
            cta: "Open KDS shell",
          },
        ].map((area) => (
          <Card
            key={area.title}
            className="home-shell px-5 py-6 md:px-6 md:py-6"
          >
            <CardHeader className="gap-3 px-0 pb-0">
              <p className="editorial-label">Route area</p>
              <CardTitle className="text-3xl leading-[0.95]">
                {area.title}
              </CardTitle>
              <CardDescription>{area.description}</CardDescription>
            </CardHeader>
            <CardContent className="px-0 pt-5">
              <Button asChild>
                <Link href={area.href}>{area.cta}</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="home-shell px-5 py-6 md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="editorial-label">Branch shells</p>
            <h2 className="text-3xl leading-[0.95] sm:text-4xl">
              Start public screen work by branch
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
                    <Link href={`/branches/${branch.code}`}>
                      Open branch shell
                    </Link>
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
