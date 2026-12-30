"use client";

import Link from "next/link";
import { addDays, minutesBetween } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isDone, isLate, isPressing, shortDay, stageLook, type ProjectTask } from "@/lib/tasks";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { PRIORITY, StageIcon } from "./task-labels";

const TAG = "inline-flex min-h-6 items-center rounded-md px-1.5 text-tiny font-medium";

/** Tasks from any project, a white card each: a ring in the colour of the stage, the name, the project, then what matters as small tags. */
export function TaskRows({ tasks, named = true }: { tasks: ProjectTask[]; /** Off inside a project, where its name says nothing new. */ named?: boolean }) {
  const { me, everyone: users, today } = useApp();
  // Your own face on every line says nothing.
  const mine = tasks.every(({ task }) => task.assignee === me.id);
  return (
    <ul className="grid grid-cols-1 gap-2.5">
      {tasks.map(({ project, task }) => {
        const who = users.find((user) => user.id === task.assignee);
        const stage = project.stages.find((s) => s.id === task.stage);
        const look = stageLook(project.stages, task.stage);
        const late = isLate(project, task, today);
        const behind = late ? minutesBetween(`${task.due}T00:00`, `${today}T00:00`) / 1440 : 0;
        return (
          <li key={task.id}>
            <Link href={`/projects/${project.id}/board?task=${task.id}`} className="flex items-center gap-3 rounded-xl border-[1.5px] border-line bg-white p-3.5 transition-colors hover:border-ink">
              <StageIcon project={project} stage={task.stage} size={22} />
              <span className="min-w-0 flex-1">
                <span className="block leading-tight font-semibold">{task.title}</span>
                {named && <span className="mt-0.5 block truncate text-small text-mute">{project.name}</span>}
                <span className="mt-2 flex flex-wrap gap-1.5">
                  <span className={`${TAG} ${late ? "bg-red-soft text-red-deep" : "bg-ground text-coal"}`}>{!task.due ? "No date" : task.due === today && !isDone(project, task) ? "Today" : shortDay(task.due)}{late && `, ${behind} ${behind === 1 ? "day" : "days"} late`}</span>
                  <span className={`${TAG} ${look.tag}`}>{stage?.name}</span>
                  {task.priority && task.priority !== "low" && <span className={`${TAG} ${task.priority === "urgent" ? "bg-red-soft text-red-deep" : "bg-peach/60 text-[#b84300]"}`}>{PRIORITY[task.priority].label}</span>}
                </span>
              </span>
              {!mine && (who ? <Avatar user={who} size={28} /> : <span title="Nobody yet" className="grid size-7 shrink-0 place-items-center rounded-full bg-well text-mute"><Icon name="person" size={14} /><span className="sr-only">Nobody yet</span></span>)}
              <span className="shrink-0 text-mute"><Icon name="next" size={14} /></span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** The groups in the order they are shown, each with its colour. */
const GROUPS = [
  ["High priority", "text-[#b84300]"], ["Late", "text-red"], ["Today", "text-[#8f5c00]"],
  ["Next 7 days", "text-[#1f5fe0]"], ["Later", "text-[#6d3fe0]"], ["No date", "text-mute"],
] as const;

/** The same rows in blocks, each under a heavy coloured heading and set in from it, so a heading is never taken for a task. */
export function TasksByDate({ tasks }: { tasks: ProjectTask[] }) {
  const { today } = useApp();
  const week = addDays(today, 6);
  const groups = Object.groupBy(tasks, ({ project, task }) =>
    isPressing(task) ? "High priority" : isLate(project, task, today) ? "Late" : task.due === today ? "Today" : !task.due ? "No date" : task.due <= week ? "Next 7 days" : "Later");
  return GROUPS.map(([name, look]) => groups[name] && (
    <div key={name} className="mt-4 first-of-type:mt-0">
      <h3 className={`flex min-h-10 items-center gap-2 text-lead font-extrabold ${look}`}>{name} ({groups[name].length})</h3>
      <div className="pl-4"><TaskRows tasks={groups[name]} /></div>
    </div>
  ));
}
