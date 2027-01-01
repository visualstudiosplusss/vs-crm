"use client";

import Link from "next/link";
import { useState } from "react";
import { progress } from "@/lib/projects";
import { byDate, can } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isDone, isLate, openTasks } from "@/lib/tasks";
import type { Project } from "@/lib/types";
import { leadsOf } from "../account/space-members";
import { PeopleNumbers, ProjectNumbers } from "../overview/numbers";
import { ProjectCard } from "../project/project-card";
import { SpaceDialog } from "../project/space-dialog";
import { TaskForm } from "../project/task-form";
import { TaskRows, TasksByDate } from "../project/task-rows";
import { ShootRows } from "../shoots/shoot-rows";
import { AddButton } from "../ui/add-button";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Labelled } from "../ui/labelled";
import { Mark } from "../ui/mark";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";
import { button, chip, field } from "../ui/styles";

const MOST = 30;

/** One space: how far it is, its tasks, its projects and what is being shot. Those who manage it add to it here. */
export function SpaceScreen({ id }: { id: string }) {
  const { me, users, everyone, spaces, projects, shoots, today } = useApp();
  const [show, setShow] = useState<"open" | "late" | "done">("open");
  const [all, setAll] = useState(false);
  const [editing, setEditing] = useState(false);
  const space = spaces.find((s) => s.id === id);
  if (!space) return <Section title="Space not found"><Empty href="/projects" action="Projects">It was removed, or you are not in it.</Empty></Section>;

  const inside = projects.filter((project) => project.space === id);
  const sees = can(me, "see", id), plans = can(me, "tasks", id), starts = can(me, "projects", id), books = can(me, "shoots", id);
  // Like everywhere else, those who do not manage get their own tasks.
  const keep = (who?: string) => sees || plans || who === me.id;
  const open = openTasks(inside, (task) => keep(task.assignee));
  const late = open.filter(({ project, task }) => isLate(project, task, today));
  const done = inside.flatMap((project) => project.tasks.filter((task) => keep(task.assignee) && isDone(project, task)).map((task) => ({ project, task })));
  const list = { open, late, done }[show], shown = all ? list : list.slice(0, MOST);

  const total = inside.reduce((sum, project) => sum + project.tasks.length, 0), finished = inside.reduce((sum, project) => sum + progress(project).done, 0);
  const behind = inside.reduce((sum, project) => sum + project.tasks.filter((task) => isLate(project, task, today)).length, 0);
  const leads = leadsOf(users, id), running = inside.filter((project) => project.step !== "published");
  const films = running.some((project) => project.steps.includes("shooting"));
  const ahead = shoots.filter((shoot) => shoot.space === id && shoot.endDate >= today).sort(byDate);

  return (
    <>
      <PageHeader title={space.name} action={starts && <IconButton icon="more" label={`Edit space ${space.name}`} onClick={() => setEditing(true)} />}
        sub={<>
          {total > 0 ? <><Mark tint="green">{finished} of {total}</Mark> tasks finished{behind > 0 && <>, <Mark tint="red">{behind} late</Mark></>}. </> : "No tasks yet. "}
          {leads.length ? `Managed by ${new Intl.ListFormat("en-GB").format(leads.map((user) => user.name))}.` : "No project manager yet."}
        </>} />
      <div className="grid grid-cols-1 items-start gap-4 *:min-w-0 lg:grid-cols-[3fr_2fr]">
        <div id="tasks" className="scroll-mt-20">
          <Section title={sees || plans ? "Tasks" : "Your tasks"} count={open.length}
            aside={plans && running.length > 0 && <AddButton label="Add task" title="New task">{(close) => <NewTask projects={running} onDone={close} />}</AddButton>}>
            <div className="mb-4">
              <Segmented label="Show" value={show} onChange={(value) => { setShow(value); setAll(false); }} options={[{ value: "open", label: "Open" }, { value: "late", label: "Late" }, { value: "done", label: "Finished" }]} />
            </div>
            {!list.length ? <Empty>{show === "late" ? "Nothing is late." : show === "done" ? "Nothing is finished yet." : !running.length ? "Tasks belong to a project, so start with a project." : "No open tasks."}</Empty>
              : show === "open" ? <TasksByDate tasks={shown} /> : <TaskRows tasks={shown} />}
            {shown.length < list.length && <button type="button" onClick={() => setAll(true)} className={`${button("line")} mt-4 w-full`}>Show all {list.length}</button>}
          </Section>
        </div>
        <div className="grid grid-cols-1 gap-4 *:min-w-0">
          {sees && inside.length > 0 && <ProjectNumbers space={id} />}
          {sees && open.length > 0 && <PeopleNumbers space={id} most={6} />}
          {(ahead.length > 0 || (books && films)) && (
            <Section title="Coming shoots" count={ahead.length} aside={books && films && <Link href="/shoots/new" className={`${chip} gap-1.5`}><Icon name="plus" size={16} /> New shoot</Link>}>
              {ahead.length ? <ShootRows shoots={ahead.slice(0, 5)} /> : <Empty>Nothing is booked yet.</Empty>}
            </Section>
          )}
        </div>
      </div>
      <section aria-label="Projects" className="mt-8">
        <div className="mb-3 flex min-h-11 items-center justify-between gap-2 px-2 lg:px-0">
          <h2 className="text-heading">Projects <span className="text-mute">({inside.length})</span></h2>
          {starts && <Link href={`/projects/new?space=${id}`} className={`${chip} gap-1.5`}><Icon name="plus" size={16} /> New project</Link>}
        </div>
        {inside.length ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{inside.map((project) => <ProjectCard key={project.id} project={project} users={everyone} href={`/projects/${project.id}`} />)}</ul>
          : <p className="rounded-block pane p-4 text-mute sm:px-6">No projects here yet.</p>}
      </section>
      {editing && <SpaceDialog space={space} onClose={() => setEditing(false)} />}
    </>
  );
}

/** A task needs a project, so that comes first. */
function NewTask({ projects, onDone }: { projects: Project[]; onDone: () => void }) {
  const [id, setId] = useState(projects[0].id);
  const project = projects.find((p) => p.id === id) ?? projects[0];
  return (
    <div className="space-y-4">
      <Labelled label="Project">
        <select value={project.id} onChange={(e) => setId(e.target.value)} className={field}>
          {projects.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </Labelled>
      <TaskForm project={project} onDone={onDone} />
    </div>
  );
}
