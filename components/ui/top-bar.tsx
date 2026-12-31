import Link from "next/link";
import { Icon } from "./icon";

/** Says where "back" goes, and has room for actions. It scrolls away with the page, so it never covers anything. */
export function TopBar({ back, backLabel, children }: { back: string; backLabel: string; children?: React.ReactNode }) {
  return (
    <div className="relative z-20 mb-3 flex items-center justify-between gap-2 px-2 pt-[env(safe-area-inset-top)] md:px-0 md:pt-4">
      <Link href={back} className="mr-auto flex min-h-11 min-w-0 items-center gap-2 text-small font-medium glass press rounded-full pr-4 pl-3"><Icon name="left" size={18} /><span className="sr-only">Back to </span><span className="truncate">{backLabel.charAt(0).toUpperCase() + backLabel.slice(1)}</span></Link>
      {children}
    </div>
  );
}
