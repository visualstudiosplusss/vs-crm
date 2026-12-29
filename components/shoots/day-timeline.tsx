import Link from "next/link";
import { minutesBetween } from "@/lib/schedule";
import type { Shoot, Stamp, User } from "@/lib/types";
import { CrewStack } from "./crew-stack";

/** One day on an hour ruler: outline is the plan, solid is what was recorded. */
export function DayTimeline({ shoots, users, now }: { shoots: Shoot[]; users: User[]; now: Stamp }) {
  const date = shoots[0].date;
  const minute = (stamp: Stamp) => Math.min(1440, minutesBetween(`${date}T00:00`, stamp));
  const times = shoots.flatMap((s) => [
    minute(`${date}T${s.call}`), minute(`${date}T${s.wrap}`),
    ...(s.startedAt ? [minute(s.startedAt), minute(s.endedAt ?? now)] : []),
  ]);
  const from = Math.floor(Math.min(480, ...times) / 60);
  const to = Math.ceil(Math.max(1080, ...times) / 60);
  const hours = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const at = (min: number) => ((min / 60 - from) / (to - from)) * 100;
  const span = (start: number, end: number) => ({ left: `${at(start)}%`, width: `${Math.max(1, at(end) - at(start))}%` });
  const nowAt = now.slice(0, 10) === date ? at(minute(now)) : -1;

  return (
    <div>
      <div aria-hidden className="relative mb-4 h-8 text-tiny text-mute">
        {hours.map((hour, i) => {
          const labelled = i % 4 === 0 && at(hour * 60) < 96;
          return (
            <span key={hour} className="absolute bottom-0" style={{ left: `${at(hour * 60)}%` }}>
              {labelled && <span className="absolute bottom-3.5 left-0">{String(hour).padStart(2, "0")}</span>}
              <span className={`block w-px bg-ink ${labelled ? "h-3" : "h-1.5"}`} />
            </span>
          );
        })}
      </div>
      <ul className="space-y-5">
        {shoots.map((shoot) => {
          const live = shoot.startedAt && !shoot.endedAt;
          return (
            <li key={shoot.id}>
              <Link href={`/shoots/${shoot.id}`} className="group block">
                <span aria-hidden className="relative block h-11">
                  <span className="absolute inset-y-0 rounded-xl border border-ink" style={span(minute(`${date}T${shoot.call}`), minute(`${date}T${shoot.wrap}`))} />
                  {shoot.startedAt && (
                    <span className={`absolute inset-y-1.5 rounded-lg ${live ? "bg-lime" : "bg-ink"}`} style={span(minute(shoot.startedAt), minute(shoot.endedAt ?? now))} />
                  )}
                  {nowAt >= 0 && nowAt <= 100 && <span className="absolute -inset-y-1.5 w-0.5 bg-ink" style={{ left: `${nowAt}%` }} />}
                </span>
                <span className="mt-2 flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-medium underline-offset-4 group-hover:underline">{shoot.name}</span>
                    <span className="block text-small text-mute">{shoot.location}</span>
                    <span className="block text-small text-mute">
                      Planned {shoot.call} to {shoot.wrap}
                      {shoot.startedAt && `. Started ${shoot.startedAt.slice(11)}`}
                      {shoot.endedAt && `, ended ${shoot.endedAt.slice(11)}`}
                    </span>
                  </span>
                  <CrewStack shoot={shoot} users={users} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
