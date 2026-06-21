"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect, useState, type ReactNode } from "react";
import { Menu } from "lucide-react";

import type { AdminAuthState } from "@/lib/admin-auth";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

type AdminShellProps = {
  authState: AdminAuthState;
  children: ReactNode;
};

type NavItem = {
  label: string;
  href: string;
  enabled: boolean;
};

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { label: "Overview", href: "/admin", enabled: true },
  { label: "Kitchen Management", href: "/admin/kitchens", enabled: true },
  { label: "Brand Management", href: "/admin/brands", enabled: true },
  { label: "Menu Management", href: "/admin/menu", enabled: true },
  { label: "Banner Management", href: "/admin/banners", enabled: true },
  { label: "Media Sample", href: "/admin/media-sample", enabled: true },
  { label: "Orders", href: "/admin/orders", enabled: true },
  { label: "Pre-Order Config", href: "/admin/pre-order", enabled: true },
  { label: "Promotions", href: "/admin/promotions", enabled: true },
  { label: "Gift Cards", href: "/admin/gift-cards", enabled: true },
  { label: "Feedback", href: "/admin/feedback", enabled: true },
  { label: "Staff & Roles", href: "/admin/staff", enabled: true },
  { label: "Reports", href: "/admin/reports", enabled: true },
  { label: "Settings", href: "/admin/settings", enabled: false },
];

const PAGE_TITLES: Record<string, string> = {
  "/admin": "Admin Dashboard",
  "/admin/kitchens": "Kitchen Management",
  "/admin/brands": "Brand Management",
  "/admin/menu": "Menu Management",
  "/admin/banners": "Banner Management",
  "/admin/media-sample": "Private Media Sample",
  "/admin/orders": "Orders",
  "/admin/feedback": "Customer Feedback",
  "/admin/pre-order": "Pre-Order Configuration",
  "/admin/staff": "Staff & Roles",
  "/admin/promotions": "Promotions",
  "/admin/gift-cards": "Gift Cards",
  "/admin/reports": "Sales Report",
};

export function AdminShell({ authState, children }: AdminShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [isBusy, setIsBusy] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  async function handleLogout() {
    setIsBusy(true);
    setIsMobileNavOpen(false);
    await authClient.signOut();
    startTransition(() => {
      router.refresh();
    });
    setIsBusy(false);
  }

  const initial = authState.user.name?.trim().charAt(0).toUpperCase() ?? "U";
  const title = PAGE_TITLES[pathname] ?? "Admin Dashboard";
  const assignedOutlets = authState.accessibleOutlets;
  const primaryOutlet = assignedOutlets[0] ?? null;
  const hasManyOutlets = assignedOutlets.length > 1;

  return (
    <div className="min-h-screen md:grid md:h-screen md:grid-cols-[260px_1fr] md:overflow-hidden">
      {/* SIDEBAR */}
      <aside className="hidden flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="border-b border-sidebar-border px-5 py-4">
          <p className="text-base font-bold text-sidebar-primary leading-tight">
            Daddy&apos;s Kitchen
          </p>
          <p className="text-[11px] font-semibold text-sidebar-foreground mt-0.5">
            Admin Console
          </p>
          <p className="text-[11px] text-sidebar-foreground/70">
            Outlet Operations
          </p>
          {isHydrated ? (
            <div className="mt-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-2.5 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-sidebar-foreground/70">
                Assigned outlet
              </p>
              {primaryOutlet ? (
                <p className="mt-1 text-xs font-semibold text-sidebar-primary">
                  {primaryOutlet.name} ({primaryOutlet.code})
                  {hasManyOutlets ? ` +${assignedOutlets.length - 1} more` : ""}
                </p>
              ) : (
                <p className="mt-1 text-xs text-sidebar-foreground">
                  No outlet assignment
                </p>
              )}
            </div>
          ) : null}
        </div>

        <nav className="flex-1 pt-4">
          {NAV_ITEMS.map((item) => (
            <SidebarNavItem
              key={item.label}
              item={item}
              isActive={pathname === item.href}
            />
          ))}
        </nav>

        <div className="pb-6">
          <p className="px-6 py-2 text-[9px] font-medium uppercase tracking-widest text-[#555]">
            System
          </p>
          <button
            type="button"
            disabled
            className="block w-full px-6 py-2 text-left text-[13px] text-sidebar-foreground disabled:cursor-not-allowed"
          >
            Settings
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={handleLogout}
            className="block w-full px-6 py-2 text-left text-[13px] text-destructive hover:bg-sidebar-accent disabled:opacity-50"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* RIGHT COLUMN */}
      <div className="flex flex-col md:h-screen md:overflow-y-auto">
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
                  className="theme-admin w-[88vw] max-w-sm gap-0 border-sidebar-border/30 bg-sidebar p-0 text-sidebar-foreground"
                >
                  <SheetHeader className="border-b border-sidebar-border px-5 py-5 text-left">
                    <SheetTitle className="text-base font-bold text-sidebar-primary">
                      Daddy&apos;s Kitchen
                    </SheetTitle>
                    <SheetDescription className="text-xs text-sidebar-foreground">
                      Admin Console navigation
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
                      <p className="px-3 py-2 text-[9px] font-medium uppercase tracking-widest text-sidebar-foreground/55">
                        System
                      </p>
                      <button
                        type="button"
                        disabled
                        className="block w-full rounded-xl px-3 py-2 text-left text-[13px] text-sidebar-foreground disabled:cursor-not-allowed"
                      >
                        Settings
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleLogout}
                        className="block w-full rounded-xl px-3 py-2 text-left text-[13px] text-destructive disabled:opacity-50"
                      >
                        Logout
                      </button>
                    </div>
                  </div>
                </SheetContent>
              </Sheet>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                  Admin Console
                </p>
                <h1 className="text-lg font-bold text-foreground">{title}</h1>
                {isHydrated && primaryOutlet ? (
                  <p className="text-xs text-muted-foreground">
                    Outlet: {primaryOutlet.name} ({primaryOutlet.code})
                    {hasManyOutlets
                      ? ` +${assignedOutlets.length - 1} more`
                      : ""}
                  </p>
                ) : null}
              </div>
            </div>
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
              {initial}
            </span>
          </div>
        </header>

        <main className="flex-1 space-y-6 bg-background px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {!authState.hasAdminAccess && (
            <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3">
              <p className="text-sm text-destructive font-medium">
                This user is authenticated, but lacks an active admin membership
                for the current market.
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
        className="block w-full rounded-xl px-6 py-2.5 text-left text-[13px] text-sidebar-foreground/40 disabled:cursor-not-allowed"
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
          ? "relative block w-full rounded-r-xl bg-white px-6 py-2.5 text-left text-[13px] font-bold text-slate-950 shadow-sm before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:bg-slate-950"
          : "block w-full rounded-xl px-6 py-2.5 text-left text-[13px] text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      }
    >
      {item.label}
    </Link>
  );
}
