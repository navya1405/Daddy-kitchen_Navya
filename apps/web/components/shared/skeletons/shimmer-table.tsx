import { Fragment, type ReactNode } from "react";

import {
  Table,
  TableBody,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type ShimmerTableProps = {
  /** Same wrapper classes as the loaded table container. */
  className?: string;
  /** Real table header markup from the page (TableHeader + TableRow + TableHead labels). */
  header: ReactNode;
  /** Skeleton row cells — one row's worth of TableCell content. */
  renderCells: () => ReactNode;
  rows?: number;
  /** Optional mobile markup mirroring the page's small-screen layout. */
  mobile?: ReactNode;
  tableClassName?: string;
};

/**
 * Renders the page's own table shell with shimmer cells inside.
 * Not a fixed layout — callers pass their real headers and cell skeletons.
 */
export function ShimmerTable({
  className,
  header,
  renderCells,
  rows = 5,
  mobile,
  tableClassName,
}: ShimmerTableProps) {
  return (
    <div className={className} aria-hidden>
      <div className="hidden overflow-x-auto md:block">
        <Table className={tableClassName}>
          {header}
          <TableBody>
            {Array.from({ length: rows }, (_, index) => (
              <TableRow key={index}>{renderCells()}</TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {mobile}
    </div>
  );
}

type ShimmerStackProps = {
  className?: string;
  rows?: number;
  renderRow: (index: number) => ReactNode;
};

/** Vertical stack mirroring list/card stacks on the page. */
export function ShimmerStack({ className, rows = 4, renderRow }: ShimmerStackProps) {
  return (
    <div className={cn(className)} aria-hidden>
      {Array.from({ length: rows }, (_, index) => (
        <Fragment key={index}>{renderRow(index)}</Fragment>
      ))}
    </div>
  );
}
