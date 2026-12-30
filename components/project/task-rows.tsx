"use client";

import Link from "next/link";
import { useApp } from "@/lib/store";
import type { ProjectTask } from "@/lib/tasks";
import { Avatar } from "../ui/avatar";
import { list } from "../ui/styles";
import { Deadline, PriorityPill, StageName } from "./task-labels";

/** Tasks from any project. Each opens on its project's board. */
export function TaskRows({ tasks, project = true }: { tasks: ProjectTask[]; project?: boolean }) {
  const { users, today } = useApp();
  return (
    <ul className={list}>
      {tasks.map(({ shoot, task }) => {
        const who = users.find((user) => user.id === task.assignee);
        return (
          <li key={task.id}>
            <Link href={`/shoots/${shoot.id}/board?${project ? "" : "view=list&"}task=${task.id}`} className="group flex items-center gap-4 py-4">
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words underline-offset-4 group-hover:underline">{task.title}</span>
                {project && <span className="block truncate text-small text-mute">{shoot.name}</span>}
                <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-small"><StageName shoot={shoot} task={task} />{task.priority && <PriorityPill priority={task.priority} />}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-2 text-small"><Deadline shoot={shoot} task={task} today={today} />{who && <Avatar user={who} size={28} />}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
