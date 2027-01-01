"use client";

import Link from "next/link";
import { can } from "@/lib/schedule";
import { progress } from "@/lib/projects";
import { useApp } from "@/lib/store";
import { openTasks } from "@/lib/tasks";
import type { Project } from "@/lib/types";
import { Empty } from "../ui/empty";
import { Section } from "../ui/section";
import { chip } from "../ui/styles";
import { ProgressBar } from "./project-card";
import { TaskRows } from "./task-rows";

/** What a project delivers and how far it is, in short. */
export function ProjectSection({ project }: { project: Project }) {
  const { all, done, percent } = progress(project);
  return (
    <Section bare title="What we deliver" aside={all > 0 && <Link href={`/projects/${project.id}/board?view=list`} className={chip}>All tasks</Link>}>
      {all ? (
        <>
          <div className="mb-2 flex items-center gap-3 text-small text-mute"><span className="flex-1"><ProgressBar percent={percent} /></span>{done} of {all} finished</div>
          <div><TaskRows tasks={openTasks([project], () => true).slice(0, 6)} named={false} /></div>
        </>
      ) : <NoTasks project={project} />}
    </Section>
  );
}

export function NoTasks({ project }: { project: Project }) {
  const { me } = useApp();
  return <Empty>{can(me, "tasks", project.space) && !project.archived ? "Nothing yet. Add a task for each thing to deliver." : "Nothing yet. The project manager adds it."}</Empty>;
}
