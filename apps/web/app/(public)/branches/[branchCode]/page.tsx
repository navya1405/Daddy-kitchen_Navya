import { notFound } from "next/navigation";

import { fetchBranchMenu, getPublicApiBaseUrl } from "@/lib/public-api";
import { getRequestRuntimeConfig } from "@/lib/runtime";

import { BranchMenuView } from "./branch-menu-view";

type BranchMenuPageProps = {
  params: Promise<{
    branchCode: string;
  }>;
};

export default async function BranchMenuPage({ params }: BranchMenuPageProps) {
  const { branchCode } = await params;
  const runtime = await getRequestRuntimeConfig();
  const branchMenu = await fetchBranchMenu(runtime, branchCode);

  if (!branchMenu) {
    notFound();
  }

  return (
    <BranchMenuView
      apiBaseUrl={getPublicApiBaseUrl(runtime)}
      locale={runtime.market.locale}
      market={runtime.market.market}
      branchMenu={branchMenu}
    />
  );
}
