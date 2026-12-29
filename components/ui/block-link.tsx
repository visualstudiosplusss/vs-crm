import Link from "next/link";
import { Icon } from "./icon";

export function BlockLink({ href, tone = "bg-white", children }: { href: string; tone?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={`flex min-h-16 items-center justify-between gap-3 rounded-block p-5 text-heading ${tone}`}>
      {children} <Icon name="right" />
    </Link>
  );
}
