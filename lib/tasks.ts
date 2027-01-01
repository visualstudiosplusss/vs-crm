import { can, formatDay, isOn } from "./schedule.ts";
import type { Day, Project, Shoot, Stage, Task, User } from "./types.ts";

/** Gives a project's board its columns: the ticked parts of the edit between To do and the last one, which means finished. */
const REVIEWS = ["Client review", "Final approval"];
export const newStages = (edits: string[]): Stage[] =>
  ["To do", ...(edits.length ? edits : ["In progress"]), edits.length ? "Published" : "Done"]
    .map((name, i, all) => ({ id: crypto.randomUUID(), name, ...(i === all.length - 1 && { done: true }), ...(REVIEWS.includes(name) && { review: true }) }));

/** What the client last said about a card. */
export const lastReview = (task: Task) => task.comments.findLast((comment) => comment.approved !== undefined);

/** Puts something before another one in the list, or at the end. */
export function placeBefore<T extends { id: string }>(items: T[], item: T, before: string | null | undefined): T[] {
  const others = items.filter((other) => other.id !== item.id);
  const at = others.findIndex((other) => other.id === before);
  return at < 0 ? [...others, item] : [...others.slice(0, at), item, ...others.slice(at)];
}

/** Where the tasks of a stage go when it is removed: the one before it, or else the next. Never the finished one, because they are not. */
export const stageBeside = (project: Project, stage: Stage) =>
  project.stages.slice(0, project.stages.indexOf(stage)).findLast((s) => !s.done) ?? project.stages.find((s) => s !== stage && !s.done);

export const isDone = (project: Project, task: Task) => !!project.stages.find((stage) => stage.id === task.stage)?.done;
export const isLate = (project: Project, task: Task, today: Day) => !!task.due && task.due < today && !isDone(project, task);
export const shortDay = (day: Day) => formatDay(day, { day: "numeric", month: "short" });

const LOOKS = {
  review: { tag: "bg-amber-soft text-[#8f5c00]", tone: "bg-amber-deep", bar: "bg-amber", pill: "bg-amber", column: "bg-amber-soft" },
  start: { tag: "bg-well text-coal", tone: "bg-edge", bar: "bg-well", pill: "bg-white", column: "bg-well" },
  between: { tag: "bg-blue-soft text-[#1f5fe0]", tone: "bg-blue-deep", bar: "bg-blue", pill: "bg-blue", column: "bg-blue-soft" },
  done: { tag: "bg-green-soft text-[#1a7a3a]", tone: "bg-green-deep", bar: "bg-green", pill: "bg-green", column: "bg-green-soft" },
};

/** The colours of a stage: neutral to start, blue while under way, amber with the client, green when done. */
export function stageLook(stages: Stage[], id: string) {
  const at = stages.findIndex((stage) => stage.id === id);
  return stages[at]?.review ? LOOKS.review : stages[at]?.done ? LOOKS.done : at <= 0 ? LOOKS.start : LOOKS.between;
}

export type ProjectTask = { project: Project; task: Task };

/** The first and last day of work on a task, if it has any date. */
export const spanOf = ({ start, due }: Task): [Day, Day] | undefined => (start || due ? [(start ?? due)!, (due ?? start)!] : undefined);

const RANK = { urgent: 0, high: 1, low: 3 };
const rank = (task: Task) => (task.priority ? RANK[task.priority] : 2);
export const isPressing = (task: Task) => rank(task) < 2;

/** Unfinished tasks with their project: highest priority first, then the nearest due date, and those without one last. */
export const openTasks = (projects: Project[], keep: (task: Task) => boolean): ProjectTask[] =>
  projects.flatMap((project) => project.tasks.filter((task) => keep(task) && !isDone(project, task)).map((task) => ({ project, task })))
    .sort((a, b) => rank(a.task) - rank(b.task) || (a.task.due ?? "9").localeCompare(b.task.due ?? "9"));

// --- Permissions ---

/** Only the person a task is assigned to, and those who manage the project. Also for its link and to-dos. */
export const canMoveTask = (user: User, project: Project, task: Task) =>
  !project.archived && (can(user, "tasks", project.space) || task.assignee === user.id);
/** Some stages only those who manage move tasks into or out of. */
export const canMoveTo = (user: User, project: Project, task: Task, stageId: string) =>
  canMoveTask(user, project, task) && (can(user, "tasks", project.space) || !project.stages.some((stage) => stage.locked && (stage.id === stageId || stage.id === task.stage)));
export const canComment = (user: User, project: Project, shoots: Shoot[]) =>
  !project.archived && (can(user, "tasks", project.space) || can(user, "see", project.space) || project.creative === user.id || project.tasks.some((task) => task.assignee === user.id) ||
    shoots.some((shoot) => shoot.project === project.id && isOn(shoot, user.id)));
