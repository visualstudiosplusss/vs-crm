import Link from "next/link";
import { useEffect, useRef } from "react";
import { byWork, isOn, titleOf } from "@/lib/schedule";
import { shortDay, type ProjectTask } from "@/lib/tasks";
import type { Day, Leave, Shoot, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { TimeChart } from "../ui/time-chart";
import { barsOf, chartBars, WeekDays, WeekLegend, weekOf } from "./week";

const ROW = "grid grid-cols-[11rem_minmax(34rem,1fr)]";
const SIDE = "sticky left-0 z-1 bg-white";

/** The week of every person, one row each. An empty stretch is a day they are free. */
export function EveryoneWork({ day, users, shoots, tasks, leaves, onPick, onPerson }: { day: Day; users: User[]; shoots: Shoot[]; tasks: ProjectTask[]; leaves: Leave[]; onPick: (day: Day) => void; onPerson: (id: string) => void }) {
  const week = weekOf(day);
  const at = week.indexOf(day);
  // A narrow card shows part of the week, so start at the chosen one.
  const scroller = useRef<HTMLDivElement>(null);
  const days = useRef<HTMLDivElement>(null);
  useEffect(() => { if (scroller.current && days.current) scroller.current.scrollLeft = (days.current.offsetWidth / 7) * at; }, [at]);
  const rows = [...users].sort(byWork)
    .map((user) => ({ user, bars: barsOf(week, shoots.filter((shoot) => isOn(shoot, user.id)), tasks.filter(({ task }) => task.assignee === user.id), leaves.filter((leave) => leave.who === user.id)) }))
    .sort((a, b) => Number(!a.bars.length) - Number(!b.bars.length));
  const nobody = barsOf(week, [], tasks.filter(({ task }) => !task.assignee));
  const onDay = [...(nobody.length ? [{ user: undefined, bars: nobody }] : []), ...rows]
    .map((row) => ({ ...row, bars: row.bars.filter((bar) => bar.from <= day && bar.to >= day) }));
  const free = onDay.flatMap(({ user, bars }) => (user && !bars.length ? [user] : []));
  return (
    <>
      {/* Phones: the whole week to pick from, then everyone's work on that day. A week per person does not fit. */}
      <div className="md:hidden">
        <WeekDays week={week} day={day} onPick={onPick} />
        <ul className="mt-4 grid grid-cols-1 gap-5">
          {onDay.map(({ user, bars }) => bars.length > 0 && (
            <li key={user?.id ?? "nobody"}>
              {user ? (
                <button type="button" onClick={() => onPerson(user.id)} title={`Timeline of ${user.name}`} className="flex min-h-11 w-full min-w-0 items-center gap-2.5 text-left">
                  <Avatar user={user} size={32} /><span className="min-w-0 flex-1 truncate font-medium">{user.name}</span><span className="shrink-0 text-tiny text-mute">{titleOf(user)}</span>
                </button>
              ) : <p className="flex min-h-11 items-center font-medium">Nobody yet</p>}
              <ul className="mt-1 grid grid-cols-1 gap-1.5">
                {bars.map((bar) => (
                  <li key={bar.id}>
                    <Link href={bar.href} className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 ${bar.look}`}>
                      <span className="min-w-0 flex-1"><span className="block truncate text-small font-medium">{bar.name}</span><span className="block truncate text-tiny opacity-75">{bar.note}</span></span>
                      {bar.to > day && <span className="shrink-0 text-tiny">until {shortDay(bar.to)}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {free.length > 0 && (
            <li>
              <p className="font-medium">Free this day <span className="font-normal text-mute">({free.length})</span></p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {free.map((user) => <li key={user.id}><button type="button" onClick={() => onPerson(user.id)} title={`Timeline of ${user.name}`} className="flex min-h-11 items-center gap-2 rounded-full glass-clear press bg-green-soft! pr-3 pl-1.5 text-small"><Avatar user={user} size={28} />{user.name}</button></li>)}
              </ul>
            </li>
          )}
        </ul>
      </div>
      <div ref={scroller} className="relative max-md:hidden overflow-x-auto overscroll-x-contain [scrollbar-width:thin]">
        <div className="min-w-180">
          <div className={ROW}><span className={SIDE} /><div ref={days}><WeekDays week={week} day={day} onPick={onPick} /></div></div>
          <TimeChart label="Everyone's week" noAxis from={week[0]} days={7} picked={day}
            rows={[...(nobody.length ? [{ id: "nobody", label: <div className="flex h-15 w-44 items-center text-small font-medium">Nobody yet</div> }] : []), ...rows.map(({ user, bars }) => ({ id: user.id, label: (
              <button type="button" onClick={() => onPerson(user.id)} title={`Timeline of ${user.name}`} className="flex min-h-15 w-44 min-w-0 items-center gap-2 rounded-lg pr-2 text-left hover:underline">
                <Avatar user={user} size={28} /><span className="min-w-0"><span className="block truncate text-small font-medium">{user.name}</span><span className="block truncate text-tiny text-mute">{bars.length ? titleOf(user) : "Free all week"}</span></span>
              </button>
            ) }))]}
            bars={[...chartBars("nobody", nobody), ...rows.flatMap(({ user, bars }) => chartBars(user.id, bars))]} />
        </div>
      </div>
      <WeekLegend />
    </>
  );
}
