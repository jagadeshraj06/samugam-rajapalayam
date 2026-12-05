import {
  Building2,
  Clock3,
  Home,
  Landmark,
  LayoutGrid,
  PartyPopper,
  Receipt,
  ScrollText,
  Search,
  Settings,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "Home", shortLabel: "Home", icon: Home },
  { href: "/members", label: "Members", shortLabel: "Members", icon: Users },
  { href: "/tax", label: "Tax", shortLabel: "Tax", icon: Wallet },
  { href: "/pending", label: "Pending", shortLabel: "Pending", icon: Clock3 },
  { href: "/ledger", label: "Income", shortLabel: "Income", icon: LayoutGrid },
  { href: "/receipts", label: "Receipts", shortLabel: "Receipts", icon: Receipt },
  { href: "/reports", label: "Reports", shortLabel: "Reports", icon: ScrollText },
];

/** Bottom tab bar (mobile) — core daily flows */
export const MOBILE_TAB_NAV: NavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/members", label: "Members", icon: Users },
  { href: "/tax", label: "Tax", icon: Wallet },
  { href: "/pending", label: "Pending", icon: Clock3 },
];

export type MoreNavItem = NavItem & { hint: string };

const ACCOUNTS_ADMIN: { label: string; items: MoreNavItem[] }[] = [
  {
    label: "Accounts",
    items: [
      {
        href: "/properties",
        label: "Properties & rent",
        hint: "Tenants, outstanding",
        icon: Building2,
      },
      {
        href: "/loans",
        label: "Loans & interest",
        hint: "வட்டி கணக்கு",
        icon: Landmark,
      },
      {
        href: "/festivals",
        label: "Festival accounts",
        hint: "Advances & settlements",
        icon: PartyPopper,
      },
    ],
  },
  {
    label: "Admin",
    items: [
      {
        href: "/settings",
        label: "Settings",
        hint: "Tax amounts & receipts",
        icon: Settings,
      },
      {
        href: "/audit",
        label: "Activity & backup",
        hint: "Office audit trail",
        icon: ScrollText,
      },
      {
        href: "/users",
        label: "Users",
        hint: "Roles & access",
        icon: UsersRound,
      },
    ],
  },
];

/** Desktop “More” — primary bar already has tax, income, etc. */
export const DESKTOP_MORE_GROUPS = ACCOUNTS_ADMIN;

/** Mobile sheet — includes income, receipts, reports, search */
export const MOBILE_MORE_GROUPS: { label: string; items: MoreNavItem[] }[] = [
  {
    label: "Daily",
    items: [
      {
        href: "/ledger",
        label: "Income book",
        hint: "வரவு செலவு",
        icon: LayoutGrid,
      },
      {
        href: "/receipts",
        label: "Receipts",
        hint: "Reprint history",
        icon: Receipt,
      },
      {
        href: "/reports",
        label: "Reports",
        hint: "Summaries & export",
        icon: ScrollText,
      },
      {
        href: "/search",
        label: "Search",
        hint: "Name, phone, MEM-ID",
        icon: Search,
      },
    ],
  },
  ...ACCOUNTS_ADMIN,
];

export const MORE_NAV_FLAT = MOBILE_MORE_GROUPS.flatMap((g) => g.items);

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isMoreSectionActive(pathname: string): boolean {
  return MORE_NAV_FLAT.some((item) => isNavActive(pathname, item.href));
}