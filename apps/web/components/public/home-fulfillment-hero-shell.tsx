"use client";

import type { ReactNode } from "react";

type HomeFulfillmentHeroShellProps = {
  children: ReactNode;
};

/**
 * Persistent blue hero shell for fulfillment tabs. Background stays fixed;
 * only inner content swaps when the active mode changes.
 */
export function HomeFulfillmentHeroShell({
  children,
}: HomeFulfillmentHeroShellProps) {
  return (
    <section className="relative flex w-full flex-col overflow-hidden rounded-b-2xl bg-primary md:rounded-b-[1.25rem]">
      <div className="flex w-full flex-col px-3 py-7 sm:px-4 sm:py-9 md:py-10">
        {children}
      </div>
    </section>
  );
}
