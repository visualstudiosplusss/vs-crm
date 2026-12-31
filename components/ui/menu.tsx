"use client";

import Link from "next/link";
import { Icon, type IconName } from "./icon";

export type MenuItem = { label: string; icon: IconName } & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

const ROW = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-small hover:bg-ground";

/** Less used actions behind one button, each with its name. */
export function Menu({ items }: { items: MenuItem[] }) {
  return (
    <details
      className="group pointer-events-auto relative shrink-0"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
      onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.open = false; }}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-4 glass press text-small font-medium [&::-webkit-details-marker]:hidden"><Icon name="more" size={18} /> More</summary>
      {/* Pressing must not take the focus away first, or the menu closes before the click. */}
      <ul onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.currentTarget.closest("details")!.open = false; }} className="absolute top-full right-0 z-30 mt-2 w-60 rounded-2xl glass-card p-2">
        {items.map(({ label, icon, href, onClick }) => (
          <li key={label}>{href ? <Link href={href} className={ROW}><Icon name={icon} size={18} /> {label}</Link> : <button type="button" onClick={onClick} className={ROW}><Icon name={icon} size={18} /> {label}</button>}</li>
        ))}
      </ul>
    </details>
  );
}
