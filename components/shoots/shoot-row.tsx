import Link from "next/link";
import { dayCount, formatDay, statusOf } from "@/lib/schedule";
import type { Day, Shoot, User } from "@/lib/types";
import { StatusPill } from "../ui/status-pill";
import { CrewStack } from "./crew-stack";

export function ShootRow({ shoot, users, today }: { shoot: Shoot; users: User[]; today: Day }) {
  return (
    <li>
      <Link href={`/shoots/${shoot.id}`} className="group grid grid-cols-[3.25rem_1fr_auto] gap-x-3 py-3.5">
        <span>
          <span className="block text-title tracking-tight">{formatDay(shoot.date, { day: "2-digit" })}</span>
          <span className="text-tiny text-mute">{formatDay(shoot.date, { weekday: "short" })}, {formatDay(shoot.date, { month: "short" })}</span>
        </span>
        <span className="min-w-0">
          <span className="block font-medium break-words underline-offset-4 group-hover:underline">{shoot.name}</span>
          <span className="block text-small text-mute">{shoot.call}, {shoot.location}</span>
          <span className="block text-small text-mute">{shoot.code}{shoot.date !== shoot.endDate && `, ${dayCount(shoot)} days`}</span>
        </span>
        <span className="flex flex-col items-end justify-between gap-2">
          <StatusPill status={statusOf(shoot, today)} />
          <CrewStack shoot={shoot} users={users} size={28} />
        </span>
      </Link>
    </li>
  );
}
