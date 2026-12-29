import Link from "next/link";
import { Icon } from "./icon";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-1 inline-flex min-h-11 items-center gap-2 px-1 text-small font-medium">
      <Icon name="left" size={20} /> {children}
    </Link>
  );
}
