import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function PayHubPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 px-4 py-12 text-center">
      <h1 className="text-2xl font-bold tracking-tight text-[#1a1a1a]">
        Pay
      </h1>
      <p className="text-sm leading-relaxed text-[#6b6b6b]">
        Saved cards and wallet will show here. For now, complete checkout from
        your cart when you order.
      </p>
      <Button asChild variant="outline" className="rounded-full border-[#FF7D29] text-[#FF7D29]">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
