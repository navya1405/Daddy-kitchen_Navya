"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";

import type { Market, SuperAdminAuditLogQuery } from "@repo/shared";
import { marketDefaults } from "@repo/shared";

import {
  formatActor,
  formatTimestamp,
  humanizeAction,
  humanizeModule,
} from "@/components/superadmin/audit-log/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuditLog } from "@/hooks/superadmin/audit-log/use-audit-log";
import { exportAuditLog } from "@/services/superadmin/audit-log.service";

type Props = { market: Market };

const PAGE_SIZE = 25;
const ALL = "__all__";

type FilterState = {
  module: string;
  action: string;
  from: string;
  to: string;
};

const EMPTY_FILTERS: FilterState = { module: "", action: "", from: "", to: "" };

export function AuditLogManager({ market }: Props) {
  const { locale } = marketDefaults[market];
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const query: SuperAdminAuditLogQuery = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      ...(filters.module ? { module: filters.module } : {}),
      ...(filters.action ? { action: filters.action } : {}),
      ...(filters.from ? { from: filters.from } : {}),
      ...(filters.to ? { to: filters.to } : {}),
    }),
    [page, filters],
  );

  const { data, isLoading, isError, isFetching } = useAuditLog(market, query);

  function patchFilter(patch: Partial<FilterState>) {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  }

  async function handleExport() {
    setIsExporting(true);
    setExportError(null);
    try {
      const blob = await exportAuditLog({
        module: filters.module || undefined,
        action: filters.action || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "superadmin-audit-log.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (caught) {
      setExportError(caught instanceof Error ? caught.message : "Export failed.");
    } finally {
      setIsExporting(false);
    }
  }

  const facets = data?.facets ?? { modules: [], actions: [] };
  const totalPages = data?.totalPages ?? 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1 gap-1">
            <Link href="/superadmin/settings">
              <ArrowLeft className="size-3.5" />
              Back to Settings
            </Link>
          </Button>
          <h2 className="text-xl font-bold text-foreground sm:text-2xl">
            Audit Log
          </h2>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            Read-only · {data ? `${data.total} entries` : "Loading…"}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={handleExport}
          disabled={isExporting}
        >
          <Download className="size-3.5" />
          {isExporting ? "Exporting…" : "Export CSV"}
        </Button>
      </section>

      {exportError ? (
        <p className="text-[0.75rem] text-destructive">{exportError}</p>
      ) : null}

      <Card>
        <CardContent className="flex flex-wrap items-end gap-4 py-4">
          <FilterSelect
            label="Module"
            value={filters.module}
            options={facets.modules}
            humanize={humanizeModule}
            onChange={(module) => patchFilter({ module })}
          />
          <FilterSelect
            label="Action"
            value={filters.action}
            options={facets.actions}
            humanize={humanizeAction}
            onChange={(action) => patchFilter({ action })}
          />
          <div className="space-y-1">
            <Label className="text-[0.6875rem] text-muted-foreground">From</Label>
            <Input
              type="date"
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => patchFilter({ from: event.target.value })}
              className="h-9 w-40"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[0.6875rem] text-muted-foreground">To</Label>
            <Input
              type="date"
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => patchFilter({ to: event.target.value })}
              className="h-9 w-40"
            />
          </div>
          {filters.module || filters.action || filters.from || filters.to ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setPage(1);
              }}
            >
              Clear
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Module</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead className="text-right">Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, index) => (
                  <TableRow key={index}>
                    <TableCell colSpan={5}>
                      <Skeleton className="h-6 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-destructive">
                    Could not load the audit log.
                  </TableCell>
                </TableRow>
              ) : !data || data.entries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No entries match these filters.
                  </TableCell>
                </TableRow>
              ) : (
                data.entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>
                      <p className="font-medium text-foreground">
                        {formatActor(entry)}
                      </p>
                      {entry.actorRole ? (
                        <p className="text-[0.6875rem] text-muted-foreground">
                          {entry.actorRole}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-foreground">
                      {humanizeAction(entry.action)}
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[0.625rem]">
                        {humanizeModule(entry.module)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[0.75rem] text-muted-foreground">
                      {entry.entityType ?? "—"}
                      {entry.outletName ? (
                        <span className="block">{entry.outletName}</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right text-[0.75rem] text-muted-foreground">
                      {formatTimestamp(entry.createdAt, locale)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-[0.75rem] text-muted-foreground">
            Page {data?.page ?? page} of {totalPages}
            {isFetching ? " · updating…" : ""}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FilterSelect({
  label,
  value,
  options,
  humanize,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  humanize: (raw: string) => string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[0.6875rem] text-muted-foreground">{label}</Label>
      <Select
        value={value || ALL}
        onValueChange={(next) => onChange(next === ALL ? "" : next)}
      >
        <SelectTrigger className="h-9 w-48">
          <SelectValue placeholder={`All ${label.toLowerCase()}s`} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All {label.toLowerCase()}s</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {humanize(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
