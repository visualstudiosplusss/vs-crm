import { addDays, canManage, formatDay, isOn } from "./schedule.ts";
import type { Day, Shoot, Stage, Task, User } from "./types.ts";

const STAGES = ["To do", "In progress", "In review", "Done"];

/** The usual work after a shoot: first and last day of each step, counted from the last shoot day. */
const STEPS: [title: string, from: number, to: number][] = [
  ["Back up and pick the best", 1, 2],
  ["Rough cut", 3, 6],
  ["Rough cut review", 7, 8],
  ["Changes, colour and sound", 9, 12],
  ["Final review", 13, 14],
  ["Deliver", 15, 15],
];

/** Gives a project its board the first time it needs one. */
export const withStages = (shoot: Shoot): Shoot =>
  shoot.stages.length ? shoot : { ...shoot, stages: STAGES.map((name, i) => ({ id: crypto.randomUUID(), name, ...(i === STAGES.length - 1 && { done: true }) })) };

export function withSteps(shoot: Shoot): Shoot {
  const board = withStages(shoot);
  const tasks = STEPS.map(([title, from, to]): Task => ({
    id: crypto.randomUUID(), title, stage: board.stages[0].id, start: addDays(shoot.endDate, from), due: addDays(shoot.endDate, to), comments: [],
  }));
  return { ...board, tasks };
}

/** Puts something before another one in the list, or at the end. */
export function placeBefore<T extends { id: string }>(items: T[], item: T, before: string | null | undefined): T[] {
  const others = items.filter((other) => other.id !== item.id);
  const at = others.findIndex((other) => other.id === before);
  return at < 0 ? [...others, item] : [...others.slice(0, at), item, ...others.slice(at)];
}

export const isDone = (shoot: Shoot, task: Task) => !!shoot.stages.find((stage) => stage.id === task.stage)?.done;
export const isLate = (shoot: Shoot, task: Task, today: Day) => !!task.due && task.due < today && !isDone(shoot, task);
export const shortDay = (day: Day) => formatDay(day, { day: "numeric", month: "short" });

const LOOKS = {
  start: { tone: "bg-mute", pill: "bg-mute text-white", column: "bg-mute-soft" },
  between: [
    { tone: "bg-orange", pill: "bg-orange text-ink", column: "bg-orange-soft" },
    { tone: "bg-lilac", pill: "bg-lilac text-ink", column: "bg-lilac-soft" },
    { tone: "bg-blue", pill: "bg-blue text-white", column: "bg-blue-soft" },
  ],
  done: { tone: "bg-green", pill: "bg-green text-ink", column: "bg-green-soft" },
};

/** The colours of a stage: grey to start, green when done, then one each for what is between. */
export function stageLook(stages: Stage[], id: string) {
  const at = stages.findIndex((stage) => stage.id === id);
  if (stages[at]?.done) return LOOKS.done;
  return at <= 0 ? LOOKS.start : LOOKS.between[(at - 1) % 3];
}

export type ProjectTask = { shoot: Shoot; task: Task };

/** Unfinished tasks with their project, nearest deadline first and those without one last. */
export const openTasks = (shoots: Shoot[], keep: (task: Task) => boolean): ProjectTask[] =>
  shoots.flatMap((shoot) => shoot.tasks.filter((task) => keep(task) && !isDone(shoot, task)).map((task) => ({ shoot, task })))
    .sort((a, b) => (a.task.due ?? "9").localeCompare(b.task.due ?? "9"));

// --- Permissions ---

/** Only the person a task is assigned to, and those who manage the project. */
export const canMoveTask = (user: User, shoot: Shoot, task: Task) =>
  !shoot.archived && (canManage(user) || task.assignee === user.id);
export const canComment = (user: User, shoot: Shoot) =>
  !shoot.archived && (canManage(user) || isOn(shoot, user.id) || shoot.tasks.some((task) => task.assignee === user.id));
