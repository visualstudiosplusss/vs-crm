"use client";

import { canLogTime, dayLabel, daysOf, elapsed, formatDay, logOn, statusOf } from "@/lib/schedule";
import { localNow, saveShoot, useApp } from "@/lib/store";
import type { Day, DayLog, Shoot } from "@/lib/types";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { button, list } from "../ui/styles";

/** Start and end for each shoot day. One day runs at a time, and each day can be started once. */
export function TimeLog({ shoot }: { shoot: Shoot }) {
  const { me, now, today } = useApp();
  const status = statusOf(shoot, today);
  const last = shoot.logs.at(-1);
  const live = status === "live";
  const many = daysOf(shoot).length > 1;
  const liveDay = live && last ? dayLabel(shoot, last.start.slice(0, 10)) : "";
  const heading = {
    live: liveDay ? `Shooting now, ${liveDay.toLowerCase()}` : "Shooting now",
    between: "Between days",
    done: "Shoot time",
    archived: "Shoot time",
    upcoming: "Not started",
    unlogged: "Times missing",
  }[status];

  const setLogs = (logs: DayLog[]) => saveShoot({ ...shoot, logs });
  const start = () => setLogs([...shoot.logs, { start: localNow() }]);
  const end = () => last && setLogs([...shoot.logs.slice(0, -1), { ...last, end: localNow() }]);
  const undo = () => last && setLogs(last.end ? [...shoot.logs.slice(0, -1), { start: last.start }] : shoot.logs.slice(0, -1));

  // The next day to start: today, or the first day still ahead.
  const nextDay = daysOf(shoot).find((day) => day >= today && !logOn(shoot, day)) ?? today;
  const canStart = shoot.date <= today && !logOn(shoot, today);
  const name = (day: Day) => dayLabel(shoot, day).replace(/ of .*/, "").toLowerCase() || "shoot";

  return (
    <section className={`rounded-block p-4 sm:p-5 ${live ? "bg-lime" : "bg-white"}`}>
      <h2 key={heading} className="rise text-heading">{heading}</h2>
      {last && <p key={status} className="rise mt-4 text-display">{elapsed(live ? [last] : shoot.logs, now)}</p>}
      {live && shoot.logs.length > 1 && <p className="mt-2">{elapsed(shoot.logs, now)} in total</p>}
      {many ? <DayRows shoot={shoot} now={now} /> : <StartEnd shoot={shoot} log={last} />}

      {canLogTime(me, shoot) && (
        <>
          <div className="mt-4 flex items-center gap-2">
            {live && <button onClick={end} className={`${button()} flex-1`}><Icon name="stop" size={18} /> End {name(last!.start.slice(0, 10))}</button>}
            {!live && status !== "done" && <button disabled={!canStart} onClick={start} className={`${button()} flex-1`}><Icon name="play" size={18} /> Start {name(nextDay)}</button>}
            {last && <IconButton icon="undo" label={`Undo ${last.end ? "end" : "start"}`} onClick={undo} />}
          </div>
          {!live && status !== "done" && !canStart && <p className="mt-2 text-small text-mute">You can start on {formatDay(nextDay, { weekday: "long", day: "numeric", month: "long" })}.</p>}
        </>
      )}
    </section>
  );
}

function StartEnd({ shoot, log }: { shoot: Shoot; log?: DayLog }) {
  return (
    <dl className="mt-5 grid grid-cols-2 divide-x divide-ink overflow-hidden rounded-xl border border-ink">
      {[["Start", log?.start, shoot.call], ["End", log?.end, shoot.wrap]].map(([label, stamp, plan]) => (
        <div key={label} className="p-3">
          <dt className="text-small">{label}</dt>
          <dd><span className="block text-heading">{stamp ? clock(stamp, shoot.date) : "Not yet"}</span><span className="text-small opacity-70">Planned {plan}</span></dd>
        </div>
      ))}
    </dl>
  );
}

function DayRows({ shoot, now }: { shoot: Shoot; now: string }) {
  // Days worked outside the plan are listed too, so no recorded time is hidden.
  const days = [...new Set([...daysOf(shoot), ...shoot.logs.map((log) => log.start.slice(0, 10))])].sort();
  return (
    <ul className={`mt-5 ${list} ${shoot.logs.at(-1)?.end === undefined && shoot.logs.length ? "divide-ink/25" : ""}`}>
      {days.map((day) => {
        const log = logOn(shoot, day);
        return (
          <li key={day} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 py-3">
            <span className="font-medium">{dayLabel(shoot, day).replace(/ of .*/, "") || "Extra day"}</span>
            <span className="text-right text-heading">{log ? elapsed([log], now) : ""}</span>
            <span className="text-small opacity-70">{formatDay(day, { weekday: "short", day: "numeric", month: "short" })}</span>
            <span className="text-right text-small opacity-70">{log ? `${log.start.slice(11)} to ${log.end ? clock(log.end, day) : "now"}` : `Planned ${shoot.call} to ${shoot.wrap}`}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** The time, with the date when it falls on another day. */
const clock = (stamp: string, day: Day) =>
  stamp.startsWith(day) ? stamp.slice(11) : `${stamp.slice(11)}, ${formatDay(stamp.slice(0, 10), { day: "numeric", month: "short" })}`;
