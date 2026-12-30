"use client";

import Link from "next/link";
import { addDays, dayLabel, logOn, minutesBetween } from "@/lib/schedule";
import type { Day, Shoot, Stamp, User } from "@/lib/types";
import { paintOf, TimeChart, type TimeBar } from "../ui/time-chart";
import { CrewStack } from "./crew-stack";

type Props = { date: Day; shoots: Shoot[]; users: User[]; now: Stamp };

/** One day of shoots: a chart of planned against recorded hours, then the details. */
export function DayTimeline({ date, shoots, users, now }: Props) {
  return (
    <>
      <HourChart date={date} shoots={shoots} now={now} />
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {shoots.map((shoot) => {
          const log = logOn(shoot, date);
          const label = dayLabel(shoot, date);
          return (
            <li key={shoot.id}>
              <Link href={`/shoots/${shoot.id}`} className="group flex items-start justify-between gap-4 py-4">
                <span className="min-w-0">
                  <span className="block font-medium underline-offset-4 group-hover:underline">{shoot.name}</span>
                  <span className="block text-small text-mute">{label && `${label}, `}{shoot.location}</span>
                  <span className="mt-2 block text-small">Planned {shoot.call} to {shoot.wrap}</span>
                  {log && <span className="block text-small">Recorded {log.start.slice(11)} to {log.end?.slice(11) ?? "now"}</span>}
                </span>
                <CrewStack shoot={shoot} users={users} />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** What was planned against what was recorded, hour by hour. */
function HourChart({ date, shoots, now }: Omit<Props, "users">) {
  const midnight = `${addDays(date, 1)}T00:00`;
  const bars = shoots.flatMap((shoot): TimeBar[] => {
    const log = logOn(shoot, date), end = log?.end ?? now;
    const plan = { id: shoot.id, row: shoot.id, from: `${date}T${shoot.call}`, to: `${date}T${shoot.wrap}`, name: shoot.name, note: `${shoot.call} to ${shoot.wrap}`, paint: paintOf("bg-well"), href: `/shoots/${shoot.id}` };
    return log ? [plan, { ...plan, id: `${shoot.id} log`, from: log.start, to: end > midnight ? midnight : end, name: log.end ? "Recorded" : "Shooting now", note: `${log.start.slice(11)} to ${log.end?.slice(11) ?? "now"}`, paint: paintOf(log.end ? "bg-blue" : "bg-green") }] : [plan];
  });
  const hour = (when: Stamp) => minutesBetween(`${date}T00:00`, when) / 60;
  const from = Math.max(0, Math.floor(Math.min(8, ...bars.map((bar) => hour(bar.from)))));
  const to = Math.min(24, Math.ceil(Math.max(18, ...bars.map((bar) => hour(bar.to)))));
  return (
    <>
      <TimeChart label="Hours" from={`${date}T${String(from).padStart(2, "0")}:00`} days={(to - from) / 24} rows={shoots.map(({ id }) => ({ id }))} bars={bars} />
      <p aria-hidden className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-tiny text-mute">
        {[["bg-well", "Planned"], ["bg-green", "Shooting now"], ["bg-blue", "Recorded"]].map(([look, label]) => <span key={label} className="flex items-center gap-2"><span className={`h-3 w-5 rounded ${look}`} />{label}</span>)}
      </p>
    </>
  );
}
