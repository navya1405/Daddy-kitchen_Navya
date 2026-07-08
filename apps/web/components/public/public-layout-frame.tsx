"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { isPublicAuthEntryPath } from "@/lib/public-nav";
import { cn } from "@/lib/utils";

type PublicLayoutFrameProps = {
  children: React.ReactNode;
};

export function PublicLayoutFrame({ children }: PublicLayoutFrameProps) {
  const pathname = usePathname() ?? "/";
  const isAuthEntry = isPublicAuthEntryPath(pathname);

  useEffect(() => {
    if (!isAuthEntry) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isAuthEntry]);

  return (
    <div
      className={cn(
        "flex flex-col bg-background",
        isAuthEntry
          ? "fixed inset-0 z-0 overflow-hidden overscroll-none"
          : "min-h-screen",
      )}
    >
      {children}
    </div>
  );
}
