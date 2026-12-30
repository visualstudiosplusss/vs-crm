import { addDays } from "@/lib/schedule";
import { isDone, isLate, shortDay, stageLook } from "@/lib/tasks";
import type { Day, Priority, Project, Stage, Task } from "@/lib/types";

export const PRIORITY: Record<Priority, { label: string; look: string; flag: string }> = {
  urgent: { label: "Urgent", look: "bg-red text-white", flag: "text-red" },
  high: { label: "High", look: "bg-amber", flag: "text-ink" },
  low: { label: "Low", look: "bg-ground text-mute", flag: "text-mute" },
};

export const PriorityPill = ({ priority }: { priority: Priority }) => (
  <span className={`rounded-full px-2 py-1 text-tiny font-medium ${PRIORITY[priority].look}`}>{PRIORITY[priority].label}</span>
);

/** How far along: a dotted ring, one that fills up like a clock, then a tick. */
export function StageIcon({ project, stage, size }: { project: Project; stage: string; size?: number }) {
  const at = project.stages.findIndex((s) => s.id === stage);
  return <FillIcon share={project.stages[at]?.done ? 1 : Math.max(0, at) / (project.stages.length - 1)} size={size} waits={project.stages[at]?.review} />;
}

export function FillIcon({ share, size = 16, waits }: { /** 0 to 1. */ share: number; size?: number; /** For the client. */ waits?: boolean }) {
  const tone = share === 1 ? "text-green-deep" : waits ? "text-amber-deep" : share > 0 ? "text-blue-deep" : "text-edge";
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden className={`shrink-0 ${tone}`}>
      <circle cx="8" cy="8" r="6.75" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={share > 0 ? undefined : "1.8 2.44"} className={share === 1 ? "fill-current" : "fill-white"} />
      {share === 1 ? <path d="m5 8.2 2.1 2.1L11 6.2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-white" />
        : share > 0 && <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="4" pathLength="100" strokeDasharray={`${share * 100} 100`} transform="rotate(-90 8 8)" />}
    </svg>
  );
}

export const StagePill = ({ project, stage }: { project: Project; stage: Stage }) => (
  <span className={`flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 text-small font-medium ${stageLook(project.stages, stage.id).pill}`}><StageIcon project={project} stage={stage.id} size={14} /><span className="truncate">{stage.name}</span></span>
);

export const StageName = ({ project, task }: { project: Project; task: Task }) => (
  <span className="inline-flex items-center gap-2"><StageIcon project={project} stage={task.stage} />{project.stages.find((stage) => stage.id === task.stage)?.name}</span>
);

export function Deadline({ project, task, today }: { project: Project; task: Task; today: Day }) {
  if (!task.due) return null;
  const late = isLate(project, task, today);
  return <span className={late ? "rounded-full bg-red px-2 py-1 text-tiny font-medium text-white" : task.due <= addDays(today, 1) && !isDone(project, task) ? "rounded-full bg-amber px-2 py-1 text-tiny font-medium" : ""}>{late ? "Late, " : ""}{task.due === today ? "Due today" : shortDay(task.due)}</span>;
}
