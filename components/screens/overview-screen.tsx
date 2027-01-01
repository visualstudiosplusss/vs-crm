"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { groupOf, sharedSteps, stepName } from "@/lib/projects";
import { can } from "@/lib/schedule";
import type { Activity } from "@/lib/server/activity";
import { useApp } from "@/lib/store";
import { stageLook } from "@/lib/tasks";
import type { Day, Project, Shoot } from "@/lib/types";
import { ActivityFeed } from "../home/activity-feed";
import { PeopleNumbers, ProjectNumbers } from "../overview/numbers";
import { SpanChart, type Bar } from "../overview/span-chart";
import { Empty } from "../ui/empty";
import { Mark } from "../ui/mark";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { chip, field, frame } from "../ui/styles";

/** The first and last day anything is planned for a project, if there is one. */
function spanOf(project: Project, shoots: Shoot[]): [Day, Day] | undefined {
  const own = shoots.filter((shoot) => shoot.project === project.id);
  const days = [...own.flatMap((shoot) => [shoot.date, shoot.endDate]), ...project.tasks.flatMap((task) => [task.start, task.due])].filter((day) => day !== undefined).sort();
  return days.length ? [days[0], days.at(-1)!] : undefined;
}

/** Progress, plans and recent changes, for all projects together or for one. */
export function OverviewScreen({ project, activity }: { project?: string; activity: Promise<Activity[]> }) {
  const { me, users, projects, shoots, today } = useApp();
  const router = useRouter();
  if (!can(me, "see")) return <Section title="Project timeline"><Empty href="/" action="Home">Your role only shows your own work.</Empty></Section>;

  const one = projects.find((p) => p.id === project);
  const open = projects.filter((p) => p.step !== "published");

  const bars: Bar[] = one
    ? [
      ...shoots.filter((shoot) => shoot.project === one.id).map((shoot) => ({ id: shoot.id, name: `Shoot: ${shoot.name}`, note: "Shoot", href: `/shoots/${shoot.id}`, from: shoot.date, to: shoot.endDate, look: "bg-pink", people: [] })),
      ...one.tasks.flatMap((task) => {
        const from = task.start ?? task.due, to = task.due ?? task.start;
        if (!from || !to) return [];
        const look = stageLook(one.stages, task.stage).bar;
        return [{ id: task.id, name: task.title, note: one.stages.find((stage) => stage.id === task.stage)?.name ?? "", href: `/projects/${one.id}/board?task=${task.id}`, from, to, look, people: users.filter((user) => user.id === task.assignee) }];
      }),
    ]
    : open.flatMap((p) => {
      const span = spanOf(p, shoots);
      const look = p.step === "proposal" || p.step === "approval" ? "bg-well" : "bg-blue";
      return span ? [{ id: p.id, name: p.name, note: stepName(p, p.step), href: `/overview?project=${p.id}`, from: span[0], to: span[1], look, people: users.filter((user) => p.tasks.some((task) => task.assignee === user.id)) }] : [];
    });

  return (
    <div className={`${frame} lg:[&>header]:pt-1 lg:[&>header]:pb-4`}>
      <PageHeader title={one ? one.name : "Project timeline"} sub={one ? one.client : <>{sharedSteps(projects).filter(({ step }) => step === "shooting" || step === "editing").map(({ step, name }, i) => <span key={step}>{i > 0 && " and "}<Mark tint={step === "shooting" ? "blue" : "violet"}>{projects.filter((p) => groupOf(p.step) === step).length} {name.toLowerCase()}</Mark></span>)} right now</>}>
        <label className="block w-full sm:w-64">
          <span className="mb-2 block text-small font-medium">Project</span>
          <select value={one?.id ?? ""} onChange={(e) => router.replace(e.target.value ? `/overview?project=${e.target.value}` : "/overview")} className={field}>
            <option value="">All projects</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 *:min-w-0 lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-[auto_minmax(0,1fr)]">
        <div className="lg:col-span-2"><ProjectNumbers one={one} aside={one && <Link href={`/projects/${one.id}`} className={chip}>Open project</Link>} /></div>
        <PeopleNumbers one={one} most={4} />
        <div className="lg:col-span-2 lg:min-h-0"><SpanChart key={project} bars={bars} today={today} /></div>
        <ActivityFeed activity={activity} />
      </div>
    </div>
  );
}
