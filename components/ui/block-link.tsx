import Link from "next/link";
import { Icon } from "./icon";

export function BlockLink({ href, tone = "bg-white", children }: { href: string; tone?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`flex min-h-16 items-center justify-between gap-4 rounded-block p-4 sm:p-6 text-heading ${tone}`}>
      {children} <Icon name="right" />
    </Link>
  );
}
