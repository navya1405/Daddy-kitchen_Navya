import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | Daddy's Kitchen",
  description:
    "How Daddy's Kitchen collects, uses, and protects your personal data.",
};

const LAST_UPDATED = "28 June 2026";
// TODO: replace with the registered company name and a real contact address.
const CONTACT_EMAIL = "privacy@daddyskitchen.example";

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {LAST_UPDATED}
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          This policy explains what personal data Daddy&apos;s Kitchen collects
          when you use our ordering service, why we collect it, and the choices
          you have. It applies to our customers in the United Kingdom and India.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>What we collect</h2>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-muted-foreground">
          <li>
            <strong>Account details</strong> — your name, email, and password
            (stored securely) when you create an account or sign in.
          </li>
          <li>
            <strong>Order information</strong> — the items you order, your
            chosen outlet, delivery or pickup details, and payment status.
            Payments are processed by our payment provider; we do not store full
            card details.
          </li>
          <li>
            <strong>Device and usage data</strong> — basic information needed to
            run the site, including the small set of cookies described in our{" "}
            <Link
              href="/cookies"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Cookie Policy
            </Link>
            .
          </li>
        </ul>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Why we use it</h2>
        <p className="leading-relaxed text-muted-foreground">
          We use your data to take and fulfil your orders, keep you signed in,
          provide customer support, process payments and refunds, and meet our
          legal and tax obligations. We do not sell your personal data, and we
          do not use it for cross-site advertising.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Sharing</h2>
        <p className="leading-relaxed text-muted-foreground">
          We share data only with the providers needed to run the service — for
          example our payment processor, and email delivery — and only as far as
          required for them to perform their role. Each market&apos;s data is
          handled within its own region.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Retention</h2>
        <p className="leading-relaxed text-muted-foreground">
          We keep your data only as long as needed for the purposes above and to
          meet legal requirements, after which it is deleted or anonymised.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Your rights</h2>
        <p className="leading-relaxed text-muted-foreground">
          Depending on where you live, you may have the right to access, correct,
          or delete your personal data, and to object to or restrict certain
          uses. To exercise these rights, contact us using the details below.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Contact</h2>
        <p className="leading-relaxed text-muted-foreground">
          Questions about this policy or your data? Email us at{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </main>
  );
}
