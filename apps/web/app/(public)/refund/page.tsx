import type { Metadata } from "next";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

export const metadata: Metadata = {
  title: "Refund Policy | Daddy's Kitchen",
  description: "How refunds and cancellations work at Daddy's Kitchen.",
};

// TODO (management / legal): the content below is placeholder copy and must be
// reviewed and approved before launch. Replace with the finalised refund terms
// (windows, eligibility, timelines) and update LAST_UPDATED.
const LAST_UPDATED = "3 July 2026";

export default function RefundPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Refund Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {LAST_UPDATED}
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          We want you to enjoy every order. If something isn&apos;t right, this
          policy explains when you can get a refund and how to request one.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>When you may be eligible for a refund</h2>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
          <li>Your order didn&apos;t arrive.</li>
          <li>Items were missing from your order.</li>
          <li>
            The food arrived in an unacceptable condition or was significantly
            different from what you ordered.
          </li>
        </ul>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Cancellations</h2>
        <p className="leading-relaxed text-muted-foreground">
          Because meals are prepared fresh, an order can usually only be
          cancelled before the kitchen has started preparing it. Contact us as
          soon as possible if you need to cancel.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>How to request a refund</h2>
        <p className="leading-relaxed text-muted-foreground">
          Contact us with your order details and a description of the problem. We
          may ask for a photo where relevant. Please get in touch as soon as you
          can after receiving your order.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>How refunds are issued</h2>
        <p className="leading-relaxed text-muted-foreground">
          Approved refunds are returned to your original payment method. The time
          it takes to appear depends on your bank or card provider.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Contact</h2>
        <p className="leading-relaxed text-muted-foreground">
          To request a refund or ask a question, email us at{" "}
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
