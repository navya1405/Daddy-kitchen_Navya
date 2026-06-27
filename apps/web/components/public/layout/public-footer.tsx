import * as React from "react";
import Link from "next/link";

import { Separator } from "@/components/ui/separator";

/**
 * PublicFooter - Site-wide footer with links and branding
 * Hidden on mobile when bottom nav is visible
 */
export function PublicFooter() {
  return (
    <footer className="mt-auto border-t bg-muted/50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <span className="text-xl font-bold">D</span>
              </div>
              <span className="text-xl font-bold">Daddy&apos;s Kitchen</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              Home-cooked meals delivered with love. Fresh ingredients, family
              recipes, unforgettable flavors.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 font-semibold">Quick Links</h4>
            <ul className="space-y-2">
              <FooterLink href="/">Home</FooterLink>
              <FooterLink href="/search">Browse Kitchens</FooterLink>
              <FooterLink href="/orders">My Orders</FooterLink>
              <FooterLink href="/account">Account</FooterLink>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="mb-4 font-semibold">Support</h4>
            <ul className="space-y-2">
              <FooterLink href="/help">Help Center</FooterLink>
              <FooterLink href="/faq">FAQ</FooterLink>
              <FooterLink href="/contact">Contact Us</FooterLink>
              <FooterLink href="/feedback">Give Feedback</FooterLink>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="mb-4 font-semibold">Legal</h4>
            <ul className="space-y-2">
              <FooterLink href="/terms">Terms of Service</FooterLink>
              <FooterLink href="/privacy">Privacy Policy</FooterLink>
              <FooterLink href="/cookies">Cookie Policy</FooterLink>
              <FooterLink href="/refund">Refund Policy</FooterLink>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Bottom Bar */}
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} Daddy&apos;s Kitchen. All rights
            reserved.
          </p>
          <div className="flex gap-4">
            <SocialLink href="#" label="Instagram" />
            <SocialLink href="#" label="Facebook" />
            <SocialLink href="#" label="Twitter" />
          </div>
        </div>
      </div>
    </footer>
  );
}

interface FooterLinkProps {
  href: string;
  children: React.ReactNode;
}

function FooterLink({ href, children }: FooterLinkProps) {
  return (
    <li>
      <Link
        href={href}
        className="text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        {children}
      </Link>
    </li>
  );
}

interface SocialLinkProps {
  href: string;
  label: string;
}

function SocialLink({ href, label }: SocialLinkProps) {
  return (
    <a
      href={href}
      className="text-xs text-muted-foreground transition-colors hover:text-foreground"
      target="_blank"
      rel="noopener noreferrer"
    >
      {label}
    </a>
  );
}
