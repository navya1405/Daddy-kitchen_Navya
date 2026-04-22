import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  PublicDetailCard,
  PublicFeatureCard,
  PublicHero,
  PublicInfoPill,
  PublicPageShell,
  PublicSectionHeader,
} from "@/components/public/public-shell";
import type { Outlet } from "@/lib/public-api";
import type { AppRuntimeConfig } from "@repo/config";

function formatPaymentProviderLabel(paymentProvider: "stripe" | "razorpay") {
  return paymentProvider === "stripe" ? "Stripe" : "Razorpay";
}

type DevRouteOverviewProps = {
  runtime: AppRuntimeConfig;
  outlets: Outlet[];
};

function DevRouteOverview({ runtime, outlets }: DevRouteOverviewProps) {
  return (
    <PublicPageShell>
      <PublicHero
        badges={
          <>
            <PublicInfoPill>{runtime.market.market}</PublicInfoPill>
            <PublicInfoPill variant="secondary">
              {runtime.market.currency}
            </PublicInfoPill>
            <PublicInfoPill variant="outline">Public routes</PublicInfoPill>
          </>
        }
        eyebrow="Guest ordering"
        title="Bright public route shells are ready for the first customer-facing rebuild."
        description="This internal page keeps the live market context and seeded outlet discovery visible while customer-facing work continues on the real landing page and transaction flow."
        aside={
          <PublicDetailCard
            eyebrow="Runtime context"
            title="Current market settings"
            items={[
              { label: "Market", value: runtime.market.market },
              { label: "Currency", value: runtime.market.currency },
              { label: "Tax label", value: runtime.market.taxMode },
              {
                label: "Payment provider",
                value: formatPaymentProviderLabel(
                  runtime.market.paymentProvider,
                ),
              },
            ]}
          />
        }
      />

      <section className="grid gap-4 lg:grid-cols-3">
        {[
          {
            title: "Public routes",
            description:
              "Landing area for outlet browsing, menu layouts, cart work, and guest ordering screens.",
            href: "/",
            cta: "Open customer home",
          },
          {
            title: "Admin routes",
            description:
              "Seeded staff login plus a role-aware placeholder shell for admin screen work.",
            href: "/admin",
            cta: "Open admin shell",
          },
          {
            title: "Superadmin routes",
            description:
              "Separate super admin gate backed by membership-aware protected API checks.",
            href: "/superadmin",
            cta: "Open superadmin shell",
          },
          {
            title: "Account routes",
            description:
              "Customer login, registration, and a signed-in account snapshot from the API.",
            href: "/account",
            cta: "Open account shell",
          },
          {
            title: "KDS routes",
            description:
              "Outlet PIN login plus a queue snapshot shell for kitchen display workflows.",
            href: "/kds",
            cta: "Open KDS shell",
          },
        ].map((area) => (
          <PublicFeatureCard
            key={area.title}
            eyebrow="Route area"
            title={area.title}
            description={area.description}
            action={
              <Button asChild>
                <Link href={area.href}>{area.cta}</Link>
              </Button>
            }
          />
        ))}
      </section>

      <section className="public-section-card px-5 py-6 md:px-8 md:py-8 lg:px-10 lg:py-10">
        <PublicSectionHeader
          eyebrow="Outlet shells"
          title="Internal route shortcuts"
          description="This developer route keeps the outlet shortcuts visible while the real customer home moves back to the root route."
          action={
            <PublicInfoPill variant="outline">
              {outlets.length} active outlets
            </PublicInfoPill>
          }
        />

        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {outlets.length === 0 ? (
            <p className="col-span-full border border-dashed border-border p-4 text-sm leading-7 text-muted-foreground">
              No active outlets are available for this market yet.
            </p>
          ) : (
            outlets.map((outlet) => (
              <PublicFeatureCard
                key={outlet.id}
                eyebrow="Outlet"
                title={outlet.name}
                description={outlet.address || "Outlet address coming soon"}
                badge={
                  <PublicInfoPill variant="secondary">
                    {outlet.code}
                  </PublicInfoPill>
                }
                action={
                  <div className="grid gap-4">
                    <p className="text-sm font-medium text-muted-foreground">
                      {outlet.city || "City not set"}
                    </p>
                    <Button asChild>
                      <Link href={`/outlets/${outlet.code}`}>
                        Open outlet shell
                      </Link>
                    </Button>
                  </div>
                }
              />
            ))
          )}
        </div>
      </section>
    </PublicPageShell>
  );
}

export { DevRouteOverview };
