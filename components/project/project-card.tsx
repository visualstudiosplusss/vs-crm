import Link from "next/link";
import { groupOf, progress, stepName } from "@/lib/projects";
import { isOn } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { isDone, isLate, shortDay } from "@/lib/tasks";
import type { KnownStep, Project, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";

const LOOK: Record<KnownStep | "published", string> = { proposal: "bg-well", approval: "bg-amber", shooting: "bg-blue", editing: "bg-violet", published: "bg-green" };
const FOLDER: typeof LOOK = { proposal: "well", approval: "amber", shooting: "blue", editing: "violet", published: "green" };
const TAG = "inline-flex shrink-0 items-center rounded-full px-2 py-1 text-tiny font-medium";

export const StepPill = ({ project }: { project: Project }) => <span className={`${TAG} ${LOOK[groupOf(project.step)]}`}>{stepName(project, project.step)}</span>;

export const ProgressBar = ({ percent }: { percent: number }) => (
  <span className="block h-1.5 overflow-hidden rounded-full bg-well"><span className="block h-full rounded-full bg-ink" style={{ width: `${percent}%` }} /></span>
);

/** One project as a folder: its step on the tab, what it is, then in one sentence how far along and what comes next. */
export function ProjectCard({ project, users, href }: { project: Project; users: User[]; href: string }) {
  const { me, shoots, today } = useApp();
  const pinned = !!me.pins?.includes(project.id);
  const { all, done } = progress(project);
  const own = shoots.filter((shoot) => shoot.project === project.id);
  const team = users.filter((user) => project.creative === user.id || project.tasks.some((task) => task.assignee === user.id) || own.some((shoot) => isOn(shoot, user.id)));
  const late = project.tasks.filter((task) => isLate(project, task, today)).length;
  const next = [
    ...own.filter((shoot) => shoot.endDate >= today).map((shoot) => ({ day: shoot.date > today ? shoot.date : today, what: "a shoot" })),
    ...project.tasks.flatMap((task) => (task.due && task.due >= today && !isDone(project, task) ? [{ day: task.due, what: task.title }] : [])),
  ].sort((x, y) => x.day.localeCompare(y.day))[0];
  const faces = <span className="flex shrink-0 -space-x-0.5">{team.slice(0, 3).map((user) => <Avatar key={user.id} user={user} size={28} />)}{team.length > 3 && <span className="grid size-7 place-items-center rounded-full bg-ink text-tiny text-white ring-2 ring-white">+{team.length - 3}</span>}</span>;
  return (
    <li className="relative">
      <article className="group relative flex h-full flex-col" style={{ "--tab": `var(--color-${FOLDER[groupOf(project.step)]})` } as React.CSSProperties}>
        <div className="folder-tab flex h-11 w-fit max-w-[calc(100%-4.5rem)] items-center gap-1.5 overflow-visible bg-(--tab) pr-3 pl-4">
          <span className="truncate text-small font-extrabold">{stepName(project, project.step)}</span>
          {late > 0 && <span className={`${TAG} bg-red text-white`}>{late} late</span>}
        </div>
        <div className="-mt-px flex grow flex-col rounded-block rounded-tl-none bg-(--tab) px-4 pt-3 pb-4 transition-shadow lg:group-hover:shadow-[0_16px_32px_-8px_rgb(29_29_31/0.16)]">
          <h3 className="truncate pb-0.5 text-[1.5rem] leading-tight font-extrabold tracking-tight"><Link href={href} className="after:absolute after:inset-0 after:z-1">{project.name}</Link></h3>
          <p className="truncate text-small font-medium text-coal">{project.client}</p>
          {project.scope && <p className="mt-3 line-clamp-2 text-small break-words text-coal">{project.scope}</p>}
          <div className="mt-auto flex items-end justify-between gap-4 pt-5">
            <p className="min-w-0 text-small leading-5 text-coal">
              {all > 0 ? <><b className="font-extrabold text-ink">{done} of {all}</b> {all === 1 ? "task" : "tasks"} done.</> : "No tasks yet."}{" "}
              {next ? <>Next is <b className="font-extrabold text-ink">{next.what}</b> {next.day === today ? "today" : `on ${shortDay(next.day)}`}.</> : "No dates yet."}
            </p>
            {faces}
          </div>
        </div>
      </article>
      {!project.archived && <button type="button" aria-pressed={pinned} aria-label={`Pin ${project.name}`} title={pinned ? "Unpin" : "Pin to the top"} onClick={() => tap({ do: "pinProject", id: project.id, on: !pinned })} className="absolute top-0 right-1 z-2 grid size-10 place-items-center rounded-full text-mute press hover:glass-clear hover:text-ink aria-pressed:glass-clear aria-pressed:text-ink"><Icon name="tack" size={17} active={pinned} /></button>}
    </li>
  );
}
