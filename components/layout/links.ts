import type { IconName } from "../ui/icon";
import { canEditInventory, canManage } from "@/lib/schedule";
import type { User } from "@/lib/types";

export type NavLink = { href: string; label: string; icon: IconName; phone: boolean };

/** The pages this person can reach, in bar order. */
export function linksFor(user: User): NavLink[] {
  const links: (NavLink | false)[] = [
    { href: "/", label: "Home", icon: "home", phone: true },
    { href: "/calendar", label: "Calendar", icon: "calendar", phone: true },
    canManage(user) && { href: "/shoots/new", label: "New shoot", icon: "create", phone: true },
    { href: "/shoots", label: "Shoots", icon: "search", phone: true },
    // On phones these open from Me, because the bar is full.
    canManage(user) && { href: "/overview", label: "Overview", icon: "chart", phone: false },
    canManage(user) && { href: "/team", label: "Team tasks", icon: "board", phone: false },
    // Admins already have five tabs, so on phones they reach it from Me.
    canEditInventory(user) && { href: "/kit", label: "Inventory", icon: "camera", phone: user.role === "camera" },
    user.role === "admin" && { href: "/people", label: "Accounts", icon: "people", phone: false },
    { href: "/me", label: "Me", icon: "person", phone: true },
  ];
  return links.filter((link) => link !== false);
}

export function isCurrent(href: string, pathname: string) {
  if (href === "/shoots") return pathname.startsWith("/shoots") && pathname !== "/shoots/new";
  return pathname === href;
}
