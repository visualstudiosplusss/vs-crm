import type { IconName } from "../ui/icon";
import { can, canEditInventory, does } from "@/lib/schedule";
import type { User } from "@/lib/types";

export type NavLink = { href: string; label: string; icon: IconName; phone: boolean; /** For running the studio, not for daily work. */ manage?: boolean };

/** The pages this person can reach, in bar order. */
export function linksFor(user: User, /** Whether they work with shoots at all. */ films: boolean): NavLink[] {
  const links: (NavLink | false)[] = [
    { href: "/", label: "Dashboard", icon: "home", phone: true },
    { href: "/calendar", label: "Calendar", icon: "calendar", phone: true },
    can(user, "projects") && { href: "/projects/new", label: "New project", icon: "create", phone: true },
    { href: "/projects", label: "Projects", icon: "folder", phone: true },
    // Those who start projects or need the kit have a full bar, so it is in their menu.
    { href: "/todos", label: "To-dos", icon: "tick", phone: !can(user, "projects") && !(films && does(user, "camera")) },
    { href: "/leave", label: "Leave", icon: "leave", phone: false },
    // On phones these are in the menu, because the bar is full.
    films && { href: "/shoots", label: "Shoots", icon: "camera", phone: false },
    can(user, "see") && { href: "/overview", label: "Project timeline", icon: "chart", phone: false, manage: true },
    can(user, "see") && { href: "/team", label: "Team tasks", icon: "todo", phone: false, manage: true },
    user.role === "admin" && { href: "/report", label: "Daily report", icon: "report", phone: false, manage: true },
    // Only the camera person needs it daily.
    films && canEditInventory(user) && { href: "/kit", label: "Kit", icon: "box", phone: does(user, "camera"), manage: can(user, "see") },
    user.role === "admin" && { href: "/people", label: "Accounts", icon: "people", phone: false, manage: true },
    { href: "/me", label: "Me", icon: "person", phone: true },
  ];
  return links.filter((link) => link !== false);
}

export function isCurrent(href: string, pathname: string) {
  if (href === "/shoots" || href === "/projects") return pathname.startsWith(href) && pathname !== "/projects/new";
  return pathname === href;
}
