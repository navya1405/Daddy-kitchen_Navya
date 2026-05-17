import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

export function KdsBackCompletedLink() {
  return (
    <div className="border-b border-border bg-card px-4 py-2 md:px-8">
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
        href="/kds/completed"
      >
        <ArrowLeftIcon className="size-4" />
        Back to Completed Log
      </Link>
    </div>
  );
}
