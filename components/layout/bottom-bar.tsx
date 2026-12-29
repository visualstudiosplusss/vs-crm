import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { isCurrent, type NavLink } from "./links";

export function BottomBar({ links, pathname, me }: { links: NavLink[]; pathname: string; me: User }) {
  const tabs = links.filter((link) => link.phone);
  const [tap, setTap] = useState({ href: "", from: "" });
  // Move on tap, before the page has loaded. Once the address changes, it decides again.
  const at = tap.from === pathname
    ? tabs.findIndex((tab) => tab.href === tap.href)
    : tabs.findIndex((tab) => isCurrent(tab.href, pathname));

  const [drop, setDrop] = useState({ at, forward: true });
  if (drop.at !== at) setDrop({ at, forward: at > drop.at });

  // The drop gets thinner while it stretches, swells as it lands, then settles.
  const glass = useRef<HTMLSpanElement>(null);
  const last = useRef(at);
  useEffect(() => {
    if (last.current === at) return;
    last.current = at;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    glass.current?.animate({ transform: ["scaleY(1)", "scaleY(0.8)", "scale(1.06, 1.14)", "scaleY(1)"] }, { duration: 550, easing: "ease-out" });
  }, [at]);

  const share = 100 / tabs.length;
  const slot = Math.max(0, at);
  const [left, right] = drop.forward ? ["0.6s", "0.3s"] : ["0.3s", "0.6s"];

  return (
    <nav
      aria-label="Main"
      className="glass bg-line/75! bg-none! fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-full p-1 lg:hidden"
    >
      <div className="relative flex">
        {/* The leading edge moves faster than the trailing one, so the glass stretches like a drop. */}
        <span
          ref={glass}
          aria-hidden
          className={`glass absolute inset-y-0 rounded-full ease-spring ${at < 0 ? "opacity-0" : ""}`}
          style={{
            left: `${slot * share}%`,
            right: `${(tabs.length - 1 - slot) * share}%`,
            transitionProperty: "left, right, opacity",
            transitionDuration: `${left}, ${right}, 0.3s`,
          }}
        />
        {tabs.map(({ href, label, icon }, index) => {
          const active = index === at;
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
