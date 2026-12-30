"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, canManage, crewOf, formatDates, isOn, minutesBetween } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isDone, isLate, shortDay, spanOf, stageLook } from "@/lib/tasks";
import type { Day, Project, Task, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";
import { paintOf, TimeChart, type TimeBar, type TimeRow } from "../ui/time-chart";
import { ProgressBar } from "./project-card";
import { PriorityPill, StageIcon } from "./task-labels";

const between = (from: Day, to: Day) => minutesBetween(`${from}T00:00`, `${to}T00:00`) / 1440;
const inDays = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
/** Days in view, on a desktop and on a phone. */
const ZOOM = { days: [21, 6], weeks: [70, 21] };

/** How a task stands against its dates, in words. */
function standing(project: Project, task: Task, today: Day): string {
  const span = spanOf(task);
  if (isDone(project, task)) return "Finished";
  if (!span) return "No dates yet";
  if (isLate(project, task, today)) return `${inDays(between(span[1], today))} late`;
  if (task.due === today) return "Due today";
  if (span[0] > today) return `Starts in ${inDays(between(today, span[0]))}`;
  return task.due ? `${inDays(between(today, task.due))} left` : "Started";
}

/** The project day by day: the shoots, then the tasks of each stage. */
export function Timeline({ project, onOpen }: { project: Project; onOpen: (taskId: string) => void }) {
  const { me, everyone: users, shoots, today } = useApp();
  const [zoom, setZoom] = useState<keyof typeof ZOOM>("days");
  const [from, setFrom] = useState(addDays(today, -2));
  // Everybody sees their own work, those who manage see all of it.
  const manages = canManage(me);
  const own = shoots.filter((shoot) => shoot.project === project.id && (manages || isOn(shoot, me.id)));
  const tasks = project.tasks.filter((task) => manages || task.assignee === me.id);

  if (!own.length && !tasks.length) return <Section title="Timeline"><Empty>{manages ? "Nothing planned yet." : "You have no shoots or tasks in this project."}</Empty></Section>;

  const groups = project.stages.map((stage) => ({
    stage, inside: tasks.filter((task) => task.stage === stage.id).sort((a, b) => (spanOf(a)?.[0] ?? "9").localeCompare(spanOf(b)?.[0] ?? "9")),
  })).filter(({ inside }) => inside.length);
  const late = tasks.filter((task) => isLate(project, task, today)).length;
  const done = tasks.filter((task) => isDone(project, task)).length;
  const [days, phoneDays] = ZOOM[zoom];

  const rows: TimeRow[] = [], bars: TimeBar[] = [];
  const heading = (id: string, icon: React.ReactNode, name: string, count: number) => rows.push({ id, heading: true, label: <h3 className="flex h-9 items-center gap-2 px-1 text-small font-extrabold">{icon}{name} <span className="font-medium text-mute">({count})</span></h3> });
  if (own.length) heading("shoots", <Icon name="camera" size={16} />, "Shoots", own.length);
  for (const shoot of own) {
    rows.push({ id: shoot.id, label: <Side><Link href={`/shoots/${shoot.id}`} className="block truncate font-medium hover:underline">{shoot.name}</Link><Facts who={crewOf(shoot, users)[0]}>{shoot.call} to {shoot.wrap}</Facts></Side> });
    bars.push({ id: shoot.id, row: shoot.id, from: shoot.date, to: addDays(shoot.endDate, 1), name: shoot.name, note: `${formatDates(shoot, { day: "numeric", month: "short" })}, ${shoot.location}`, paint: paintOf("bg-pink"), href: `/shoots/${shoot.id}` });
  }
  for (const { stage, inside } of groups) {
    heading(stage.id, <StageIcon project={project} stage={stage.id} />, stage.name, inside.length);
    for (const task of inside) {
      const span = spanOf(task), isPast = isLate(project, task, today);
      const ticked = task.todos.filter((todo) => todo.done).length, state = standing(project, task, today);
      rows.push({ id: task.id, label: (
        <Side>
          <span className="flex items-center gap-2">
            <button type="button" onClick={() => onOpen(task.id)} className="min-w-0 truncate text-left font-medium hover:underline">{task.title}</button>
            {task.priority && <span className="max-md:hidden"><PriorityPill priority={task.priority} /></span>}
          </span>
          <Facts who={users.find((user) => user.id === task.assignee)}><span className={isPast ? "font-medium text-red" : ""}>{state}{!span && (manages ? ", open it to set them" : ", the project manager sets them")}</span></Facts>
        </Side>
      ) });
      if (!span) continue;
      const planned = between(span[0], span[1]) + 1, late = isPast ? between(span[1], today) : 0;
      // From top to bottom: the to-dos done as a line, the planned days, and stripes for the days it is late.
      const paint = [
        task.todos.length > 0 && `linear-gradient(var(--color-ink), var(--color-ink)) 0 100% / ${(ticked / task.todos.length) * (planned / (planned + late)) * 100}% 4px no-repeat`,
        `linear-gradient(${paintOf(stageLook(project.stages, stage.id).bar)}, ${paintOf(stageLook(project.stages, stage.id).bar)}) 0 0 / ${(planned / (planned + late)) * 100}% 100% no-repeat`,
        late > 0 && "repeating-linear-gradient(135deg, var(--color-red) 0 3px, var(--color-red-soft) 3px 8px)",
      ].filter(Boolean).join(", ");
      bars.push({ id: task.id, row: task.id, from: span[0], to: addDays(span[1], late + 1), name: task.title, paint, onOpen: () => onOpen(task.id),
        note: [span[0] === span[1] ? shortDay(span[0]) : `${shortDay(span[0])} to ${shortDay(span[1])}, ${inDays(planned)}`, task.todos.length > 0 && `${ticked} of ${task.todos.length} to-dos`].filter(Boolean).join(", ") });
    }
  }

  return (
    <section className="rounded-block pane p-4 sm:p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4 sm:gap-6">
        <div className="min-w-0">
          <h2 className="text-heading">{manages ? "Timeline" : "Your timeline"}</h2>
          <div className="mt-1 flex items-center gap-3 text-small text-mute sm:mt-2">
            {tasks.length > 0 && <span className="w-20 max-sm:hidden"><ProgressBar percent={(done / tasks.length) * 100} /></span>}
            <span>{done} of {tasks.length} <span className="max-sm:hidden">tasks finished</span><span className="sm:hidden">done</span>{late > 0 && <>, <span className="font-medium text-red">{late} late</span></>}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button type="button" onClick={() => setFrom(addDays(today, -2))} className="glass flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full text-small font-medium sm:px-4 transition-[scale] duration-500 ease-spring active:scale-95"><Icon name="calendar" size={16} /><span className="max-sm:sr-only">Today</span></button>
          <IconButton icon="left" label="Earlier" onClick={() => setFrom(addDays(from, -Math.round(days / 3)))} />
          <IconButton icon="right" label="Later" onClick={() => setFrom(addDays(from, Math.round(days / 3)))} />
          <div className="w-34 sm:w-44"><Segmented label="Zoom" value={zoom} onChange={setZoom} options={[{ value: "days", label: "Days" }, { value: "weeks", label: "Weeks" }]} /></div>
        </div>
      </div>
      <TimeChart label="Timeline" moves rows={rows} bars={bars} from={from} days={days} phoneDays={phoneDays} />
      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-tiny text-mute">
        {[["bg-pink", "Shoot"], ["bg-well", "To do"], ["bg-blue", "Under way"], ["bg-amber", "With the client"], ["bg-green", "Finished"], ["late-stripes", "Late"]].map(([look, label]) => <span key={label} className="flex items-center gap-2"><span className={`h-3 w-5 rounded ${look}`} />{label}</span>)}
        <span className="flex items-center gap-2"><span className="h-3 w-0.5 bg-ink" />Today</span>
      </p>
    </section>
  );
}

const Side = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-13 w-32 flex-col justify-center py-1 pr-2 pl-1 text-small md:w-52 xl:w-72">{children}</div>;

const Facts = ({ who, children }: { who?: User; children: React.ReactNode }) => (
  <span className="mt-1 flex items-center gap-2 text-tiny text-mute">{who && <Avatar user={who} size={20} />}<span className="truncate">{who && <span className="max-xl:hidden">{who.name}, </span>}{children}</span></span>
);
