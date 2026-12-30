"use client";

import { canManage } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { isDone, openTasks } from "@/lib/tasks";
import type { Shoot } from "@/lib/types";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { button } from "../ui/styles";
import { TaskRows } from "./task-rows";

/** The work after the shoot, in short, on the shoot's own page. */
export function ProjectSection({ shoot }: { shoot: Shoot }) {
  const { tasks } = shoot;
  const done = tasks.filter((task) => isDone(shoot, task)).length;
  return (
    <Section title="Project board" className="lg:col-span-2 xl:col-span-3" aside={<IconButton icon="board" label="Open the board" href={`/shoots/${shoot.id}/board`} />}>
      {tasks.length ? (
        <>
          <p className="mb-2 text-small">{done} of {tasks.length} tasks done</p>
          <div className="h-2 overflow-hidden rounded-full bg-ground"><div className="h-full rounded-full bg-green" style={{ width: `${(done / tasks.length) * 100}%` }} /></div>
          <div className="mt-2"><TaskRows tasks={openTasks([shoot], () => true).slice(0, 3)} project={false} /></div>
        </>
      ) : <NoTasks shoot={shoot} />}
    </Section>
  );
}

export function NoTasks({ shoot }: { shoot: Shoot }) {
  const { me } = useApp();
  if (!canManage(me) || shoot.archived) return <Empty>No tasks yet. The project manager adds them.</Empty>;
  return (
    <div className="py-4">
      <p className="text-mute">The usual to-do list is added when the last shoot day ends. You can also start now.</p>
      <button onClick={() => tap({ do: "addSteps", id: shoot.id })} className={`${button("line")} mt-4`}>Add the usual steps</button>
    </div>
  );
}
