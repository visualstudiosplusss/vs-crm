"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { addDays, byDate, byWork, can, daysOf, does, formatDay, isDay, isOn, runsOn, titleOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { openTasks } from "@/lib/tasks";
import { DayKit } from "../calendar/day-kit";
import { EveryoneWork } from "../calendar/everyone-work";
import { PersonWork } from "../calendar/person-work";
import { MonthCard } from "../calendar/month-card";
import { DayLeave } from "../leave/day-leave";
import { TaskRows } from "../project/task-rows";
import { DayTimeline } from "../shoots/day-timeline";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Mark } from "../ui/mark";
import { PageHeader } from "../ui/page-header";
import { Segmented } from "../ui/segmented";
import { chip, field, pinned } from "../ui/styles";

const VIEWS = [
  { value: "people", label: "Everyone" },
  { value: "shoots", label: "Shoots" },
  { value: "kit", label: "Kit" },
] as const;
type View = (typeof VIEWS)[number]["value"];

/** Those who manage see everyone's work, or one person's. Everybody else sees their own. */
export function CalendarScreen() {
  const { me, users: all, everyone, projects, shoots, booked, leaves, films, now, today } = useApp();
  // A team without shoots plans with its own people, and what the others are booked for is not theirs to see.
  const users = films || me.role === "admin" ? all : all.filter((user) => user.spaces?.some((space) => me.spaces?.includes(space)));
  const params = useSearchParams();
  const manages = can(me, "see");
  const asked = params.get("date");
  const day = isDay(asked) ? asked : today;
  const person = manages ? users.find((user) => user.id === params.get("who")) : me;
  // Whoever packs the kit has to see what is still free.
  const picksKit = does(me, "camera") || shoots.some((shoot) => shoot.crew.camera === me.id);
  const views: { value: View; label: string }[] = !person ? VIEWS.filter((v) => films || v.value === "people") : !manages && films && picksKit ? [{ value: "shoots", label: "Your work" }, { value: "kit", label: "Kit" }] : [];
  const view = views.find((v) => v.value === params.get("view"))?.value ?? views[0]?.value ?? "shoots";
  const seen = person ? shoots.filter((shoot) => isOn(shoot, person.id)) : shoots;
  const current = leaves.filter((leave) => leave.status !== "declined"), away = person ? current.filter((leave) => leave.who === person.id) : current;
  const tasks = projects.flatMap((project) => project.tasks.filter((task) => !person || task.assignee === person.id).map((task) => ({ project, task })));
  const monthTasks = tasks.filter(({ task }) => task.due?.startsWith(day.slice(0, 7))).length;
  const monthShoots = seen.filter((s) => daysOf(s).some((d) => d.startsWith(day.slice(0, 7)))).length;
  const dayShoots = seen.filter((s) => runsOn(s, day)).sort(byDate);
  const due = person ? [] : openTasks(projects, (task) => task.due === day);

  // The day lives in the URL, so a link to it can be shared and Back works.
  const go = (date: string, next: View = view, who = manages ? person?.id : undefined) =>
    window.history.replaceState(null, "", `/calendar?date=${date}&view=${next}${who ? `&who=${who}` : ""}`);

  return (
    <>
      {/* First on the page, so it rests where it floats and never moves, however far down you were. Wide screens have room for it beside the title. */}
      {views.length > 1 && <div className={`${pinned} max-md:mb-3 xl:mb-0 xl:h-0 xl:before:hidden`}><div className="mx-auto w-full max-w-md"><Segmented label="Show" options={views} value={view} onChange={(next) => go(day, next)} /></div></div>}
      {/* Phones go straight to the month; the title is still read out there. */}
      <div className="max-md:sr-only"><PageHeader title={person ? (person.id === me.id ? "Your calendar" : person.name) : "Calendar"} sub={<>{films && <><Mark steady tint="pink">{monthShoots} {monthShoots === 1 ? "shoot" : "shoots"}</Mark> and </>}<Mark steady tint="amber">{monthTasks} {monthTasks === 1 ? "task" : "tasks"}</Mark> due this month</>} /></div>
      {manages && (
        <label className="mb-4 flex items-center gap-3 px-2 md:max-w-md md:px-0">
          <span className="shrink-0 text-small font-medium">Whose timeline</span>
          <select value={person?.id ?? ""} onChange={(e) => go(day, e.target.value ? "shoots" : "people", e.target.value)} className={field}>
            <option value="">Everyone</option>
            {[...users].sort(byWork).map((user) => <option key={user.id} value={user.id}>{user.name}, {titleOf(user).toLowerCase()}</option>)}
          </select>
        </label>
      )}
      <div className={`grid grid-cols-1 items-start gap-4 ${view === "people" ? "" : "xl:grid-cols-2"}`}>
        <MonthCard day={day} today={today} shoots={seen} tasks={person && tasks} leaves={away} onPick={(date) => go(date)} />

        {/* On desktop the month sets the height and a long day scrolls inside its card. */}
        <section className={`min-w-0 rounded-block pane px-4 pb-4 sm:px-6 sm:pb-6 ${view === "people" ? "-order-1" : "xl:h-0 xl:min-h-full xl:overflow-y-auto"}`}>
          {/* The day stays in sight while the rest scrolls, below the switch when the whole page does. */}
          <div className={`sticky z-5 ${views.length > 1 ? "top-15 md:top-17" : "top-0"} ${view === "people" ? "" : "xl:top-0"} -mx-4 rounded-t-block bg-white px-4 pt-4 pb-2 sm:-mx-6 sm:px-6 sm:pt-6`}>
            <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
              <h2 key={day} className="rise mr-auto text-heading max-md:w-full">{formatDay(day, { weekday: "long" })} <span className="text-mute">{formatDay(day, { day: "numeric", month: "long" })}</span></h2>
              {view === "people" && <span className="flex gap-1 max-md:hidden"><IconButton icon="left" label="Week before" onClick={() => go(addDays(day, -7))} /><IconButton icon="right" label="Week after" onClick={() => go(addDays(day, 7))} /></span>}
              <Link href="/leave" className={chip}>Leave</Link>
              {/* Past days keep its place, so the buttons beside it do not move. */}
              {films && can(me, "shoots") && <Link href={`/shoots/new?date=${day}`} className={`${chip} gap-2 ${day < today ? "invisible" : ""}`}><Icon name="plus" size={16} /> Plan a shoot</Link>}
            </div>
          </div>
          <div key={`${day}${view}${person?.id}`} className="rise pt-2">
          {/* With everyone in view their rows show it. */}
          {view !== "people" && <DayLeave day={day} leaves={away} users={users} />}
          {view === "shoots" && person && <PersonWork day={day} shoots={seen} tasks={tasks} leaves={away} onPick={(date) => go(date)} />}
          {view === "shoots" && !person && (dayShoots.length ? <DayTimeline date={day} shoots={dayShoots} users={everyone} now={now} /> : <Empty>No shoots on this day.</Empty>)}
          {view === "shoots" && due.length > 0 && <div className="mt-6"><h3 className="text-small text-mute">Due this day</h3><TaskRows tasks={due} /></div>}
          {view === "people" && <EveryoneWork day={day} users={users} shoots={films ? booked : []} tasks={tasks} leaves={current} onPick={(date) => go(date)} onPerson={(id) => go(day, "shoots", id)} />}
          {view === "kit" && <DayKit day={day} />}
          </div>
        </section>
      </div>
    </>
  );
}
