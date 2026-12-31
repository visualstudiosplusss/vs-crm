import Link from "next/link";
import { useState } from "react";
import type { User } from "@/lib/types";
import { GlassDrop } from "../ui/glass-drop";
import { Icon } from "../ui/icon";
import { isCurrent, type NavLink } from "./links";
import { MenuSheet } from "./sidebar";

export function BottomBar({ links, pathname, me }: { links: NavLink[]; pathname: string; me: User }) {
  const tabs = links.filter((link) => link.phone && link.icon !== "person");
  const [menu, setMenu] = useState(false);
  const closeMenu = () => setMenu(false);
  const [tap, setTap] = useState({ href: "", from: "" });
  // Move on tap, before the page has loaded. Once the address changes, it decides again.
  const page = tap.from === pathname
    ? tabs.findIndex((tab) => tab.href === tap.href)
    : tabs.findIndex((tab) => isCurrent(tab.href, pathname));
  // While the menu is open the drop sits on its button.
  const at = menu ? tabs.length : page;

  return (
    <>
    {menu && <MenuSheet links={links} pathname={pathname} me={me} onClose={closeMenu} />}
    <nav
      aria-label="Main"
      className="glass fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-full p-1 md:hidden"
    >
      <div className="relative flex">
        <GlassDrop at={at} count={tabs.length + 1} />
        {tabs.map(({ href, label, icon }, index) => {
          const active = index === at;
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              onClick={closeMenu}
              onNavigate={() => setTap({ href, from: pathname })}
              className="relative grid h-12 flex-1 place-items-center rounded-full transition-[scale] duration-500 ease-spring active:scale-88 active:duration-100"
            >
              <span className={`grid rounded-full ${active && tap.href === href ? "animate-pop" : ""}`}>
                <Icon name={icon} size={27} active={active} />
              </span>
            </Link>
          );
        })}
        <button type="button" aria-label={menu ? "Close menu" : "Menu"} aria-expanded={menu} onClick={() => setMenu(!menu)} className="relative grid h-12 flex-1 place-items-center rounded-full transition-[scale] duration-500 ease-spring active:scale-88 active:duration-100"><Icon name={menu ? "close" : "menu"} size={27} /></button>
      </div>
    </nav>
    </>
  );
}
