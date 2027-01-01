import Link from "next/link";
import type { Activity } from "@/lib/server/activity";
import { Mark } from "../ui/mark";

/** What was done, in words: "moved Launch: Reel to Client review". The link covers the nearest relative parent. */
export function ActivityLine({ verb, name, to, tone, said, href }: Activity) {
  const what = <span className="font-semibold text-ink">{name}</span>;
  return (
    <>
      <p className="mt-0.5 leading-6 break-words">
        {tone && !to ? <Mark tint={tone}>{verb}</Mark> : verb} {href ? <Link href={href} className="after:absolute after:inset-0 hover:underline">{what}</Link> : what}
        {to && <> {verb === "moved" && "to "}<Mark tint={tone ?? "blue"}>{to}</Mark></>}
      </p>
      {said && <p className="mt-1.5 line-clamp-2 rounded-2xl rounded-tl-md bg-ground px-3 py-2 text-ink">{said}</p>}
    </>
  );
}
