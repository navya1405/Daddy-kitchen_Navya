import Link from "next/link";
import { ArrowLeft, Clock, MapPin } from "lucide-react";
import { notFound } from "next/navigation";

import { BranchMenuExplorer } from "@/components/public/branch-menu-explorer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchBranchMenu } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

type BranchMenuPageProps = {
  params: Promise<{
    branchCode: string;
  }>;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export default async function BranchMenuPage({ params }: BranchMenuPageProps) {
  const { branchCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const branchMenu = await fetchBranchMenu(runtime, branchCode);

  if (!branchMenu) {
    notFound();
  }

  const { branch, kitchens } = branchMenu;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      {/* Back link */}
      <Button variant="ghost" size="sm" asChild className="mb-4">
        <Link href="/">
          <ArrowLeft className="mr-1.5 h-4 w-4" />
          Back to Home
        </Link>
      </Button>

      {/* Branch Hero */}
      <section className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {branch.name}
        </h1>

        <div className="mt-2 flex items-center gap-3 text-muted-foreground">
          <span className="inline-flex items-center gap-1 text-sm">
            <MapPin className="h-4 w-4" />
            {branch.city}
          </span>
          <span className="inline-flex items-center gap-1 text-sm">
            <Clock className="h-4 w-4" />
            20–30 min
          </span>
        </div>

        <p className="mt-3 text-muted-foreground">
          Order fresh food from {kitchens.length}{" "}
          {kitchens.length === 1 ? "kitchen" : "kitchens"}
        </p>
      </section>

      {/* Kitchen Navigation Pills */}
      {kitchens.length > 1 && (
        <nav className="sticky top-0 z-10 -mx-4 mb-6 overflow-x-auto bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex gap-2">
            {kitchens.map((kitchen) => (
              <Badge
                key={kitchen.id}
                variant="secondary"
                className="shrink-0 cursor-pointer px-3 py-1.5 text-sm hover:bg-primary hover:text-primary-foreground"
                asChild
              >
                <a href={`#kitchen-${slugify(kitchen.slug || kitchen.name)}`}>
                  {kitchen.name}
                </a>
              </Badge>
            ))}
          </div>
        </nav>
      )}

      {/* Menu */}
      <BranchMenuExplorer
        branchMenu={branchMenu}
        locale={runtime.market.locale}
      />
    </div>
  );
}
