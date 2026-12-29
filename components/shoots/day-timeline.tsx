import Link from "next/link";
import { dayLabel, logOn, minutesBetween } from "@/lib/schedule";
import type { Day, Shoot, Stamp, User } from "@/lib/types";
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
              <Link href={`/shoots/${shoot.id}`} className="group flex items-start justify-between gap-3 py-3.5">
                <span className="min-w-0">
                  <span className="block font-medium underline-offset-4 group-hover:underline">{shoot.name}</span>
                  <span className="block text-small text-mute">{shoot.code}{label && `, ${label.toLowerCase()}`}, {shoot.location}</span>
                  <span className="mt-1.5 block text-small">Planned {shoot.call} to {shoot.wrap}</span>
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

/** Decorative: the list below it says the same in words. */
function HourChart({ date, shoots, now }: Omit<Props, "users">) {
  const minute = (stamp: Stamp) => Math.min(1440, minutesBetween(`${date}T00:00`, stamp));
  const rows = shoots.map((shoot) => {
    const log = logOn(shoot, date);
    return {
      shoot,
      plan: [minute(`${date}T${shoot.call}`), minute(`${date}T${shoot.wrap}`)],
      actual: log && [minute(log.start), minute(log.end ?? now)],
      live: log && !log.end,
    };
  });
  const times = rows.flatMap((row) => [...row.plan, ...(row.actual ?? [])]);
  const from = Math.floor(Math.min(480, ...times) / 60);
  const to = Math.ceil(Math.max(1080, ...times) / 60);
  const step = to - from > 12 ? 4 : 2;
  const hours = Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
  const at = (min: number) => ((min / 60 - from) / (to - from)) * 100;
  const span = ([start, end]: number[]) => ({ left: `${at(start)}%`, width: `${at(end) - at(start)}%` });
  const nowAt = now.startsWith(date) ? at(minute(now)) : -1;
  const showNow = nowAt >= 0 && nowAt <= 100;

  return (
    <div aria-hidden>
      <div className="relative mx-2 pt-12 pb-1">
        {hours.map((hour) => (
          <span key={hour} className="absolute top-6 bottom-0 w-px bg-line" style={{ left: `${at(hour * 60)}%` }}>
            <span className="absolute top-0 left-1/2 -translate-x-1/2 bg-white px-0.5 pb-1 text-tiny text-mute">{String(hour).padStart(2, "0")}</span>
          </span>
        ))}
        {rows.map(({ shoot, plan, actual, live }) => (
          <div key={shoot.id} className="relative mb-3 h-11">
            <span className="absolute top-0 flex h-7 items-center rounded-lg bg-ink/12 px-2 text-tiny font-medium whitespace-nowrap" style={span(plan)}>{shoot.code}</span>
            {actual && <span className={`grow absolute bottom-0 h-3 min-w-3 rounded-full border border-ink ${live ? "bg-lime" : "bg-ink"}`} style={span(actual)} />}
          </div>
        ))}
        {showNow && (
          <>
            <span className="absolute top-5 bottom-0 w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${nowAt}%` }} />
            <span className="absolute top-0 -translate-x-1/2 rounded-full bg-ink px-2 py-0.5 text-tiny font-medium text-white" style={{ left: `clamp(1rem, ${nowAt}%, 100% - 1rem)` }}>{now.slice(11)}</span>
          </>
        )}
      </div>
      <p className="mt-2 flex gap-4 text-tiny text-mute">
        <span className="flex items-center gap-1.5"><span className="h-3 w-5 rounded bg-ink/12" /> Planned</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full border border-ink bg-lime" /> Shooting now</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded-full bg-ink" /> Recorded</span>
      </p>
    </div>
  );
}
