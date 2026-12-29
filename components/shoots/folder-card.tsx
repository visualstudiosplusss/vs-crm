import Link from "next/link";
import { formatDates, formatDay, statusOf } from "@/lib/schedule";
import type { Shoot, Stamp, User } from "@/lib/types";
import { Icon } from "../ui/icon";
import { StatusPill } from "../ui/status-pill";
import { CrewStack } from "./crew-stack";

/** A shoot as a project folder: code on the tab, details on the card. */
export function FolderCard({ shoot, users, now, href, tone = "ink", heading: Heading = "h2", children }: {
  shoot: Shoot; users: User[]; now: Stamp; href?: string; tone?: "ink" | "lime"; heading?: "h1" | "h2"; children?: React.ReactNode;
}) {
  const look = tone === "ink" ? "bg-ink text-white" : "bg-lime text-ink";
  return (
    <article className="relative flex flex-col" style={{ "--tab": `var(--color-${tone})` } as React.CSSProperties}>
      <div className={`folder-tab flex w-fit items-center gap-3 px-4 pt-3 pb-1 sm:px-5 ${look}`}>
        <span className="font-medium">{shoot.code}</span>
        <StatusPill status={statusOf(shoot, now.slice(0, 10))} />
      </div>
      <div className={`-mt-px flex grow flex-col rounded-block rounded-tl-none px-4 pt-6 pb-4 sm:px-5 ${look}`}>
        <Heading className={`text-title break-words ${Heading === "h1" ? "xl:text-display" : ""}`}>
          {href ? <Link href={href} className="after:absolute after:inset-0">{shoot.name}</Link> : shoot.name}
        </Heading>
        <p className="mt-2 opacity-70">{shoot.client}</p>
        {children}
        <div className="mt-auto flex items-end justify-between gap-4 pt-8">
          <dl className="min-w-0 text-small">
            <dt className="sr-only">Date and time</dt>
            <dd className="font-medium">{formatDates(shoot, { weekday: "short", day: "numeric", month: "short" })}<span className="block">{shoot.call} to {shoot.wrap}{shoot.date !== shoot.endDate && " each day"}</span></dd>
            {shoot.movedFrom && <dd className="opacity-70">Moved from {formatDay(shoot.movedFrom, { weekday: "short", day: "numeric", month: "short" })}</dd>}
            <dt className="sr-only">Location</dt>
            <dd className="mt-0.5 flex items-center gap-1"><Icon name="pin" size={15} />{shoot.location}</dd>
          </dl>
          <CrewStack shoot={shoot} users={users} size={38} />
        </div>
      </div>
    </article>
  );
}
