"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { StaticOrdersDemoList } from "@/components/public/static-orders-demos";

type GuestAccountShellProps = {
  market: string;
};

export function GuestAccountShell({ market }: GuestAccountShellProps) {
  const [locale, setLocale] = useState("en-GB");

  useEffect(() => {
    setLocale(
      typeof navigator !== "undefined" && navigator.language
        ? navigator.language
        : "en-GB",
    );
  }, []);

  return (
    <div className="mx-auto w-full max-w-lg space-y-8 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Account · {market}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">You are browsing as a guest</h1>
        <p className="text-sm text-muted-foreground">
          Orders below are samples. Sign in when you want a real account and order history.
        </p>
      </header>

      <StaticOrdersDemoList
        locale={locale}
        title="What your orders will look like"
        subtitle="Static preview — not tied to your session."
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild className="rounded-full">
          <Link href="/login">Sign in</Link>
        </Button>
        <Button asChild variant="outline" className="rounded-full">
          <Link href="/signup">Create account</Link>
        </Button>
        <Button asChild variant="ghost" className="rounded-full">
          <Link href="/search">Browse kitchens</Link>
        </Button>
      </div>
    </div>
  );
}
