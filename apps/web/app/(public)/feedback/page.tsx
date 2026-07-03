import type { Metadata } from "next";
import { FEEDBACK_MAILTO, SUPPORT_EMAIL } from "@/lib/support-contact";

export const metadata: Metadata = {
  title: "Give Feedback | Daddy's Kitchen",
  description: "Share your feedback and help us improve Daddy's Kitchen.",
};

export default function FeedbackPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Give Feedback</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        We&apos;d love to hear from you.
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          Whether it&apos;s a compliment for one of our kitchens, an idea for a
          new feature, or something that didn&apos;t go quite right — your
          feedback helps us cook up a better experience.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Send us your thoughts</h2>
        <p className="leading-relaxed text-muted-foreground">
          Email us at{" "}
          <a
            href={FEEDBACK_MAILTO}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {SUPPORT_EMAIL}
          </a>{" "}
          with the subject &ldquo;Feedback&rdquo; and tell us what&apos;s on your
          mind. We read every message.
        </p>
      </section>
    </main>
  );
}
