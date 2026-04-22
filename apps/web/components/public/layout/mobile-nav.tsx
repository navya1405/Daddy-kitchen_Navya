"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, ClipboardList, User, ShoppingBag } from "lucide-react";

import { cn } from "@/lib/utils";

interface MobileNavProps {
  /** Cart item count for badge display */
  cartCount?: number;
  /** Callback when cart button is clicked */
  onCartClick?: () => void;
}

/**
 * MobileNav - Bottom navigation bar for mobile devices
 * Fixed to bottom, visible only on mobile (< lg breakpoint)
 */
export function MobileNav({ cartCount = 0, onCartClick }: MobileNavProps) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-outline-ghost bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:hidden">
      <div className="mx-auto flex h-16 max-w-lg items-center justify-around px-2">
        <NavItem
          href="/"
          icon={Home}
          label="Home"
          active={pathname === "/"}
        />
        <NavItem
          href="/search"
          icon={Search}
          label="Search"
          active={pathname === "/search"}
        />
        <button
          onClick={onCartClick}
          className="relative flex flex-col items-center justify-center gap-1 px-4 py-2 text-muted-foreground transition-colors hover:text-primary"
        >
          <div className="relative">
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium">Cart</span>
        </button>
        <NavItem
          href="/orders"
          icon={ClipboardList}
          label="Orders"
          active={pathname.startsWith("/orders")}
        />
        <NavItem
          href="/account"
          icon={User}
          label="Account"
          active={pathname === "/account"}
        />
      </div>
      {/* Safe area padding for iOS */}
      <div className="h-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}

interface NavItemProps {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
}

function NavItem({ href, icon: Icon, label, active }: NavItemProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center justify-center gap-1 px-4 py-2 transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-primary"
      )}
    >
      <Icon className="size-5" />
      <span className="text-[10px] font-medium">{label}</span>
    </Link>
  );
}
