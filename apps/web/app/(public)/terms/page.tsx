import type { Metadata } from "next";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

export const metadata: Metadata = {
  title: "Terms of Service | Daddy's Kitchen",
  description: "The terms that govern your use of Daddy's Kitchen.",
};

// TODO (management / legal): the content below is placeholder copy and must be
// reviewed and approved by legal before launch. Replace with the finalised
// terms and update LAST_UPDATED.
const LAST_UPDATED = "3 July 2026";

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Terms of Service</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {LAST_UPDATED}
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          These terms govern your use of the Daddy&apos;s Kitchen website and
          ordering service. By creating an account or placing an order, you agree
          to these terms. Please read them carefully.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Using our service</h2>
        <p className="leading-relaxed text-muted-foreground">
          You must provide accurate account and delivery information and use the
          service only for lawful purposes. You are responsible for keeping your
          account details secure.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Orders and pricing</h2>
        <p className="leading-relaxed text-muted-foreground">
          Prices, availability, and delivery options are shown at checkout and
          may change. An order is confirmed once you receive confirmation from
          us. We may decline or cancel an order where necessary — for example if
          an item is unavailable.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Payments</h2>
        <p className="leading-relaxed text-muted-foreground">
          Payments are processed securely by our payment provider. Refunds,
          where applicable, are handled in line with our{" "}
          <Link
            href="/refund"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Refund Policy
          </Link>
          .
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Cancellations</h2>
        <p className="leading-relaxed text-muted-foreground">
          Because meals are prepared fresh, cancellation may not be possible once
          a kitchen has started preparing your order. Contact us as early as
          possible if you need to make a change.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Liability</h2>
        <p className="leading-relaxed text-muted-foreground">
          We work to provide a reliable service but cannot guarantee it will
          always be uninterrupted or error-free. Nothing in these terms limits
          any rights you have under applicable law.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Changes to these terms</h2>
        <p className="leading-relaxed text-muted-foreground">
          We may update these terms from time to time. The latest version will
          always be available on this page.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Contact</h2>
        <p className="leading-relaxed text-muted-foreground">
          Questions about these terms? Email us at{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>
    </main>
  );
}
