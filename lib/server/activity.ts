import type { History, Prisma, PrismaClient } from "../generated/prisma/client.ts";
import { addDays, can, localNow } from "../schedule.ts";
import { stepName } from "../projects.ts";
import type { Day, SpaceSetup, Stamp, Step } from "../types.ts";
import { seenBy } from "./data.ts";

/** One thing somebody did: "Eva moved Launch: Reel to Client review". */
export type Activity = {
  id: string; by: string; at: Stamp; about: "project" | "shoot" | "task" | "errand"; verb: string; name: string;
  /** Where it went, or what the client said. */
  to?: string;
  /** Amber is with the client, green finished or approved, red deleted or not approved. */
  tone?: "amber" | "green" | "red" | "blue";
  /** What was written. */
  said?: string;
  /** Not there when it has been deleted since. */
  href?: string;
};

const VERBS: Record<string, string> = {
  createShoot: "planned", editShoot: "edited", reschedule: "rescheduled", archive: "archived", restore: "restored", deleteShoot: "deleted",
  setProposal: "wrote the proposal for", addFile: "added a PDF to", removeFile: "removed a PDF from", setKit: "changed the kit for",
  startDay: "started shooting", endDay: "ended the day for", undoDay: "undid a time for", linkShoot: "changed the link of",
  addStage: "added a stage to", editStage: "changed a stage in", moveColumn: "moved a column in", deleteStage: "removed a stage from",
  createProject: "started", editProject: "edited", finishStep: "finished a step of", stepBack: "took back a step of", reviewProposal: "wrote down the client's answer for",
  archiveProject: "archived", restoreProject: "restored", deleteProject: "deleted",
  addTask: "added", editTask: "edited", commentTask: "commented on", reviewTask: "wrote down the client's answer about", addTodo: "added a to-do to", tickTodo: "updated the to-dos of", removeTodo: "removed a to-do from", deleteTask: "deleted",
  addErrand: "added the to-do", editErrand: "edited the to-do", deleteErrand: "deleted the to-do",
};

type After = { done?: string; stage?: string; step?: Step; comments?: string[] };
type StageKind = { name: string; done: boolean; review: boolean };

function describe(action: string, after: After, stages: StageKind[], names?: SpaceSetup["names"]): Pick<Activity, "verb" | "to" | "tone" | "said"> {
  if (action === "moveTask") {
    const stage = stages.find((s) => s.name === after.stage);
    return after.stage ? { verb: "moved", to: after.stage, tone: stage?.done ? "green" : stage?.review ? "amber" : "blue" } : { verb: "reordered" };
  }
  if (after.step && ["finishStep", "stepBack", "reviewProposal"].includes(action)) {
    return { verb: "moved", to: stepName({ names }, after.step), tone: after.step === "published" ? "green" : after.step === "approval" ? "amber" : "blue" };
  }
  if (action === "tickErrand") return after.done ? { verb: "finished the to-do", tone: "green" } : { verb: "reopened the to-do" };
  const verb = VERBS[action] ?? "changed", said = after.comments?.at(-1);
  if (action === "commentTask" && said) return { verb, said };
  const answer = action === "reviewTask" && said?.match(/^Client (approved|wants changes)[.:] ?/);
  if (answer) return { verb, to: `Client ${answer[1]}`, tone: answer[1] === "approved" ? "green" : "red", said: said!.slice(answer[0].length) || undefined };
  return action.startsWith("delete") ? { verb, tone: "red" } : { verb };
}

/** The latest changes. Admins see all of them, those who manage what is in their spaces, everybody else only projects they work on. With a project, only that one's. */
export async function readActivity(db: PrismaClient, viewerId: string, projectId?: string): Promise<Activity[]> {
  const viewer = await db.user.findUnique({ where: { id: viewerId }, omit: { also: true }, include: { title: true } });
  if (!viewer) return [];
  const all = viewer.role === "admin" && !projectId;
  const visible: Prisma.ProjectWhereInput = {
    id: projectId,
    ...(can(viewer, "see") ? seenBy(viewer) : { OR: [{ creativeId: viewerId }, { tasks: { some: { assigneeId: viewerId } } }, { shoots: { some: { crew: { some: { userId: viewerId } } } } }] }),
  };
  const projects = all ? [] : await db.project.findMany({ where: visible, select: { id: true, tasks: { select: { id: true } }, shoots: { select: { id: true } } } });
  const rows = await db.history.findMany({
    where: { subject: { in: ["project", "shoot", "task"] }, ...(!all && { subjectId: { in: projects.flatMap((p) => [p.id, ...p.tasks.map((t) => t.id), ...p.shoots.map((s) => s.id)]) } }) },
    orderBy: { at: "desc" }, take: 8,
  });
  return tell(db, rows);
}

/** All that was done on one day, from new to old. Only for admins. */
export async function readDay(db: PrismaClient, viewerId: string, day: Day): Promise<Activity[]> {
  const viewer = await db.user.findUnique({ where: { id: viewerId }, select: { role: true, removedAt: true } });
  if (viewer?.role !== "admin" || viewer.removedAt) return [];
  // The studio is in Colombo, which is always 5:30 ahead.
  const midnight = (of: Day) => new Date(`${of}T00:00+05:30`);
  const rows = await db.history.findMany({ where: { subject: { in: ["project", "shoot", "task", "errand"] }, at: { gte: midnight(day), lt: midnight(addDays(day, 1)) } }, orderBy: { at: "desc" } });
  return tell(db, rows);
}

async function tell(db: PrismaClient, rows: History[]): Promise<Activity[]> {
  // What still exists can be opened.
  const id = { in: rows.map((row) => row.subjectId) };
  const [tasks, shoots, still] = await Promise.all([
    db.task.findMany({ where: { id }, select: { id: true, projectId: true, project: { select: { stages: { select: { name: true, done: true, review: true } } } } } }),
    db.shoot.findMany({ where: { id }, select: { id: true } }),
    db.project.findMany({ where: { id }, select: { id: true, stepNames: true } }),
  ]);
  return rows.map((row) => {
    const task = tasks.find((t) => t.id === row.subjectId);
    const href = task ? `/projects/${task.projectId}/board?task=${task.id}` : shoots.some((s) => s.id === row.subjectId) ? `/shoots/${row.subjectId}` : still.some((p) => p.id === row.subjectId) ? `/projects/${row.subjectId}` : undefined;
    return {
      id: String(row.id), by: row.actorId, at: localNow(row.at), about: row.subject as Activity["about"], name: row.subjectName, ...(href && { href }),
      ...describe(row.action, row.after as After, task?.project.stages ?? [], (still.find((p) => p.id === row.subjectId)?.stepNames as SpaceSetup["names"] | undefined)),
    };
  });
}
