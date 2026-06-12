"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, User, MapPin } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface DesktopNavProps {
  /** Render the cart button (passed from parent to avoid circular deps) */
  cartButton?: React.ReactNode;
}

/**
 * DesktopNav - Top navigation bar for tablet and desktop
 * Hidden on mobile, visible from lg breakpoint
 */
export function DesktopNav({ cartButton }: DesktopNavProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 hidden border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:block">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <span className="text-lg font-bold">D</span>
          </div>
          <span className="text-xl font-bold">Daddy&apos;s Kitchen</span>
        </Link>

        {/* Location Selector */}
        <button className="flex items-center gap-2 rounded-full border bg-muted px-4 py-2 text-sm transition-colors hover:bg-muted/80">
          <MapPin className="size-4 text-primary" />
          <span className="max-w-32 truncate">Select location</span>
        </button>

        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search for dishes, kitchens..."
            className="h-10 pl-10 rounded-full bg-muted"
          />
        </div>

        {/* Navigation Links */}
        <nav className="flex items-center gap-1">
          <NavLink href="/" active={pathname === "/"}>
            Home
          </NavLink>
          <NavLink href="/search" active={pathname === "/search"}>
            Browse
          </NavLink>
          <NavLink href="/orders" active={pathname.startsWith("/orders")}>
            Orders
          </NavLink>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {cartButton}
          <Button variant="ghost" size="icon" asChild>
            <Link href="/account" aria-label="Account">
              <User className="size-5" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

interface NavLinkProps {
  href: string;
  active?: boolean;
  children: React.ReactNode;
}

function NavLink({ href, active, children }: NavLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        "px-3 py-2 text-sm font-medium rounded-lg transition-colors",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
