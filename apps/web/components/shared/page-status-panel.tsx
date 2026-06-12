import type { ReactNode } from "react";

import { AlertTriangle } from "lucide-react";

import { cn } from "@/lib/utils";

type PageStatusPanelProps = {
  title: string;
  description: string;
  className?: string;
  actions?: ReactNode;
};

export function PageStatusPanel({
  title,
  description,
  className,
  actions,
}: PageStatusPanelProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card px-6 py-8 shadow-sm",
        className,
      )}
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-warning/10 text-warning">
          <AlertTriangle className="size-5" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-foreground">{title}</h2>
          <p className="text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {actions}
          </div>
        ) : null}
      </div>
    </div>
  );
}
