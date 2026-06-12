import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";

type PayHubPageProps = {
  searchParams?: Promise<{
    amountMinor?: string;
    currency?: string;
    items?: string;
  }>;
};

export default async function PayHubPage({ searchParams }: PayHubPageProps) {
  const params = (await searchParams) ?? {};
  const amountMinor = Number(params.amountMinor ?? 0);
  const currency = params.currency ?? "INR";
  const itemCount = Number(params.items ?? 0);
  const safeAmountMinor =
    Number.isFinite(amountMinor) && amountMinor > 0 ? amountMinor : 105200;
  const safeItemCount =
    Number.isFinite(itemCount) && itemCount > 0 ? itemCount : 3;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex items-center gap-2">
        <Button variant="ghost" size="icon-sm" asChild className="rounded-lg">
          <Link href="/">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <h1 className="text-xl font-extrabold">Payment</h1>
      </div>

      <div className="space-y-3">
        <section className="rounded-2xl border border-primary-100 bg-card p-4 shadow-xs sm:p-5">
          <p className="text-[0.67rem] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            Amount payable
          </p>
          <p className="mt-1 text-4xl font-extrabold tracking-tight text-foreground">
            {formatMoney(safeAmountMinor, currency, "en-IN")}
          </p>
          <div className="mt-3 flex items-center gap-2 border-t border-primary-100 pt-3">
            <span className="rounded-full bg-surface-warm px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-primary">
              UPI
            </span>
            <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-semibold text-primary-700">
              {safeItemCount} items
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
              Sasi's order
            </span>
          </div>
        </section>

        <section className="rounded-2xl border border-primary-100 bg-card p-4 shadow-xs sm:p-5">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-foreground">
            What happens next
          </h2>
          <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li>
              <span className="mr-2 font-semibold text-primary">1.</span>
              We securely authorize payment with your bank / UPI app.
            </li>
            <li>
              <span className="mr-2 font-semibold text-primary">2.</span>
              The kitchen is notified only after payment succeeds.
            </li>
            <li>
              <span className="mr-2 font-semibold text-primary">3.</span>
              You'll get live updates on prep & delivery.
            </li>
          </ol>
        </section>

        <section className="rounded-xl border border-primary-100 bg-card px-4 py-2.5 text-xs text-muted-foreground">
          🔒 Secured by industry-standard encryption · PCI DSS ready demo
        </section>

        <Button className="h-12 w-full rounded-xl bg-primary text-base font-extrabold hover:bg-primary/90">
          Pay {formatMoney(safeAmountMinor, currency, "en-IN")}
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            className="rounded-xl border-primary text-primary"
          >
            Demo success
          </Button>
          <Button
            variant="outline"
            className="rounded-xl border-primary text-primary"
          >
            Demo fail
          </Button>
        </div>
      </div>
    </div>
  );
}
