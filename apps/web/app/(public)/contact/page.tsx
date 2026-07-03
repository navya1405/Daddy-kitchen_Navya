import type { Metadata } from "next";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

export const metadata: Metadata = {
  title: "Contact Us | Daddy's Kitchen",
  description: "Get in touch with the Daddy's Kitchen support team.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Contact Us</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We&apos;re here to help.
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          Questions about an order, your account, or anything else? Our support
          team is happy to help.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Email</h2>
        <p className="leading-relaxed text-muted-foreground">
          Reach us any time at{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>
          . We aim to reply within one business day.
        </p>
      </section>

      {/* TODO (management): add phone number, postal/registered address, and
          support hours once confirmed. */}
    </main>
  );
}
