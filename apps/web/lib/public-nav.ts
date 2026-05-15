import type { LucideIcon } from "lucide-react";
import {
  ClipboardList,
  Crown,
  Home,
  Search,
  UserRound,
} from "lucide-react";

/** Single source for primary IA: bottom bar, top bar, mobile menu. */
export type PublicPrimaryNavItem = {
  href: string;
  label: string;
  Icon: LucideIcon;
  match: (pathname: string) => boolean;
};

export const PUBLIC_PRIMARY_NAV: readonly PublicPrimaryNavItem[] = [
  {
    href: "/",
    label: "Home",
    Icon: Home,
    match: (p) => p === "/" || p === "",
  },
  {
    href: "/search",
    label: "Browse",
    Icon: Search,
    match: (p) => p.startsWith("/search"),
  },
  {
    href: "/orders",
    label: "Orders",
    Icon: ClipboardList,
    match: (p) => p.startsWith("/orders"),
  },
  {
    href: "/club",
    label: "Club",
    Icon: Crown,
    match: (p) => p.startsWith("/club"),
  },
  {
    href: "/account",
    label: "Account",
    Icon: UserRound,
    match: (p) => p.startsWith("/account"),
  },
];
