"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { byDate, canManage, daysOf, formatDay, isDay, runsOn } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { openTasks } from "@/lib/tasks";
import { DayKit } from "../calendar/day-kit";
import { DayPeople } from "../calendar/day-people";
import { MonthCard } from "../calendar/month-card";
import { TaskRows } from "../project/task-rows";
import { DayTimeline } from "../shoots/day-timeline";
import { Empty } from "../ui/empty";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { PageHeader } from "../ui/page-header";
import { Segmented } from "../ui/segmented";
import { button } from "../ui/styles";

const VIEWS = [
  { value: "shoots", label: "Shoots" },
  { value: "people", label: "People" },
  { value: "kit", label: "Kit" },
] as const;
type View = (typeof VIEWS)[number]["value"];

export function CalendarScreen() {
  const { me, users, shoots, now, today } = useApp();
  const params = useSearchParams();
  const manages = canManage(me);
  const asked = params.get("date");
  const day = isDay(asked) ? asked : today;
  const views = VIEWS.filter((v) => v.value !== "people" || manages);
  const view = views.find((v) => v.value === params.get("view"))?.value ?? "shoots";
  const monthShoots = shoots.filter((s) => daysOf(s).some((d) => d.startsWith(day.slice(0, 7)))).length;
  const dayShoots = shoots.filter((s) => runsOn(s, day)).sort(byDate);

  const due = openTasks(shoots, (task) => task.due === day);

  // The day lives in the URL, so a link to it can be shared and Back works.
  const go = (date: string, next: View = view) =>
    window.history.replaceState(null, "", `/calendar?date=${date}&view=${next}`);

  return (
    <>
      {/* Phones go straight to the month; the title is still read out there. */}
      <div className="max-lg:sr-only"><PageHeader title="Calendar" sub={`${monthShoots} ${monthShoots === 1 ? "shoot" : "shoots"} this month`} /></div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        <MonthCard day={day} today={today} shoots={shoots} onPick={go} />

        {/* On desktop the month sets the height and a long day scrolls inside its card. */}
        <section className="rounded-block bg-white p-4 sm:p-6 lg:h-0 lg:min-h-full lg:overflow-y-auto">
          <h2 key={day} className="rise text-title lg:pt-2">
            {formatDay(day, { weekday: "long" })}
            <span className="block opacity-45">{formatDay(day, { day: "numeric", month: "long" })}</span>
          </h2>
          <div className="my-6"><Segmented label="Show" options={views} value={view} onChange={(next) => go(day, next)} /></div>
          <div key={`${day}${view}`} className="rise">
          {view === "shoots" && (dayShoots.length ? <DayTimeline date={day} shoots={dayShoots} users={users} now={now} /> : <Empty>No shoots on this day. Everyone and all kit is free.</Empty>)}
          {view === "shoots" && due.length > 0 && <div className="mt-6"><h3 className="text-small text-mute">Due this day</h3><TaskRows tasks={due} /></div>}
          {view === "people" && <DayPeople users={users} shoots={shoots} day={day} />}
          {view === "kit" && <DayKit shoots={shoots} day={day} />}
          </div>
        </section>
      </div>
      {manages && day >= today && (
        <FloatingAction>
          <Link href={`/shoots/new?date=${day}`} className={`${button()} w-full`}><Icon name="plus" size={20} /> Plan a shoot this day</Link>
        </FloatingAction>
      )}
    </>
  );
}
