"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { byDate, canManage, formatDay, isDay, shiftMonth } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { DayKit } from "../calendar/day-kit";
import { DayPeople } from "../calendar/day-people";
import { MonthGrid } from "../calendar/month-grid";
import { DayTimeline } from "../shoots/day-timeline";
import { Empty } from "../ui/empty";
import { Headline } from "../ui/headline";
import { Icon } from "../ui/icon";
import { Segmented } from "../ui/segmented";
import { button } from "../ui/styles";

const VIEWS = [
  { value: "shoots", label: "Shoots" },
  { value: "people", label: "People" },
  { value: "kit", label: "Kit" },
] as const;
type View = (typeof VIEWS)[number]["value"];

const monthButton = "grid h-11 min-w-11 place-items-center rounded-full bg-lilac-deep text-small font-medium transition-colors hover:bg-ink hover:text-white";

export function CalendarScreen() {
  const { me, users, shoots, now, today } = useApp();
  const params = useSearchParams();
  const manages = canManage(me);
  const asked = params.get("date");
  const day = isDay(asked) ? asked : today;
  const views = VIEWS.filter((v) => v.value !== "people" || manages);
  const view = views.find((v) => v.value === params.get("view"))?.value ?? "shoots";
  const dayShoots = shoots.filter((s) => s.date === day).sort(byDate);

  // The day lives in the URL, so a link to it can be shared and Back works.
  const go = (date: string, next: View = view) =>
    window.history.replaceState(null, "", `/calendar?date=${date}&view=${next}`);

  return (
    <div className="grid items-start gap-1.5 lg:grid-cols-[3fr_2fr]">
      <section className="rounded-block bg-lilac p-4 sm:p-5 lg:sticky lg:top-1.5">
        <div className="flex items-start justify-between gap-2 pt-2">
          <Headline size="text-title" sub={day.slice(0, 4)}>{formatDay(day, { month: "long" })}</Headline>
          <div className="flex gap-1">
            <button onClick={() => go(shiftMonth(day, -1))} aria-label="Previous month" className={monthButton}><Icon name="left" size={20} /></button>
            <button onClick={() => go(today)} className={`${monthButton} px-4`}>Today</button>
            <button onClick={() => go(shiftMonth(day, 1))} aria-label="Next month" className={monthButton}><Icon name="right" size={20} /></button>
          </div>
        </div>
        <MonthGrid day={day} today={today} shoots={shoots} onPick={go} />
      </section>

      <section className="rounded-block bg-white p-4 sm:p-5">
        <h2 className="text-title">
          {formatDay(day, { weekday: "long" })}
          <span className="block opacity-45">{formatDay(day, { day: "numeric", month: "long" })}</span>
        </h2>
        <div className="my-5"><Segmented label="Show" options={views} value={view} onChange={(next) => go(day, next)} /></div>
        {view === "shoots" && (dayShoots.length ? <DayTimeline shoots={dayShoots} users={users} now={now} /> : <Empty>No shoots on this day. Everyone and all kit is free.</Empty>)}
        {view === "people" && <DayPeople users={users} shoots={shoots} day={day} />}
        {view === "kit" && <DayKit shoots={shoots} day={day} />}
        {manages && day >= today && (
          <Link href={`/shoots/new?date=${day}`} className={`${button()} mt-6 w-full`}><Icon name="plus" size={20} /> Plan a shoot this day</Link>
        )}
      </section>
    </div>
  );
}
