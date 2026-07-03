import type { Metadata } from "next";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

export const metadata: Metadata = {
  title: "Help Center | Daddy's Kitchen",
  description: "Find answers and get support for Daddy's Kitchen.",
};

export default function HelpCenterPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Help Center</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Answers and support for your Daddy&apos;s Kitchen orders.
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          Most questions are answered in the sections below. If you still need a
          hand, our team is only an email away.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Common topics</h2>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
          <li>
            <strong>Orders &amp; delivery</strong> — track, change, or ask about
            an order from your{" "}
            <Link
              href="/orders"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Orders
            </Link>{" "}
            page.
          </li>
          <li>
            <strong>Payments &amp; refunds</strong> — see our{" "}
            <Link
              href="/refund"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Refund Policy
            </Link>
            .
          </li>
          <li>
            <strong>Frequently asked questions</strong> — browse the{" "}
            <Link
              href="/faq"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              FAQ
            </Link>
            .
          </li>
        </ul>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Still need help?</h2>
        <p className="leading-relaxed text-muted-foreground">
          Email our support team at{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>{" "}
          and we&apos;ll get back to you as soon as we can.
        </p>
      </section>
    </main>
  );
}
