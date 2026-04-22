import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function OrdersHubPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Your orders
      </h1>
      <p className="text-sm leading-relaxed text-muted-foreground">
        Track a delivery with your order number, or head back to the menu to
        place something new.
      </p>
      <Button asChild className="rounded-full bg-primary hover:bg-primary/90">
        <Link href="/search">Browse kitchens</Link>
      </Button>
    </div>
  );
}
