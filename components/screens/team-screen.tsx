"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, canManage, titleOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isLate, openTasks, shortDay, stageLook, type ProjectTask } from "@/lib/tasks";
import type { Day, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";

type Show = "all" | "week" | "late";

/** Who has which tasks, over all projects. One column per person. */
export function TeamScreen() {
  const { me, users, shoots, today } = useApp();
  const [show, setShow] = useState<Show>("all");
  if (!canManage(me)) return <Section title="Team tasks"><Empty href="/" action="Home">Only project managers and admins see everyone&apos;s tasks.</Empty></Section>;

  const all = openTasks(shoots, () => true);
  const week = all.filter(({ task }) => task.due && task.due >= today && task.due <= addDays(today, 6));
  const late = all.filter(({ shoot, task }) => isLate(shoot, task, today));
  const shown = { all, week, late }[show];
  const nobody = shown.filter(({ task }) => !task.assignee);
  const columns = users.map((user) => ({ user, tasks: shown.filter(({ task }) => task.assignee === user.id) }))
    .filter(({ tasks }) => tasks.length).sort((a, b) => b.tasks.length - a.tasks.length);
  const people = new Set(all.map(({ task }) => task.assignee).filter(Boolean)).size;

  return (
    <>
      <PageHeader title="Team tasks" sub="All projects">
        <dl className="mt-6 grid grid-cols-3 gap-4 lg:mt-0">
          {[["Open tasks", all.length], ["Late", late.length], ["People", people]].map(([label, count]) => (
            <div key={label} className="flex flex-col-reverse"><dt className="text-small">{label}</dt><dd className="text-title">{count}</dd></div>
          ))}
        </dl>
      </PageHeader>
      <div className="mb-4 rounded-full bg-white p-1 lg:max-w-md">
        <Segmented label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All open" }, { value: "week", label: `This week ${week.length}` }, { value: "late", label: `Late ${late.length}` }]} />
      </div>
      {shown.length ? (
        <div className="-mx-2 flex snap-x snap-mandatory scroll-px-2 items-start gap-2 overflow-x-auto overscroll-x-contain px-2 pb-4 lg:-mx-4 lg:snap-none lg:gap-4 lg:px-4">
          {nobody.length > 0 && <Person tasks={nobody} today={today} />}
          {columns.map(({ user, tasks }) => <Person key={user.id} user={user} tasks={tasks} today={today} />)}
        </div>
      ) : <Section title={all.length ? "Nothing here" : "No open tasks"}><Empty href="/shoots" action="Open a project">{all.length ? "No tasks match this." : "Add tasks on a project's board and assign them to people."}</Empty></Section>}
    </>
  );
}

function Person({ user, tasks, today }: { user?: User; tasks: ProjectTask[]; today: Day }) {
  return (
    <div className="w-[80vw] shrink-0 snap-start sm:w-72">
      <div className="mb-2 flex min-h-14 items-center gap-2 rounded-block bg-white px-4 py-2">
        {user && <Avatar user={user} />}
        <h2 className="min-w-0 flex-1 truncate font-medium">{user?.name ?? "Nobody yet"}{user && <span className="block truncate text-tiny font-normal text-mute">{titleOf(user)}</span>}</h2>
        <span className="text-heading">{tasks.length}</span>
      </div>
      <ul className="grid gap-2">
        {tasks.map(({ shoot, task }) => {
          const at = shoot.stages.findIndex((stage) => stage.id === task.stage);
          const late = isLate(shoot, task, today);
          return (
            <li key={task.id}>
              <Link href={`/shoots/${shoot.id}/board?task=${task.id}`} className={`block rounded-block p-4 ${at > 0 ? stageLook(shoot.stages, task.stage).pill : "bg-white"}`}>
                <span className="block font-medium break-words">{task.title}</span>
                <span className="block truncate text-small opacity-80">{shoot.name}</span>
                {/* One part per stage, filled up to the one it is in. */}
                <span aria-hidden className="mt-4 flex gap-1">{shoot.stages.map((stage, i) => <span key={stage.id} className={`h-1 flex-1 rounded-full bg-current ${i <= at ? "" : "opacity-25"}`} />)}</span>
                <span className="mt-4 flex items-center justify-between gap-4 text-small">
                  <span className="truncate">{shoot.stages[at]?.name}</span>
                  <span className={`shrink-0 ${late ? "rounded-full bg-alert px-2 py-1 text-tiny font-medium text-white" : ""}`}>{late && "Late, "}{task.due ? (task.due === today ? "Due today" : shortDay(task.due)) : "No deadline"}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
