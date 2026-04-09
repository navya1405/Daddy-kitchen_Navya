import Link from "next/link";
import { notFound } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { fetchBranchMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

function formatPaymentProviderLabel(paymentProvider: "stripe" | "razorpay") {
  return paymentProvider === "stripe" ? "Stripe" : "Razorpay";
}

type BranchMenuPageProps = {
  params: Promise<{
    branchCode: string;
  }>;
};

export default async function BranchMenuPage({ params }: BranchMenuPageProps) {
  const { branchCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const branchMenu = await fetchBranchMenu(runtime, branchCode);

  if (!branchMenu) {
    notFound();
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[96rem] flex-col gap-4 px-4 py-4 sm:px-5 md:px-8 md:py-8 lg:px-12">
      <section className="home-shell grid gap-5 px-5 py-6 md:grid-cols-[1.08fr_0.92fr] md:px-8 md:py-8 lg:px-12 lg:py-10">
        <div className="grid gap-4">
          <div className="flex flex-wrap gap-2.5">
            <Badge>{branchMenu.branch.code}</Badge>
            <Badge variant="secondary">{branchMenu.market.currency}</Badge>
            <Badge variant="outline">Public shell</Badge>
          </div>
          <div className="grid gap-3">
            <p className="editorial-label">Branch area</p>
            <h1 className="text-4xl leading-[0.92] sm:text-5xl md:text-6xl">
              {branchMenu.branch.name}
            </h1>
            <p className="max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              This route now acts as a public branch shell. It keeps live branch
              and market context, while leaving menu, cart, and checkout UI
              ready to be rebuilt by the frontend team.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/">Back to branches</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/admin">Open admin shell</Link>
            </Button>
          </div>
        </div>

        <Card className="warm-panel px-4 py-4 sm:px-5 sm:py-5">
          <CardHeader className="gap-3 border-b border-b-border pb-4">
            <p className="editorial-label">Branch snapshot</p>
            <CardTitle className="text-2xl">Current backend context</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-0 px-0 py-0">
            {[
              ["Branch", branchMenu.branch.name],
              ["City", branchMenu.branch.city],
              ["Kitchens", String(branchMenu.kitchens.length)],
              [
                "Payment provider",
                formatPaymentProviderLabel(branchMenu.market.paymentProvider),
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

      <section className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <p className="editorial-label">Available kitchens</p>
            <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
              Keep the real branch data visible
            </CardTitle>
            <CardDescription>
              The route still fetches live kitchen names so future public
              screens have real branch context from day one.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {branchMenu.kitchens.length === 0 ? (
              <p className="border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
                This branch does not have active kitchens yet.
              </p>
            ) : (
              branchMenu.kitchens.map((kitchen) => (
                <div
                  key={kitchen.id}
                  className="border border-border bg-card px-4 py-4"
                >
                  <p className="editorial-label">Kitchen</p>
                  <p className="mt-2 text-lg font-medium">{kitchen.name}</p>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">
                    {kitchen.categories.length} categories are already available
                    for this branch.
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="home-shell px-5 py-6 md:px-8 md:py-8">
          <CardHeader className="gap-3 px-0 pb-0">
            <p className="editorial-label">Suggested screen slots</p>
            <CardTitle className="text-3xl leading-[0.95] sm:text-4xl">
              Build the public experience here
            </CardTitle>
            <CardDescription>
              The old ordering prototype is gone. These placeholders mark the
              next UI pieces without forcing any implementation details yet.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 px-0 pt-5">
            {[
              {
                title: "Branch hero",
                description:
                  "Space for promos, branch details, and delivery or pickup framing.",
              },
              {
                title: "Menu explorer",
                description:
                  "Reserved area for kitchen navigation, category tabs, and item cards.",
              },
              {
                title: "Cart and checkout",
                description:
                  "Placeholder for cart drawer, guest details, and payment handoff UI.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="border border-border bg-card px-4 py-4"
              >
                <p className="editorial-label">Placeholder</p>
                <p className="mt-2 text-lg font-medium">{item.title}</p>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  {item.description}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
