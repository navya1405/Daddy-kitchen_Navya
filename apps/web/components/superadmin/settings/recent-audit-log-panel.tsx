"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import type { Market } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  formatActor,
  formatTimestamp,
  humanizeAction,
  humanizeModule,
} from "@/components/superadmin/audit-log/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRecentAuditLog } from "@/hooks/superadmin/audit-log/use-audit-log";

type Props = { market: Market };

export function RecentAuditLogPanel({ market }: Props) {
  const { locale } = marketDefaults[market];
  const { data, isLoading, isError } = useRecentAuditLog(market);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">Recent Activity</CardTitle>
        <Button asChild variant="ghost" size="sm" className="gap-1">
          <Link href="/superadmin/audit-log">
            View full log
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-10 w-full" />
            ))}
          </div>
        ) : isError ? (
          <p className="py-6 text-center text-sm text-destructive">
            Could not load recent activity.
          </p>
        ) : !data || data.entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No activity recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {data.entries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm text-foreground">
                    <span className="font-medium">{formatActor(entry)}</span>{" "}
                    <span className="text-muted-foreground">
                      {humanizeAction(entry.action)}
                    </span>
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <Badge variant="secondary" className="text-[0.625rem]">
                      {humanizeModule(entry.module)}
                    </Badge>
                    {entry.actorRole ? (
                      <span className="text-[0.6875rem] text-muted-foreground">
                        {entry.actorRole}
                      </span>
                    ) : null}
                  </div>
                </div>
                <time className="shrink-0 text-[0.6875rem] text-muted-foreground">
                  {formatTimestamp(entry.createdAt, locale)}
                </time>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
