import Link from "next/link";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { isCurrent, type NavLink } from "./links";

export function BottomBar({ links, pathname, me }: { links: NavLink[]; pathname: string; me: User }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md rounded-full border border-white/70 bg-white/65 p-1 shadow-[0_8px_28px_rgb(14_14_14/0.2)] backdrop-blur-xl backdrop-saturate-150 lg:hidden">
      {links.filter((link) => link.phone).map(({ href, label, icon }) => {
        const active = isCurrent(href, pathname);
        return (
          <Link key={href} href={href} aria-label={label} aria-current={active ? "page" : undefined} className="grid h-13 flex-1 place-items-center rounded-full transition active:scale-95 aria-[current=page]:bg-ink/10">
            {icon === "person"
              ? <span className={`grid rounded-full ${active ? "ring-2 ring-ink" : ""}`}><Avatar user={me} size={28} /></span>
              : <Icon name={icon} size={27} active={active} />}
          </Link>
        );
      })}
    </nav>
  );
}
