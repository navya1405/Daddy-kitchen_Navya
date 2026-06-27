import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Cookie Policy | Daddy's Kitchen",
  description:
    "The cookies Daddy's Kitchen uses, what they are for, and how long they last.",
};

const LAST_UPDATED = "28 June 2026";

type CookieRow = {
  name: string;
  purpose: string;
  type: string;
  duration: string;
};

const COOKIES: CookieRow[] = [
  {
    name: "Better Auth session cookie",
    purpose:
      "Keeps you securely signed in as you move between pages. Set only after you log in.",
    type: "Strictly necessary",
    duration: "Session / until sign-out",
  },
  {
    name: "dk_selected_outlet",
    purpose:
      "Remembers the outlet (branch) you chose to order from so the menu and prices are correct.",
    type: "Functional",
    duration: "7 days",
  },
  {
    name: "Guest order tracking",
    purpose:
      "Lets you view the status of an order you placed as a guest, without an account.",
    type: "Strictly necessary",
    duration: "Session",
  },
];

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10 md:px-8 lg:py-14">
      <h1>Cookie Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {LAST_UPDATED}
      </p>

      <section className="mt-8 space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          A cookie is a small text file stored by your browser so a website can
          remember things between page loads. We use a small number of
          first-party cookies that are needed to run the site and remember your
          choices. We do <strong>not</strong> use advertising or cross-site
          tracking cookies, and we do not sell your data.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Cookies we use</h2>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="px-4 py-3 font-semibold">Cookie</th>
                <th className="px-4 py-3 font-semibold">Purpose</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((cookie) => (
                <tr key={cookie.name} className="border-t border-border">
                  <td className="px-4 py-3 align-top font-medium">
                    {cookie.name}
                  </td>
                  <td className="px-4 py-3 align-top text-muted-foreground">
                    {cookie.purpose}
                  </td>
                  <td className="px-4 py-3 align-top text-muted-foreground">
                    {cookie.type}
                  </td>
                  <td className="px-4 py-3 align-top text-muted-foreground">
                    {cookie.duration}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 space-y-4">
        <h2>Managing cookies</h2>
        <p className="leading-relaxed text-muted-foreground">
          Because these cookies are essential or functional, the site relies on
          them to work correctly. You can clear or block cookies in your browser
          settings at any time, but doing so may sign you out or reset your
          selected outlet. If we introduce optional analytics or marketing
          cookies in future, we will ask for your consent first where the law
          requires it and update this page.
        </p>
      </section>

      <section className="mt-10 space-y-4">
        <h2>More information</h2>
        <p className="leading-relaxed text-muted-foreground">
          For how we handle personal data more broadly, see our{" "}
          <Link
            href="/privacy"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
