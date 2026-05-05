"use client";

import Link from "next/link";
import { useEffect } from "react";

type OutletErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function OutletError({ error, reset }: OutletErrorProps) {
  useEffect(() => {
    console.error("[outlet] route error", error);
  }, [error]);

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto w-full max-w-2xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16">
        <div className="rounded-2xl border-2 border-border bg-card p-6 text-center sm:rounded-3xl sm:p-8">
          <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
            We couldn&apos;t load this outlet&apos;s menu
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Something went wrong fetching the catalog. Try again, or pick a
            different outlet.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={reset}
              className="rounded-full border-2 border-primary bg-primary px-5 py-2 text-sm font-extrabold text-primary-foreground"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-full border-2 border-border bg-card px-5 py-2 text-sm font-extrabold text-foreground"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
