"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Search, MapPin } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet";

interface PublicHeaderProps {
  /** Render the cart button (passed from parent to avoid circular deps) */
  cartButton?: React.ReactNode;
}

/**
 * PublicHeader - Mobile-first header with hamburger menu
 * Visible only on mobile (< lg breakpoint)
 */
export function PublicHeader({ cartButton }: PublicHeaderProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        {/* Left: Menu + Logo */}
        <div className="flex items-center gap-3">
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0">
              <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
              <MobileMenu onClose={() => setMenuOpen(false)} />
            </SheetContent>
          </Sheet>

          <Link href="/" className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <span className="text-sm font-bold">D</span>
            </div>
            <span className="text-lg font-bold">Daddy&apos;s</span>
          </Link>
        </div>

        {/* Center: Location */}
        <button className="flex items-center gap-1.5 text-sm">
          <MapPin className="size-4 text-primary" />
          <span className="max-w-24 truncate text-muted-foreground">
            Location
          </span>
        </button>

        {/* Right: Search + Cart */}
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/search" aria-label="Search">
              <Search className="size-5" />
            </Link>
          </Button>
          {cartButton}
        </div>
      </div>
    </header>
  );
}

interface MobileMenuProps {
  onClose: () => void;
}

function MobileMenu({ onClose }: MobileMenuProps) {
  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="border-b p-4">
        <Link href="/" className="flex items-center gap-3" onClick={onClose}>
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <span className="text-xl font-bold">D</span>
          </div>
          <div>
            <p className="text-lg font-bold">Daddy&apos;s Kitchen</p>
            <p className="text-xs text-muted-foreground">
              Home-cooked goodness
            </p>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <div className="space-y-1">
          <MenuLink href="/" onClick={onClose}>
            Home
          </MenuLink>
          <MenuLink href="/search" onClick={onClose}>
            Browse Kitchens
          </MenuLink>
          <MenuLink href="/orders" onClick={onClose}>
            My Orders
          </MenuLink>
          <MenuLink href="/account" onClick={onClose}>
            Account
          </MenuLink>
        </div>
      </nav>

      {/* Footer */}
      <div className="border-t p-4">
        <p className="text-xs text-muted-foreground text-center">
          Need help?{" "}
          <Link href="/help" className="text-primary hover:underline">
            Contact support
          </Link>
        </p>
      </div>
    </div>
  );
}

interface MenuLinkProps {
  href: string;
  onClick?: () => void;
  children: React.ReactNode;
}

function MenuLink({ href, onClick, children }: MenuLinkProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center rounded-lg px-3 py-2.5 text-base font-medium transition-colors hover:bg-muted"
    >
      {children}
    </Link>
  );
}
