"use client";

import {
  BadgePercent,
  ChevronRight,
  Gift,
  LifeBuoy,
  LogOut,
  Mail,
  MapPin,
  Receipt,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useState, type ReactNode } from "react";
import type { ProtectedAccountData } from "@repo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { signOut } from "@/lib/sign-out";
import { cn } from "@/lib/utils";
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from "@/lib/support-contact";

type AccountDashboardProps = {
  market: string;
  accountData: ProtectedAccountData;
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

type MembershipRole = ProtectedAccountData["memberships"][number]["role"];

const ROLE_PRIORITY: MembershipRole[] = [
  "super_admin",
  "owner",
  "outlet_admin",
  "kitchen_staff",
  "counter_staff",
  "delivery_staff",
  "reports_viewer",
];

const ROLE_LABELS: Record<MembershipRole, string> = {
  super_admin: "Super admin",
  owner: "Owner",
  outlet_admin: "Outlet admin",
  kitchen_staff: "Kitchen staff",
  counter_staff: "Counter staff",
  delivery_staff: "Delivery staff",
  reports_viewer: "Reports viewer",
};

function getPrimaryRoleLabel(
  memberships: ProtectedAccountData["memberships"],
): string {
  for (const role of ROLE_PRIORITY) {
    if (memberships.some((m) => m.role === role)) {
      return ROLE_LABELS[role];
    }
  }
  return "Customer";
}

type ActionTileProps = {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
  tone: "primary" | "accent" | "warm" | "info";
  external?: boolean;
};

const toneStyles: Record<ActionTileProps["tone"], string> = {
  primary: "bg-primary-50 text-primary-700 group-hover:bg-primary-100",
  accent:
    "bg-[color:var(--surface-cool)] text-accent group-hover:bg-[color-mix(in_srgb,var(--accent)_15%,white)]",
  warm: "bg-[color:var(--surface-warm)] text-primary-700 group-hover:bg-primary-100",
  info: "bg-primary-100 text-primary-800 group-hover:bg-primary-200",
};

function ActionTile({
  href,
  icon,
  title,
  description,
  tone,
  external,
}: ActionTileProps) {
  const className = cn(
    "group relative flex items-center gap-4 rounded-xl border border-border bg-card p-5 shadow-sm transition-all",
    "hover:-translate-y-0.5 hover:shadow-md hover:border-primary-200",
  );

  const inner = (
    <>
      <div
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors",
          toneStyles[tone],
        )}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
    </>
  );

  if (external) {
    return (
      <a href={href} className={className}>
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

export function AccountDashboard({ accountData }: AccountDashboardProps) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const roleLabel = getPrimaryRoleLabel(accountData.memberships);

  async function handleSignOut() {
    setIsSigningOut(true);
    const { error } = await signOut();
    if (error) {
      setIsSigningOut(false);
      return;
    }
    startTransition(() => {
      router.refresh();
    });
    setIsSigningOut(false);
  }

  const initials = getInitials(accountData.user.name);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      {/* Hero / profile card */}
      <section className="relative overflow-hidden rounded-2xl border border-primary-100 bg-gradient-to-br from-primary-50 via-card to-[color:var(--surface-cool)] shadow-sm">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary-200/40 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-accent/10 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-primary text-primary-foreground">
              <Sparkles className="size-3" />
              {roleLabel}
            </Badge>
          </div>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <div className="absolute inset-0 rounded-full bg-primary/20 blur-md" />
                <div className="relative flex size-16 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground ring-4 ring-card shadow-md">
                  {initials}
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-primary-700">
                  Welcome back
                </p>
                <h1 className="truncate text-2xl font-bold tracking-tight text-foreground md:text-[1.75rem]">
                  {accountData.user.name}
                </h1>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                  <Mail className="size-3.5 shrink-0" />
                  <span className="truncate">{accountData.user.email}</span>
                </p>
              </div>
            </div>
            <Button
              disabled={isSigningOut}
              onClick={handleSignOut}
              variant="outline"
              className="w-full shrink-0 border-destructive/40 bg-destructive/5 font-semibold text-destructive shadow-sm transition-colors hover:border-destructive hover:bg-destructive hover:text-white sm:w-auto"
            >
              <LogOut className="size-4" />
              {isSigningOut ? "Signing out" : "Sign out"}
            </Button>
          </div>
        </div>
      </section>

      {/* Daddy's Plus highlight */}
      <Link
        href="/club"
        className="group block overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-r from-primary-100 via-primary-50 to-primary-100 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md lg:p-5"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-400 to-primary-600 text-white shadow-md">
            <Gift className="size-5" strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-stone-900">
                Daddy&apos;s Plus
              </p>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-primary-500/20 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-primary-800">
                <BadgePercent className="size-3" strokeWidth={2.5} />
                Extra off
              </span>
            </div>
            <p className="mt-1 text-xs font-medium leading-relaxed text-stone-700">
              Rewards, perks and member-only deals.
            </p>
          </div>
          <ChevronRight className="mt-1 size-4 shrink-0 text-stone-500 transition-transform group-hover:translate-x-0.5 group-hover:text-stone-700" />
        </div>
      </Link>

      {/* Quick actions */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Quick actions
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <ActionTile
            href="/account/addresses"
            icon={<MapPin className="size-5" />}
            title="Delivery addresses"
            description="Save addresses for faster checkout"
            tone="primary"
          />
          <ActionTile
            href="/orders"
            icon={<Receipt className="size-5" />}
            title="Your orders"
            description="Track and review your orders"
            tone="warm"
          />
          <ActionTile
            href="/account/gift-cards"
            icon={<Gift className="size-5" />}
            title="Gift cards"
            description="Buy a gift card or send one to a friend"
            tone="accent"
          />
          <ActionTile
            href="/account/refunds"
            icon={<RefreshCcw className="size-5" />}
            title="Refunds"
            description="Track refunds from cancelled orders"
            tone="info"
          />
          <ActionTile
            href={SUPPORT_MAILTO}
            external
            icon={<LifeBuoy className="size-5" />}
            title="Help & support"
            description={SUPPORT_EMAIL}
            tone="info"
          />
        </div>
      </section>

      {/* Profile details */}
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Profile details
        </h2>
        <Card className="overflow-hidden border-border shadow-sm">
          <CardContent className="grid gap-px bg-border p-0 sm:grid-cols-2">
            <div className="flex items-start gap-3 bg-card p-5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-700">
                <User className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Name
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {accountData.user.name}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-card p-5">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--surface-cool)] text-accent">
                <Mail className="size-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Email
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {accountData.user.email}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Memberships */}
      {accountData.memberships.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Business memberships
          </h2>
          <Card className="border-border shadow-sm">
            <CardContent className="grid gap-3 p-5 sm:grid-cols-2">
              {accountData.memberships.map((membership) => (
                <div
                  key={membership.id}
                  className="flex items-start gap-3 rounded-xl border border-primary-100 bg-primary-50/50 p-4"
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                    <ShieldCheck className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold capitalize text-foreground">
                      {membership.role.replace(/_/g, " ")}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {membership.outletName ?? "Global scope"}
                      {membership.outletCode
                        ? ` • ${membership.outletCode}`
                        : ""}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      )}
    </main>
  );
}
