import Link from "next/link";
import { useState } from "react";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { isCurrent, type NavLink } from "./links";

export function BottomBar({ links, pathname, me }: { links: NavLink[]; pathname: string; me: User }) {
  const tabs = links.filter((link) => link.phone);
  const [tap, setTap] = useState({ href: "", from: "" });
  // Move on tap, before the page has loaded. Once the address changes, it decides again.
  const current = tap.from === pathname
    ? tabs.findIndex((tab) => tab.href === tap.href)
    : tabs.findIndex((tab) => isCurrent(tab.href, pathname));

  return (
    <nav aria-label="Main" className="glass fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-full p-1 lg:hidden">
      <div className="relative flex">
        <span
          aria-hidden
          className={`absolute inset-y-0 left-0 rounded-full bg-ink/10 transition-[translate,opacity] duration-500 ease-spring ${current < 0 ? "opacity-0" : ""}`}
          style={{ width: `${100 / tabs.length}%`, translate: `${Math.max(0, current) * 100}%` }}
        />
        {tabs.map(({ href, label, icon }, index) => {
          const active = index === current;
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              onNavigate={() => setTap({ href, from: pathname })}
              className="relative grid h-13 flex-1 place-items-center rounded-full transition-[scale] duration-500 ease-spring active:scale-88 active:duration-100"
            >
              <span className={`grid rounded-full ${active && tap.href === href ? "animate-pop" : ""} ${active && icon === "person" ? "ring-2 ring-ink" : ""}`}>
                {icon === "person" ? <Avatar user={me} size={28} /> : <Icon name={icon} size={27} active={active} />}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
