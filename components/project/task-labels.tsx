import { isLate, shortDay, stageLook } from "@/lib/tasks";
import type { Day, Priority, Shoot, Stage, Task } from "@/lib/types";

export const PRIORITY: Record<Priority, { label: string; look: string; flag: string }> = {
  urgent: { label: "Urgent", look: "bg-alert text-white", flag: "text-alert" },
  high: { label: "High", look: "bg-orange text-ink", flag: "text-orange" },
  low: { label: "Low", look: "bg-line text-ink", flag: "text-line" },
};

export const PriorityPill = ({ priority }: { priority: Priority }) => (
  <span className={`rounded-full px-2 py-1 text-tiny font-medium ${PRIORITY[priority].look}`}>{PRIORITY[priority].label}</span>
);

export const StagePill = ({ shoot, stage }: { shoot: Shoot; stage: Stage }) => (
  <span className={`min-w-0 truncate rounded-lg px-2 py-1 text-small font-medium ${stageLook(shoot.stages, stage.id).pill}`}>{stage.name}</span>
);

export const StageDot = ({ shoot, stage }: { shoot: Shoot; stage: string }) => (
  <span aria-hidden className={`inline-block size-2.5 shrink-0 rounded-full ${stageLook(shoot.stages, stage).tone}`} />
);

export const StageName = ({ shoot, task }: { shoot: Shoot; task: Task }) => (
  <span className="inline-flex items-center gap-2"><StageDot shoot={shoot} stage={task.stage} />{shoot.stages.find((stage) => stage.id === task.stage)?.name}</span>
);

export function Deadline({ shoot, task, today }: { shoot: Shoot; task: Task; today: Day }) {
  if (!task.due) return null;
  const late = isLate(shoot, task, today);
  return <span className={late ? "font-medium text-alert" : ""}>{late ? "Late, " : ""}{task.due === today ? "Due today" : shortDay(task.due)}</span>;
}
