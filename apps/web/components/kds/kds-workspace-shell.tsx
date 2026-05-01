"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { KDS_BASE_PATH } from "@/components/kds/kds-routes";
import { KdsMainChrome } from "@/components/kds/kds-main-chrome";

export function KdsWorkspaceShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  const isOrderDetail = pathname.startsWith(`${KDS_BASE_PATH}/order/`);
  const completedBase = `${KDS_BASE_PATH}/completed`;
  const completedDetailPrefix = `${completedBase}/`;
  const isCompletedDetail =
    pathname.startsWith(completedDetailPrefix) &&
    pathname.slice(completedDetailPrefix.length).length > 0;

  return (
    <KdsMainChrome
      compactTabs={isOrderDetail || isCompletedDetail}
      centerLabel={
        isOrderDetail
          ? "Active"
          : isCompletedDetail
            ? "Completed Orders — View Detail"
            : undefined
      }
      subtitle={isCompletedDetail ? "Bites Station" : undefined}
    >
      {children}
    </KdsMainChrome>
  );
}
