"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { KDS_DISPLAY } from "@/components/kds/kds-mock-data";
import { KDS_BASE_PATH } from "@/components/kds/kds-routes";

import { KdsLiveClock } from "@/components/kds/kds-live-clock";

import { useKdsWorkspace } from "@/components/kds/kds-workspace-context";

const NAV = [
  { href: `${KDS_BASE_PATH}`, label: "Incoming" },
  { href: `${KDS_BASE_PATH}/queue`, label: "Queue" },
  { href: `${KDS_BASE_PATH}/active`, label: "Active" },
  { href: `${KDS_BASE_PATH}/pre-orders`, label: "Pre-Orders" },
  { href: `${KDS_BASE_PATH}/completed`, label: "Completed" },
] as const;

type KdsMainChromeProps = {
  subtitle?: string;
  compactTabs?: boolean;
  centerLabel?: string;
  children?: React.ReactNode;
};

export function KdsMainChrome({
  subtitle,
  compactTabs,
  centerLabel,
  children,
}: KdsMainChromeProps) {
  const pathname = usePathname();
  const { resetWorkspace } = useKdsWorkspace();

  return (
    <div className="min-h-[100vh] bg-surface-warm text-foreground">
      <header className="border-b border-[#EADCC8] bg-white">
        <div className="flex items-start justify-between gap-4 px-4 py-4 md:px-8">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="mt-1 w-1 shrink-0 self-stretch rounded-full bg-primary md:mt-0 md:w-1.5 md:self-auto md:py-6" />
            <div className="min-w-0">
              <p className="text-base font-bold tracking-tight text-foreground md:text-lg">
                {KDS_DISPLAY.brandLine}
              </p>
              {subtitle ? (
                <p className="text-sm font-semibold text-primary">{subtitle}</p>
              ) : (
                <p className="text-sm font-semibold text-primary">
                  {KDS_DISPLAY.stationName}
                </p>
              )}
            </div>
          </div>

          {centerLabel ? (
            <p className="hidden max-w-md text-center text-xs font-semibold tracking-normal text-muted-foreground md:block md:pt-1">
              {centerLabel}
            </p>
          ) : (
            !compactTabs && (
              <nav className="hidden flex-wrap items-center justify-center gap-4 lg:flex xl:gap-8">
                {NAV.map((entry) => {
                  const active = pathname === entry.href;
                  return (
                    <Link
                      key={entry.href}
                      className={cn(
                        "relative pb-1 text-sm font-semibold transition-colors",
                        active
                          ? "text-primary after:absolute after:right-0 after:bottom-0 after:left-0 after:h-0.5 after:bg-primary"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                      href={entry.href}
                    >
                      {entry.label}
                    </Link>
                  );
                })}
              </nav>
            )
          )}

          <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
            <p className="text-xl font-bold tabular-nums tracking-tight">
              <KdsLiveClock />
            </p>
            <button
              className="text-xs font-medium underline-offset-2 hover:underline"
              type="button"
              onClick={() => {
                resetWorkspace();
              }}
            >
              Reset demo
            </button>
          </div>
        </div>

        {!compactTabs && (
          <>
            <nav className="flex flex-wrap gap-3 border-t border-[#EDE4D8] px-4 py-2 lg:hidden">
              {NAV.map((entry) => {
                const active = pathname === entry.href;
                return (
                  <Link
                    key={entry.href}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-semibold",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "border border-input bg-background",
                    )}
                    href={entry.href}
                  >
                    {entry.label}
                  </Link>
                );
              })}
            </nav>
            <div className="border-t border-[#EDE4D8]" />
          </>
        )}
      </header>

      {children}
    </div>
  );
}

export function KdsBackCompletedLink() {
  return (
    <div className="border-b border-[#EADCC8] bg-white px-4 py-2 md:px-8">
      <Link
        className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
        href={`${KDS_BASE_PATH}/completed`}
      >
        <ArrowLeftIcon className="size-4" />
        Back to Completed Log
      </Link>
    </div>
  );
}
