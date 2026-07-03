import type { Metadata } from "next";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/lib/support-contact";

export const metadata: Metadata = {
  title: "FAQ | Daddy's Kitchen",
  description: "Frequently asked questions about ordering with Daddy's Kitchen.",
};

// TODO (management): confirm and replace the placeholder answers below with
// approved copy. Add or remove questions as needed.
const FAQS: { question: string; answer: string }[] = [
  {
    question: "How do I place an order?",
    answer:
      "Browse the kitchens near you, add the dishes you want to your cart, choose delivery or pickup, and check out. You'll get a confirmation once your order is placed.",
  },
  {
    question: "What are your delivery areas and times?",
    answer:
      "Delivery availability and times depend on the kitchen you order from and your location. The available options are shown at checkout.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "We accept the payment methods shown at checkout. Card payments are handled securely by our payment provider — we never store your full card details.",
  },
  {
    question: "Can I change or cancel my order?",
    answer:
      "If your order hasn't been prepared yet, contact us as soon as possible and we'll do our best to help. Once a kitchen has started cooking, changes may not be possible.",
  },
  {
    question: "How do refunds work?",
    answer:
      "If something goes wrong with your order, please reach out. Refund eligibility and timelines are covered in our Refund Policy.",
  },
];

export default function FaqPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Frequently Asked Questions</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Quick answers to the questions we hear most.
      </p>

      <div className="mt-8 space-y-8">
        {FAQS.map((faq) => (
          <section key={faq.question} className="space-y-2">
            <h2>{faq.question}</h2>
            <p className="leading-relaxed text-muted-foreground">
              {faq.answer}
            </p>
          </section>
        ))}
      </div>

      <section className="mt-10 space-y-4">
        <h2>Didn&apos;t find your answer?</h2>
        <p className="leading-relaxed text-muted-foreground">
          Check our{" "}
          <Link
            href="/help"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Help Center
          </Link>{" "}
          or email us at{" "}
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
