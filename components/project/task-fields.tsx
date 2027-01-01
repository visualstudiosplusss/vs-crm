"use client";

import { byWork, can, canAddNames } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { canMoveTo } from "@/lib/tasks";
import type { TaskInput } from "@/lib/server/input";
import type { Project, Task } from "@/lib/types";
import { askName, NEW_NAME, useAbout } from "../account/person-select";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { meta } from "../ui/styles";
import { Deadline, PRIORITY, PriorityPill, StageIcon } from "./task-labels";

type Props = { project: Project; task: Task };
const edit = ({ project, task }: Props, fields: TaskInput) => tap({ do: "editTask", id: project.id, task: task.id, fields });
const usePlans = (project: Project) => can(useApp().me, "tasks", project.space) && !project.archived;

/** Who does it. A tap changes it, for those who plan. */
export function WhoField({ project, task }: Props) {
  const { me, users } = useApp();
  const about = useAbout();
  const who = users.find((user) => user.id === task.assignee);
  const person = who && <><Avatar user={who} size={24} /><span className="truncate">{who.name.split(" ")[0]}</span></>;
  if (!usePlans(project)) return person ? <span className={meta}>{person}</span> : null;
  return (
    <Pick label={`Who does ${task.title}`} value={task.assignee ?? ""} onPick={async (value) => {
        const id = value === NEW_NAME ? await askName("editor") : value;
        if (id !== undefined) edit({ project, task }, { assignee: id || null });
      }}
      options={[["", "Nobody yet"], ...[...users].sort(byWork).map((user): [string, string] => [user.id, `${user.name}, ${about(user)}`]), ...(canAddNames(me) ? [[NEW_NAME, "+ Add a new name"] as [string, string]] : [])]}
      className={`${meta} ${person ? "" : "text-mute"}`}>
      {person ?? <><Icon name="person" size={16} /> Assign</>}
    </Pick>
  );
}

export function DueField({ project, task }: Props) {
  const { today } = useApp();
  const date = task.due && <Deadline project={project} task={task} today={today} />;
  if (!usePlans(project)) return date ? <span className={`${meta} shrink-0`}><Icon name="calendar" size={16} /> {date}</span> : null;
  return (
    <label className={`${meta} shrink-0 ${date ? "" : "text-mute"}`}>
      <Icon name="calendar" size={16} /> {date || "Set due date"}
      <input type="date" aria-label={`Due date of ${task.title}`} value={task.due ?? ""} className="absolute inset-0 size-full cursor-pointer opacity-0"
        // Without this, only its hidden little icon opens the calendar on a computer.
        onClick={(e) => e.currentTarget.showPicker?.()}
        onChange={(e) => (!e.target.value || e.target.value >= "2000") && edit({ project, task }, { due: e.target.value || null })} />
    </label>
  );
}

export function PriorityField({ project, task }: Props) {
  const flag = task.priority ? <PriorityPill priority={task.priority} /> : null;
  if (!usePlans(project)) return flag && <span className="px-2">{flag}</span>;
  return (
    <Pick label={`Priority of ${task.title}`} value={task.priority ?? ""} onPick={(value) => edit({ project, task }, { priority: (value || null) as TaskInput["priority"] })}
      options={[["urgent", PRIORITY.urgent.label], ["high", PRIORITY.high.label], ["", "Normal"], ["low", PRIORITY.low.label]]}
      className={`${meta} shrink-0 text-edge`}>
      {flag ?? <><Icon name="flag" size={16} /><span className="sr-only">Normal</span></>}
    </Pick>
  );
}

/** The circle in front of a task. A tap moves the task to another stage. */
export function StageField({ project, task }: Props) {
  const { me } = useApp();
  const icon = <StageIcon project={project} stage={task.stage} size={18} />;
  if (!canMoveTo(me, project, task, task.stage)) return <span className="grid size-10 shrink-0 place-items-center md:size-8">{icon}</span>;
  return (
    <Pick label={`Stage of ${task.title}`} value={task.stage} onPick={(stage) => tap({ do: "moveTask", id: project.id, task: task.id, stage, before: null })}
      options={project.stages.map((stage) => [stage.id, stage.name, !canMoveTo(me, project, task, stage.id)])}
      className="relative z-1 grid size-10 shrink-0 place-items-center rounded-lg hover:bg-ground has-focus-visible:outline-2 md:size-8">
      {icon}
    </Pick>
  );
}

/** The phone's or computer's own list, under anything that shows the choice. */
function Pick({ label, value, options, onPick, className, children }: { label: string; value: string; options: [value: string, name: string, off?: boolean][]; onPick: (value: string) => void; className: string; children: React.ReactNode }) {
  return (
    <label className={className} title={label}>
      {children}
      <select aria-label={label} value={value} onChange={(e) => onPick(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0">
        {options.map(([id, name, off]) => <option key={id} value={id} disabled={off}>{name}</option>)}
      </select>
    </label>
  );
}
