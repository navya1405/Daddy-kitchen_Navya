"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Fragment } from "react";
import type { PublicOutletMetadataDto } from "@repo/shared";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { isPublicAuthEntryPath } from "@/lib/public-nav";
import { buildPublicModeQueryFromCartMode } from "@/lib/public-menu-links";
import { cn } from "@/lib/utils";
import { useCartMode, useCartOutletCode } from "@/stores/cart";

const MODE_QUERY_KEYS = [
  "mode",
  "quick",
  "orderTiming",
  "fulfillmentType",
  "date",
  "slot",
  "preOrderMode",
] as const;

function humanizeSegment(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export type RouteSegment =
  | { key: string; kind: "link"; label: string; href: string }
  | {
      key: string;
      kind: "outlet";
      code: string;
      href: string;
      isCurrent: boolean;
    }
  | { key: string; kind: "current"; label: string };

export function segmentsForPath(
  pathname: string,
  modeQuery = "",
): RouteSegment[] | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0) return null;

  const out: RouteSegment[] = [];

  const head = parts[0];

  if (head === "search") {
    if (parts[1] === "explore") {
      out.push({
        key: "browse",
        kind: "link",
        label: "Browse",
        href: "/search",
      });
      out.push({ key: "explore", kind: "current", label: "Explore" });
    } else {
      out.push({ key: "browse", kind: "current", label: "Browse" });
    }
    return out;
  }

  if (head === "orders") {
    if (parts[1]) {
      out.push({
        key: "orders-list",
        kind: "link",
        label: "Orders",
        href: "/orders",
      });
      out.push({
        key: `order-${parts[1]}`,
        kind: "current",
        label: `Order ${parts[1]}`,
      });
    } else {
      out.push({ key: "orders", kind: "current", label: "Orders" });
    }
    return out;
  }

  if (head === "account") {
    if (parts[1] === "addresses") {
      out.push({
        key: "account-root",
        kind: "link",
        label: "Account",
        href: "/account",
      });
      out.push({ key: "addresses", kind: "current", label: "Addresses" });
    } else {
      out.push({ key: "account", kind: "current", label: "Account" });
    }
    return out;
  }

  if (head === "club") {
    out.push({ key: "club", kind: "current", label: "Daddy club" });
    return out;
  }

  if (head === "pay") {
    out.push({ key: "pay", kind: "current", label: "Payment" });
    return out;
  }

  if (head === "outlets" && parts[1]) {
    const code = parts[1];
    const base = `/outlets/${code}`;
    const outletHref = modeQuery ? `${base}?${modeQuery}` : base;
    const third = parts[2];

    if (!third) {
      out.push({
        key: `out-${code}`,
        kind: "outlet",
        code,
        href: outletHref,
        isCurrent: true,
      });
      return out;
    }

    out.push({
      key: `out-${code}`,
      kind: "outlet",
      code,
      href: outletHref,
      isCurrent: false,
    });

    if (third === "checkout") {
      out.push({ key: "checkout", kind: "current", label: "Checkout" });
    } else if (third === "kitchens" && parts[3]) {
      out.push({
        key: `kitchen-${parts[3]}`,
        kind: "current",
        label: humanizeSegment(parts[3]),
      });
    } else {
      out.push({
        key: `kitchen-${third}`,
        kind: "current",
        label: humanizeSegment(third),
      });
    }
    return out;
  }

  if (head === "login") {
    out.push({ key: "login", kind: "current", label: "Login" });
    return out;
  }

  if (head === "signup") {
    out.push({ key: "signup", kind: "current", label: "Sign up" });
    return out;
  }

  return null;
}

function publicModeQueryFromSearch(searchParams: URLSearchParams): string {
  const query = new URLSearchParams();
  for (const key of MODE_QUERY_KEYS) {
    const value = searchParams.get(key);
    if (value) query.set(key, value);
  }
  return query.toString();
}

function OutletCrumb({
  code,
  href,
  isCurrent,
  outlets,
}: {
  code: string;
  href: string;
  isCurrent: boolean;
  outlets: PublicOutletMetadataDto[];
}) {
  const label =
    outlets.find((outlet) => outlet.code === code)?.name?.trim() || code;

  return (
    <BreadcrumbItem>
      {isCurrent ? (
        <BreadcrumbPage className="max-w-[45vw] truncate sm:max-w-xs">
          {label}
        </BreadcrumbPage>
      ) : (
        <BreadcrumbLink asChild className="max-w-[40vw] truncate sm:max-w-xs">
          <Link href={href}>{label}</Link>
        </BreadcrumbLink>
      )}
    </BreadcrumbItem>
  );
}

type PublicBreadcrumbsBarProps = {
  initialOutlets: PublicOutletMetadataDto[];
};

export function PublicBreadcrumbsBar({
  initialOutlets,
}: PublicBreadcrumbsBarProps) {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const cartMode = useCartMode();
  const cartOutletCode = useCartOutletCode();
  if (pathname === "/" || pathname === "") return null;
  if (isPublicAuthEntryPath(pathname)) {
    return null;
  }

  const outletCode = pathname.split("/").filter(Boolean)[1];
  const modeQuery =
    publicModeQueryFromSearch(searchParams) ||
    (outletCode && outletCode === cartOutletCode
      ? buildPublicModeQueryFromCartMode(cartMode)
      : "");
  const segments = segmentsForPath(pathname, modeQuery);
  if (!segments || segments.length === 0) return null;

  return (
    <div
      className={cn(
        "border-b border-border/70 bg-muted/25",
        "supports-[backdrop-filter]:backdrop-blur-sm",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 py-2 sm:px-6">
        <Breadcrumb>
          <BreadcrumbList className="text-xs sm:text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/">Home</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {segments.map((seg) => (
              <Fragment key={seg.key}>
                <BreadcrumbSeparator />
                {seg.kind === "link" ? (
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link href={seg.href}>{seg.label}</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                ) : null}
                {seg.kind === "outlet" ? (
                  <OutletCrumb
                    code={seg.code}
                    href={seg.href}
                    isCurrent={seg.isCurrent}
                    outlets={initialOutlets}
                  />
                ) : null}
                {seg.kind === "current" ? (
                  <BreadcrumbItem>
                    <BreadcrumbPage className="max-w-[48vw] truncate sm:max-w-md">
                      {seg.label}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                ) : null}
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
    </div>
  );
}
