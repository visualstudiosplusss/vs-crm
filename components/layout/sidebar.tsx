import Link from "next/link";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { isCurrent, type NavLink } from "./links";

export function Sidebar({ links, pathname, me }: { links: NavLink[]; pathname: string; me: User }) {
  return (
    <nav aria-label="Main" className="fixed inset-y-0 left-0 z-20 hidden w-56 flex-col gap-1 border-r border-line bg-white p-4 lg:flex">
      <Link href="/" className="px-4 pt-4 pb-8 text-title">VS+</Link>
      {links.map(({ href, label, icon }) => {
        const active = isCurrent(href, pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className="flex min-h-14 items-center gap-4 rounded-xl px-4 transition-colors hover:bg-ground aria-[current=page]:font-bold"
          >
            {icon === "person" ? <Avatar user={me} size={26} /> : <Icon name={icon} size={26} active={active} />} {label}
          </Link>
        );
      })}
    </nav>
  );
}
