<<<<<<< HEAD
import { CartProvider } from "@/components/public/cart-provider";
import { PublicBottomDock } from "@/components/public/public-bottom-dock";
import { PublicSearchRow } from "@/components/public/public-search-row";
import { PublicTopBar } from "@/components/public/public-top-bar";
=======
import Link from "next/link";

import { MapPin, Search, User } from "lucide-react";

import { CartBottomSheet } from "@/components/public/cart-drawer";
import { HeaderCartButton } from "@/components/public/header-cart-button";
import { Button } from "@/components/ui/button";
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
import { getRequestRuntimeConfig } from "@/lib/runtime";

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const runtime = await getRequestRuntimeConfig();

  return (
<<<<<<< HEAD
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-white">
        <PublicTopBar />
        <PublicSearchRow />
        <main className="flex-1 pb-[calc(5.5rem+5.75rem+1rem+env(safe-area-inset-bottom,0px))]">
          {children}
        </main>
        <PublicBottomDock locale={runtime.market.locale} />
      </div>
    </CartProvider>
=======
    <>
      <div className="flex min-h-screen flex-col">
        {/* ── Header ── */}
        <header className="sticky top-0 z-50 border-b border-border/60 bg-white/95 shadow-[0_2px_12px_rgb(0_0_0_/_0.04)] backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-5 md:px-6 lg:px-8">
            {/* Left — brand */}
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-[#ff6600] sm:text-xl"
            >
              <span className="grid size-9 place-items-center rounded-[0.75rem] bg-[#ff6600] text-sm font-extrabold text-white shadow-[0_6px_16px_rgb(255_102_0_/_0.25)]">
                DK
              </span>
              <span className="hidden sm:inline">
                Daddy&apos;s Cloud Kitchen
              </span>
            </Link>

            {/* Center — location */}
            <div className="hidden items-center gap-2 rounded-[0.75rem] border border-border bg-[#fff6e9] px-3 py-1.5 text-sm md:flex">
              <MapPin className="size-4 text-[#ff6600]" />
              <span className="text-muted-foreground">Deliver to</span>
              <span className="font-semibold text-foreground">{market}</span>
            </div>

            {/* Right — actions */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Search"
                asChild
              >
                <Link href="/search">
                  <Search />
                </Link>
              </Button>

              <Button
                variant="ghost"
                size="icon-sm"
                className="hidden sm:inline-flex"
                aria-label="Account"
                asChild
              >
                <Link href="/orders">
                  <User />
                </Link>
              </Button>

              <HeaderCartButton />
            </div>
          </div>

          {/* Mobile location bar */}
          <div className="flex items-center gap-2 border-t border-border/40 px-4 py-2 text-sm md:hidden">
            <MapPin className="size-3.5 text-[#ff6600]" />
            <span className="text-muted-foreground">Deliver to</span>
            <span className="font-semibold text-foreground">{market}</span>
          </div>
        </header>

        {/* ── Main ── */}
        <main className="flex-1">{children}</main>

        {/* ── Footer ── */}
        <footer className="border-t border-border/60 bg-[#fff6e9]">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-5 md:grid-cols-3 md:gap-12 md:px-6 md:py-14 lg:px-8">
            {/* Brand column */}
            <div className="grid gap-4">
              <Link
                href="/"
                className="text-xl font-extrabold tracking-tight text-[#ff6600]"
              >
                Daddy&apos;s Cloud Kitchen
              </Link>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                Fresh food from our outlet kitchens to your door
              </p>
              <p className="text-xs text-muted-foreground">Market: {market}</p>
            </div>

            {/* Quick links */}
            <div className="grid gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
                Quick Links
              </p>
              <nav className="grid gap-2">
                {quickLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="w-fit text-sm text-muted-foreground transition-colors hover:text-[#ff6600]"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Brands */}
            <div className="grid gap-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
                Our Brands
              </p>
              <nav className="grid grid-cols-2 gap-x-4 gap-y-2">
                {brands.map((brand) => (
                  <span key={brand} className="text-sm text-muted-foreground">
                    {brand}
                  </span>
                ))}
              </nav>
            </div>
          </div>

          {/* Copyright */}
          <div className="border-t border-border/40">
            <p className="mx-auto max-w-6xl px-4 py-5 text-center text-xs text-muted-foreground sm:px-5 md:px-6 lg:px-8">
              &copy; {new Date().getFullYear()} Daddy&apos;s Cloud Kitchen. All
              rights reserved.
            </p>
          </div>
        </footer>
      </div>
      <CartBottomSheet locale={runtime.market.locale} />
    </>
>>>>>>> 379dcf464970e3e4aeca071707d099236cf329b4
  );
}
