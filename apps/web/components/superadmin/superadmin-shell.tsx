"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";

import type { AdminAuthState } from "@/lib/admin-auth";
import { signOut } from "@/lib/sign-out";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type SuperadminShellProps = {
  authState: AdminAuthState;
  children: ReactNode;
};

type NavItem = {
  label: string;
  href: string;
  enabled: boolean;
};

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { label: "Overview", href: "/superadmin", enabled: true },
  {
    label: "Outlet Management",
    href: "/superadmin/outlets",
    enabled: true,
  },
  { label: "Pricing Rules", href: "/superadmin/pricing", enabled: true },
  { label: "Admin Users", href: "/superadmin/admin-users", enabled: true },
  {
    label: "Platform Analytics",
    href: "/superadmin/analytics",
    enabled: true,
  },
  {
    label: "Store-wise Analysis",
    href: "/superadmin/stores",
    enabled: true,
  },
  {
    label: "Gift Cards & Promos",
    href: "/superadmin/promotions",
    enabled: true,
  },
  {
    label: "Daddy's Club",
    href: "/superadmin/club",
    enabled: true,
  },
  {
    label: "Sales Report",
    href: "/superadmin/reports",
    enabled: true,
  },
  {
    label: "Global Settings",
    href: "/superadmin/settings",
    enabled: true,
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/superadmin": "Owner Dashboard — All Outlets",
  "/superadmin/outlets": "Outlet Management",
  "/superadmin/pricing": "Pricing Rules",
  "/superadmin/admin-users": "Admin User Management",
  "/superadmin/analytics": "Platform Analytics",
  "/superadmin/stores": "Store-wise Analysis",
  "/superadmin/promotions": "Gift Cards & Promos",
  "/superadmin/club": "Daddy's Club",
  "/superadmin/reports": "Sales Report",
  "/superadmin/settings": "Global Settings",
  "/superadmin/audit-log": "Audit Log",
};

export function SuperadminShell({ authState, children }: SuperadminShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isBusy, setIsBusy] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  async function handleLogout() {
    setIsBusy(true);
    setIsMobileNavOpen(false);
    await signOut();
    startTransition(() => {
      router.refresh();
    });
    setIsBusy(false);
  }

  const initial = authState.user.name?.trim().charAt(0).toUpperCase() ?? "U";
  const displayName = authState.user.name?.split(" ")[0] ?? "Owner";
  const title = PAGE_TITLES[pathname] ?? "Owner Dashboard";

  return (
    <div className="min-h-screen md:grid md:h-screen md:grid-cols-[260px_1fr] md:overflow-hidden">
      {/* SIDEBAR */}
      <aside className="hidden flex-col bg-sidebar text-sidebar-foreground md:flex md:h-screen md:overflow-hidden">
        <div className="bg-primary px-5 py-3">
          <p className="text-base font-bold text-white leading-tight">
            Daddy&apos;s Kitchen
          </p>
          <p className="text-[0.6875rem] font-bold text-white/70 mt-0.5">
            Super Admin
          </p>
          <p className="text-[0.6875rem] text-white/70">Owner Dashboard</p>
        </div>

        <nav className="flex-1 overflow-y-auto pt-4">
          {NAV_ITEMS.map((item) => {
            return (
              <SidebarNavItem
                key={item.label}
                item={item}
                isActive={pathname === item.href}
              />
            );
          })}
        </nav>

        <div className="pb-6">
          <p className="px-6 py-2 text-[0.5625rem] font-medium uppercase tracking-widest text-[#555]">
            System
          </p>
          <button
            type="button"
            disabled
            className="block w-full px-6 py-2 text-left text-[0.8125rem] text-sidebar-foreground disabled:cursor-not-allowed"
          >
            Settings
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleLogout}
            className="block w-full px-6 py-2 text-left text-[0.8125rem] text-destructive hover:bg-sidebar-accent disabled:opacity-50"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* RIGHT COLUMN */}
      <div className="flex flex-col md:h-screen md:min-h-0 md:overflow-hidden">
        <header className="border-b border-border bg-card px-4 py-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] md:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" className="shrink-0">
                    <Menu className="size-4" />
                    <span className="sr-only">Open navigation</span>
                  </Button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  showCloseButton={false}
                  className="theme-superadmin w-[88vw] max-w-sm gap-0 border-sidebar-border/30 bg-sidebar p-0 text-sidebar-foreground"
                >
                  <SheetHeader className="border-b border-sidebar-border/20 bg-primary px-5 py-5 text-left">
                    <SheetTitle className="text-base font-bold text-white">
                      Daddy&apos;s Kitchen
                    </SheetTitle>
                    <SheetDescription className="text-xs text-white/75">
                      Super Admin navigation
                    </SheetDescription>
                  </SheetHeader>
                  <div className="flex flex-1 flex-col">
                    <nav className="flex-1 px-3 py-4">
                      {NAV_ITEMS.map((item) => (
                        <SidebarNavItem
                          key={item.label}
                          item={item}
                          isActive={pathname === item.href}
                          onSelect={() => setIsMobileNavOpen(false)}
                        />
                      ))}
                    </nav>
                    <div className="border-t border-sidebar-border/20 px-3 py-4">
                      <p className="px-3 py-2 text-[0.5625rem] font-medium uppercase tracking-widest text-sidebar-foreground/55">
                        System
                      </p>
                      <button
                        type="button"
                        disabled
                        className="block w-full rounded-xl px-3 py-2 text-left text-[0.8125rem] text-sidebar-foreground disabled:cursor-not-allowed"
                      >
                        Settings
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleLogout}
                        className="block w-full rounded-xl px-3 py-2 text-left text-[0.8125rem] text-destructive disabled:opacity-50"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
              <div className="space-y-1">
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
                  Owner Dashboard
                </p>
                <h1 className="text-lg font-bold text-foreground">{title}</h1>
              </div>
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
              {initial}
            </span>
          </div>
        </header>

        <main className="flex-1 space-y-6 bg-background px-5 py-6 sm:px-8 lg:px-10 lg:py-8 md:min-h-0 md:overflow-y-auto">
          {!authState.hasSuperAdminAccess && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
              <p className="text-sm text-destructive font-medium">
                This user is authenticated, but the active market does not
                expose a super_admin membership yet.
              </p>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarNavItem({
  item,
  isActive,
  onSelect,
}: {
  item: NavItem;
  isActive: boolean;
  onSelect?: () => void;
}) {
  if (!item.enabled) {
    return (
      <button
        type="button"
        disabled
        className="block w-full rounded-xl px-6 py-2.5 text-left text-[0.8125rem] text-sidebar-foreground disabled:cursor-not-allowed"
      >
        {item.label}
      </button>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onSelect}
      className={
        isActive
          ? "relative block w-full rounded-r-xl bg-sidebar-primary px-6 py-2.5 text-left text-[0.8125rem] font-semibold text-white before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:bg-white"
          : "block w-full rounded-xl px-6 py-2.5 text-left text-[0.8125rem] text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      }
    >
      {item.label}
    </Link>
  );
}
