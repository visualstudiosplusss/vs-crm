"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, canManage, titleOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isLate, openTasks, stageLook, type ProjectTask } from "@/lib/tasks";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Empty } from "../ui/empty";
import { DueField } from "../project/task-fields";
import { PriorityPill } from "../project/task-labels";
import { Mark } from "../ui/mark";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";
import { chip } from "../ui/styles";

type Show = "all" | "week" | "late";

/** Who has which tasks, over all projects. One column per person. */
export function TeamScreen() {
  const { me, users, projects, today } = useApp();
  const [show, setShow] = useState<Show>("all");
  if (!canManage(me)) return <Section title="Team tasks"><Empty href="/" action="Home">Only project managers and admins see everyone&apos;s tasks.</Empty></Section>;

  const all = openTasks(projects, () => true);
  const week = all.filter(({ task }) => task.due && task.due >= today && task.due <= addDays(today, 6));
  const late = all.filter(({ project, task }) => isLate(project, task, today));
  const shown = { all, week, late }[show];
  const nobody = shown.filter(({ task }) => !task.assignee);
  const columns = users.map((user) => ({ user, tasks: shown.filter(({ task }) => task.assignee === user.id) }))
    .filter(({ tasks }) => tasks.length).sort((a, b) => b.tasks.length - a.tasks.length);
  const people = new Set(all.map(({ task }) => task.assignee).filter(Boolean)).size;

  return (
    <>
      <PageHeader title="Team tasks" sub={<><Mark tint="blue">{all.length} open</Mark>, <Mark tint={late.length ? "red" : "green"}>{late.length || "none"} late</Mark> and <Mark tint="violet">{people} {people === 1 ? "person" : "people"}</Mark> working on them</>} />
      <div className="mb-4 lg:max-w-md">
        <Segmented label="Show" value={show} onChange={setShow} options={[{ value: "all", label: "All open" }, { value: "week", label: `This week ${week.length}` }, { value: "late", label: `Late ${late.length}` }]} />
      </div>
      {shown.length ? (
        <div className="relative -mx-2 flex snap-x snap-mandatory scroll-px-2 items-start gap-2 overflow-x-auto overscroll-x-contain px-2 pb-4 md:-mx-5 md:snap-none md:gap-3 md:px-5">
          {nobody.length > 0 && <Person tasks={nobody} />}
          {columns.map(({ user, tasks }) => <Person key={user.id} user={user} tasks={tasks} />)}
        </div>
      ) : <Section title={all.length ? "Nothing here" : "No open tasks"}><Empty href="/projects" action="Open a project">{all.length ? "No tasks match this." : "Add tasks on a project's board and assign them to people."}</Empty></Section>}
    </>
  );
}

function Person({ user, tasks }: { user?: User; tasks: ProjectTask[] }) {
  return (
    <div className="w-[80vw] shrink-0 snap-start rounded-block bg-ground p-2 sm:w-72">
      <div className="mb-2 flex min-h-14 items-center gap-3 px-2">
        {user && <Avatar user={user} />}
        <h2 className="min-w-0 flex-1 truncate font-medium">{user?.name ?? "Nobody yet"}{user && <span className="block truncate text-tiny font-normal text-mute">{titleOf(user)}</span>}</h2>
        {user && <Link href={`/calendar?who=${user.id}`} aria-label={`Timeline of ${user.name}`} className={chip}>Timeline</Link>}
      </div>
      <ul className="grid gap-2">
        {tasks.map(({ project, task }) => {
          const at = project.stages.findIndex((stage) => stage.id === task.stage);
          return (
            <li key={task.id} className="relative rounded-2xl bg-white p-4 transition-shadow lg:hover:shadow-[0_4px_16px_rgb(29_29_31/0.12)]">
                <span className="mb-3 flex items-center justify-between gap-2"><span className={`truncate rounded-full px-2 py-1 text-tiny font-medium ${at > 0 ? stageLook(project.stages, task.stage).pill : "bg-ground"}`}>{project.stages[at]?.name}</span>{task.priority && <PriorityPill priority={task.priority} />}</span>
                {/* The link covers the card, and the due date lies above it. */}
                <Link href={`/projects/${project.id}/board?task=${task.id}`} className="block text-lead font-medium break-words after:absolute after:inset-0">{task.title}</Link>
                <span className="block truncate text-small text-mute">{project.name}</span>
                {/* One part per stage, filled up to the one it is in. */}
                <span aria-hidden className="mt-4 flex gap-1">{project.stages.map((stage, i) => <span key={stage.id} className={`h-1 flex-1 rounded-full bg-current ${i <= at ? "" : "opacity-25"}`} />)}</span>
                <span className="-mx-2 mt-2 -mb-2 flex"><DueField project={project} task={task} /></span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
