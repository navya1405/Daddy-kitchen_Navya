"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PageStatusPanel } from "@/components/shared/page-status-panel";

export default function SuperadminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <PageStatusPanel
      title="Superadmin tools are temporarily unavailable"
      description={
        error.message ||
        "We couldn't load the superadmin workspace right now. Please try again."
      }
      actions={
        <>
          <Button onClick={reset}>Try again</Button>
          <Button variant="outline" asChild>
            <Link href="/superadmin">Back to dashboard</Link>
          </Button>
        </>
      }
    />
  );
}
