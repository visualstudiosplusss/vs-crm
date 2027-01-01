import Link from "next/link";
import { groupOf, progress, sharedSteps, stepName } from "@/lib/projects";
import { isCrew, isOn, statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isDone, isLate, stageLook } from "@/lib/tasks";
import type { KnownStep, Project } from "@/lib/types";
import { ProgressBar } from "../project/project-card";
import { Section } from "../ui/section";
import { chip } from "../ui/styles";
import { ShareBar, Workload, type Share } from "./shares";

/** One large number, what else matters beside it, and how the rest is split. */
function Numbers({ title, aside, count, of, children, shares }: { title: string; aside?: React.ReactNode; count: number; of: string; children?: React.ReactNode; shares: Share[] }) {
  return (
    <Section title={title} aside={aside}>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <p><span className="text-title">{count}</span> <span className="text-mute">{of}</span></p>
        {children && <p className="flex flex-wrap gap-2 text-small font-medium">{children}</p>}
      </div>
      <ShareBar shares={shares} />
    </Section>
  );
}

const Late = ({ href, children }: { href: string; children: React.ReactNode }) => <Link href={href} className="rounded-full bg-red px-3 py-1 text-white hover:underline">{children} late</Link>;
const LOOK: Record<KnownStep | "published", string> = { proposal: "bg-edge", approval: "bg-amber-deep", shooting: "bg-blue-deep", editing: "bg-violet-deep", published: "bg-green-deep" };

/** For those who manage: how far all projects are, those of one space, or the tasks of one project. */
export function ProjectNumbers({ one, space, aside }: { one?: Project; space?: string; aside?: React.ReactNode }) {
  const { projects: every, today } = useApp();
  const projects = every.filter((p) => !space || p.space === space);
  const scope = one ? [one] : projects;
  const all = scope.reduce((sum, p) => sum + p.tasks.length, 0), done = scope.reduce((sum, p) => sum + progress(p).done, 0);
  const late = scope.reduce((sum, p) => sum + p.tasks.filter((task) => isLate(p, task, today)).length, 0);
  return (
    <Numbers title={one ? "Where the tasks are" : "Where the projects are"} aside={aside} count={one ? all - done : projects.filter((p) => p.step !== "published").length} of={one ? "tasks to finish" : "open projects"}
      shares={one ? one.stages.map((stage) => ({ label: stage.name, value: one.tasks.filter((task) => task.stage === stage.id).length, look: stageLook(one.stages, stage.id).tone }))
        : sharedSteps(projects).map(({ step, name }) => ({ label: name, value: projects.filter((p) => groupOf(p.step) === step).length, look: LOOK[step] }))}>
      {all > 0 && <span className="rounded-full bg-green px-3 py-1">{done} of {all} tasks finished</span>}
      {late > 0 && <Late href={one ? `/projects/${one.id}/board?view=list` : space ? "#tasks" : "/team"}>{late}</Late>}
    </Numbers>
  );
}

/** For those who manage: who has how much to do. */
export function PeopleNumbers({ one, space, most }: { one?: Project; space?: string; most: number }) {
  const { users, projects: every, today } = useApp();
  const projects = every.filter((p) => !space || p.space === space);
  const people = users.map((user) => {
    const own = (one ? [one] : projects).flatMap((p) => p.tasks.filter((task) => task.assignee === user.id && !isDone(p, task)).map((task) => isLate(p, task, today)));
    return { user, open: own.length, late: own.filter(Boolean).length };
  }).filter((person) => person.open).sort((a, b) => b.open - a.open);
  return <Section title="Open tasks per person" aside={people.length > most && <Link href="/team" className={chip}>All {people.length}</Link>}>{people.length ? <Workload people={people.slice(0, most)} /> : <p className="text-mute">Nobody has open tasks.</p>}</Section>;
}

/** For everybody else: only their own tasks, shoots and projects. */
export function OwnNumbers() {
  const { me, projects, shoots, films, today } = useApp();
  const tasks = projects.flatMap((project) => project.tasks.filter((task) => task.assignee === me.id).map((task) => ({ project, task, tone: stageLook(project.stages, task.stage).tone })));
  const open = tasks.filter(({ project, task }) => !isDone(project, task));
  const late = open.filter(({ project, task }) => isLate(project, task, today)).length;
  const states = shoots.filter((shoot) => isOn(shoot, me.id)).map((shoot) => statusOf(shoot, today));
  const ahead = states.filter((state) => state === "upcoming" || state === "between").length, live = states.filter((state) => state === "live").length;
  const own = projects.filter((project) => project.step !== "published" && (project.creative === me.id || project.tasks.some((task) => task.assignee === me.id) || shoots.some((shoot) => shoot.project === project.id && isOn(shoot, me.id))));
  const crew = states.length > 0 || (films && isCrew(me));
  const inTone = (tone: string) => tasks.filter((task) => task.tone === tone).length;
  return (
    <>
      {(tasks.length > 0 || !crew) && (
        <Numbers title="How your tasks stand" count={open.length} of={open.length === 1 ? "open task" : "open tasks"}
          shares={[{ label: "To do", value: inTone("bg-edge"), look: "bg-edge" }, { label: "Under way", value: inTone("bg-blue-deep"), look: "bg-blue-deep" }, { label: "With the client", value: inTone("bg-amber-deep"), look: "bg-amber-deep" }, { label: "Finished", value: inTone("bg-green-deep"), look: "bg-green-deep" }]}>
          {late > 0 && <Late href="#tasks">{late}</Late>}
        </Numbers>
      )}
      {crew && (
        <Numbers title="How your shoots stand" count={ahead + live} of={ahead + live === 1 ? "shoot to go" : "shoots to go"}
          shares={[{ label: "Coming up", value: ahead, look: "bg-blue-deep" }, { label: "Live", value: live, look: "bg-green-deep" }, { label: "Done", value: states.filter((state) => state === "done" || state === "unlogged").length, look: "bg-edge" }]} />
      )}
      <Section title="Your projects" count={own.length} aside={own.length > 3 && <Link href="/projects" className={chip}>All</Link>}>
        {own.length ? (
          <ul className="grid gap-2">
            {own.slice(0, 3).map((project) => {
              const mine = project.tasks.filter((task) => task.assignee === me.id), done = mine.filter((task) => isDone(project, task)).length;
              return (
                <li key={project.id}>
                  <Link href={`/projects/${project.id}`} className="group block">
                    <span className="flex min-h-7 items-center justify-between gap-3 text-small"><span className="truncate font-extrabold group-hover:underline">{project.name}</span><span className="shrink-0 text-mute">{mine.length ? `${done} of ${mine.length} done` : stepName(project, project.step)}</span></span>
                    {mine.length > 0 && <ProgressBar percent={(done / mine.length) * 100} />}
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : <p className="text-mute">You are not on a project yet.</p>}
      </Section>
    </>
  );
}
