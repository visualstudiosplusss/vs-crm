import Link from "next/link";
import { daysAway, elapsed, formatDates, formatDay, nextDay, statusOf } from "@/lib/schedule";
import type { Shoot, Stamp, User } from "@/lib/types";
import { Icon } from "../ui/icon";
import { StatusPill } from "../ui/status-pill";
import { CrewStack } from "./crew-stack";

/** A shoot as a project folder: code on the tab, name and crew on the card, then its times. */
export function FolderCard({ shoot, users, now, href, tone = "white", heading: Heading = "h2" }: {
  shoot: Shoot; users: User[]; now: Stamp; href?: string; tone?: "white" | "green"; heading?: "h1" | "h2";
}) {
  const look = tone === "white" ? "bg-blue-soft" : "bg-green";
  const page = Heading === "h1";
  const today = now.slice(0, 10);
  const status = statusOf(shoot, today);
  const next = nextDay(shoot, today);
  const side = status === "live" ? ["Running", elapsed(shoot.logs.slice(-1), now)]
    : (status === "upcoming" || status === "between") && next ? [status === "between" ? "Next day" : "Starts", daysAway(next, today)]
    : null;
  const value = "text-heading whitespace-nowrap max-[22rem]:text-body";
  // In a list every line stays single, so all cards keep one height.
  const line = page ? "" : "truncate";

  return (
    <article className="relative flex flex-col" style={{ "--tab": `var(--color-${tone === "white" ? "blue-soft" : tone})` } as React.CSSProperties}>
      <div className={`folder-tab flex w-fit items-center gap-4 px-4 pt-2 pb-0.5 sm:px-6 ${look}`}>
        <span className="text-small font-medium">{shoot.code}</span>
        <StatusPill status={status} />
      </div>
      <div className={`-mt-px flex grow flex-col rounded-block rounded-tl-none px-4 pt-4 pb-4 sm:px-6 ${look}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <Heading className={page ? "text-title break-words xl:text-display" : "truncate pb-0.5 text-heading"}>
              {/* z-1: faded text would otherwise sit above the link and swallow taps. */}
              {href ? <Link href={href} className="after:absolute after:inset-0 after:z-1">{shoot.name}</Link> : shoot.name}
            </Heading>
            <p className={`mt-1 text-small opacity-70 ${line}`}>{shoot.client}</p>
            <p className="mt-1 flex items-center gap-1 text-small opacity-70"><Icon name="pin" size={14} /><span className="sr-only">Location: </span><span className={line}>{shoot.location}</span></p>
          </div>
          <CrewStack shoot={shoot} users={users} size={page ? 38 : 32} />
        </div>
        <div className="mt-auto pt-4">
          <dl className="flex items-end justify-between gap-4 border-t border-current/20 pt-4">
            <div className="min-w-0">
              <dt className="text-tiny opacity-70">{formatDates(shoot, { weekday: "short", day: "numeric", month: "short" })}</dt>
              <dd className={`mt-1 flex items-center gap-2 ${value}`}>{shoot.call}<span className="sr-only">to</span><Icon name="right" size={16} />{shoot.wrap}</dd>
            </div>
            {side && (
              <div className="shrink-0 text-right">
                <dt className="text-tiny opacity-70">{side[0]}</dt>
                <dd className={`mt-1 ${value}`}>{side[1]}</dd>
              </div>
            )}
          </dl>
          {page && shoot.movedFrom && <p className="mt-2 text-tiny opacity-70">Moved from {formatDay(shoot.movedFrom, { weekday: "short", day: "numeric", month: "short" })}</p>}
        </div>
      </div>
    </article>
  );
}
