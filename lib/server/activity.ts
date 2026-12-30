import type { PrismaClient } from "../generated/prisma/client.ts";
import { canManage, localNow } from "../schedule.ts";
import type { Stamp } from "../types.ts";

export type Activity = { id: string; by: string; at: Stamp; text: string };

const SHOOT_WORDS: Record<string, string> = {
  createShoot: "planned", editShoot: "edited", reschedule: "rescheduled", archive: "archived", restore: "restored", deleteShoot: "deleted",
  setProposal: "wrote the proposal for", addFile: "added a PDF to", removeFile: "removed a PDF from", setKit: "changed the kit for",
  startDay: "started shooting", endDay: "ended the day for", undoDay: "undid a time for", addSteps: "added the usual steps to",
  addStage: "added a stage to", renameStage: "renamed a stage in", moveStage: "moved a stage in", deleteStage: "removed a stage from",
  addTask: "added", editTask: "edited", commentTask: "commented on", deleteTask: "deleted",
};

function describe(action: string, name: string, after: unknown): string {
  const stage = (after as { stage?: string }).stage;
  if (action === "moveTask") return stage ? `moved ${name} to ${stage}` : `reordered ${name}`;
  return `${SHOOT_WORDS[action] ?? "changed"} ${name}`;
}

/** The latest changes to projects and tasks, for people who manage them. With a shoot, only that project's. */
export async function readActivity(db: PrismaClient, viewerId: string, shootId?: string): Promise<Activity[]> {
  const viewer = await db.user.findUnique({ where: { id: viewerId } });
  if (!viewer || !canManage(viewer)) return [];
  const tasks = shootId ? await db.task.findMany({ where: { shootId }, select: { id: true } }) : [];
  const rows = await db.history.findMany({
    where: { subject: { in: ["shoot", "task"] }, ...(shootId && { subjectId: { in: [shootId, ...tasks.map(({ id }) => id)] } }) },
    orderBy: { at: "desc" }, take: 8,
  });
  return rows.map(({ id, actorId, at, action, subjectName, after }) => ({ id: String(id), by: actorId, at: localNow(at), text: describe(action, subjectName, after) }));
}
