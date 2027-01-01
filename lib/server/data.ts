import { randomUUID } from "node:crypto";
import { applyChange, NO_ACCOUNT, Refused } from "../changes.ts";
import { Prisma, type PrismaClient } from "../generated/prisma/client.ts";
import { seesErrands } from "../errands.ts";
import { seesLeave } from "../leave.ts";
import { can, addDays, localNow } from "../schedule.ts";
import type { Data, Day, Errand, Leave, Project, Role, Shoot, SpaceSetup, Stage, Stamp, Step, Task, Title, User, WorkRole } from "../types.ts";
import { changeInput, type Change } from "./input.ts";
import { noticesFor } from "./notices.ts";
import { hashPassword } from "./login.ts";

type Tx = Prisma.TransactionClient;

// Postgres dates and times have no zone, and Prisma hands them over as UTC.
const day = (value: Date): Day => value.toISOString().slice(0, 10);
const stamp = (value: Date): Stamp => value.toISOString().slice(0, 16);
export const fromDay = (value: Day) => new Date(`${value}T00:00Z`);
export const fromStamp = (value: Stamp) => new Date(`${value}Z`);
export const fromTime = (value: string) => new Date(`1970-01-01T${value}Z`);

const parts = {
  location: true, crew: true, project: { select: { client: true, spaceId: true } },
  kit: { orderBy: { kitItemId: "asc" } }, logs: { orderBy: { day: "asc" } },
} satisfies Prisma.ShootInclude;
const projectParts = {
  client: true, files: { orderBy: { createdAt: "asc" } }, reviews: { orderBy: { createdAt: "asc" } },
  stages: { orderBy: { position: "asc" } },
  tasks: { orderBy: { position: "asc" }, include: { comments: { orderBy: { createdAt: "asc" } }, todos: { orderBy: { createdAt: "asc" } } } },
} satisfies Prisma.ProjectInclude;

const toShoot = (row: Prisma.ShootGetPayload<{ include: typeof parts }>): Shoot => ({
  id: row.id, project: row.projectId, code: row.code, name: row.name, space: row.project.spaceId, client: row.project.client.name, location: row.location.name,
  date: day(row.startDate), endDate: day(row.endDate), ...(row.movedFrom && { movedFrom: day(row.movedFrom) }),
  call: stamp(row.callTime).slice(11), wrap: stamp(row.wrapTime).slice(11),
  crew: Object.fromEntries(row.crew.map(({ job, userId }) => [job, userId])),
  kit: row.kit.map(({ kitItemId }) => kitItemId),
  logs: row.logs.map((log) => ({ start: stamp(log.startedAt), ...(log.endedAt && { end: stamp(log.endedAt) }) })),
  ...(row.link && { link: row.link }),
  ...(row.archivedAt && { archived: true }),
});

const setupFrom = (setup: Prisma.JsonValue) => (setup ?? undefined) as SpaceSetup | undefined;

const toProject = (row: Prisma.ProjectGetPayload<{ include: typeof projectParts }>): Project => ({
  id: row.id, name: row.name, client: row.client.name, space: row.spaceId, steps: row.steps as SpaceSetup["steps"], step: row.step as Step, names: row.stepNames as SpaceSetup["names"],
  scope: row.scope, ...(row.creativeId && { creative: row.creativeId }), proposal: row.proposal,
  files: row.files.map(({ id, name, size }) => ({ id, name, size })),
  reviews: row.reviews.map(({ id, authorId, createdAt, approved, body }) => ({ id, by: authorId, at: localNow(createdAt), approved, text: body })),
  stages: row.stages.map(({ id, name, done, review, locked }) => ({ id, name, ...(done && { done }), ...(review && { review }), ...(locked && { locked }) })),
  tasks: row.tasks.map((task) => ({
    id: task.id, title: task.title, stage: task.stageId,
    ...(task.assigneeId && { assignee: task.assigneeId }), ...(task.startDate && { start: day(task.startDate) }),
    ...(task.dueDate && { due: day(task.dueDate) }), ...(task.link && { link: task.link }),
    ...(task.details && { details: task.details }), ...(task.priority && { priority: task.priority }),
    todos: task.todos.map(({ id, body, done }) => ({ id, text: body, done })),
    comments: task.comments.map(({ id, authorId, createdAt, body, approved }) => ({ id, by: authorId, at: localNow(createdAt), text: body, ...(approved !== null && { approved }) })),
  })),
  ...(row.columns.length > 0 && { columns: row.columns }),
  ...(row.archivedAt && { archived: true }),
});

const toErrand = (row: Prisma.ErrandGetPayload<object>): Errand => ({
  id: row.id, text: row.body, by: row.authorId, ...(row.whoId && { who: row.whoId }), ...(row.dueDate && { due: day(row.dueDate) }), ...(row.doneOn && { done: day(row.doneOn) }),
});

const toLeave = (row: Prisma.LeaveGetPayload<object>): Leave => ({
  id: row.id, who: row.whoId, from: day(row.startDate), to: day(row.endDate), status: row.status, ...(row.startTime && row.endTime && { start: stamp(row.startTime).slice(11), end: stamp(row.endTime).slice(11) }),
});

async function read(db: PrismaClient | Tx, where?: Prisma.ShootWhereInput, whichProjects?: Prisma.ProjectWhereInput, whichErrands?: Prisma.ErrandWhereInput, whichLeaves?: Prisma.LeaveWhereInput): Promise<Data> {
  const [users, titleRows, workRows, kit, spaceRows, templateRows, projects, shoots, errands, leaves] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, email: true, role: true, title: true, also: true, alsoWorks: true, pins: true, removedAt: true, memberships: { select: { spaceId: true } } }, orderBy: { name: "asc" } }),
    db.title.findMany({ orderBy: { name: "asc" } }),
    db.work.findMany({ orderBy: { name: "asc" } }),
    db.kitItem.findMany({ orderBy: { name: "asc" } }),
    db.space.findMany({ orderBy: { name: "asc" } }),
    db.template.findMany({ orderBy: { name: "asc" } }),
    db.project.findMany({ where: whichProjects, include: projectParts, orderBy: { createdAt: "desc" } }),
    db.shoot.findMany({ where, include: parts, orderBy: [{ startDate: "asc" }, { callTime: "asc" }] }),
    db.errand.findMany({ where: whichErrands, orderBy: { createdAt: "asc" } }),
    db.leave.findMany({ where: whichLeaves, orderBy: { startDate: "asc" } }),
  ]);
  const spaces = spaceRows.map(({ id, name, setup }) => ({ id, name, ...(setup && { setup: setupFrom(setup) }) }));
  const templates = templateRows.map((row) => ({ ...row, setup: setupFrom(row.setup)! }));
  const works = workRows.map(({ removedAt, ...work }) => ({ ...work, ...(removedAt && { removed: true }) }));
  const titles: Title[] = titleRows.map(({ workId, ...title }) => ({ ...title, ...(workId && { work: works.find((work) => work.id === workId) }) }));
  const added = (ids: string[]) => works.filter((work) => !work.removed && ids.includes(work.id));
  return {
    users: users.map(({ title, also, alsoWorks, pins, removedAt, memberships, ...user }) => ({ ...user, spaces: memberships.map((m) => m.spaceId), ...(user.email.endsWith(NO_ACCOUNT) && { noAccount: true }), ...(removedAt && { removed: true }), ...(title && { title: titles.find((t) => t.id === title.id) }), ...(also.length > 0 && { also: also as WorkRole[] }), ...(added(alsoWorks).length > 0 && { alsoWorks: added(alsoWorks) }), ...(pins.length > 0 && { pins }) })), titles, works, spaces,
    templates, projects: projects.map(toProject), shoots: shoots.map(toShoot), errands: errands.map(toErrand), leaves: leaves.map(toLeave),
    kit: kit.map(({ id, name, category, removedAt }) => ({ id, name, category, ...(removedAt && { removed: true }) })),
  };
}

/** The projects someone sees: those in their spaces, and those they have work on. Admins see all. */
export const seenBy = (user: { id: string; role: Role }): Prisma.ProjectWhereInput => user.role === "admin" ? {} : {
  OR: [{ space: { members: { some: { userId: user.id } } } }, { creativeId: user.id }, { tasks: { some: { assigneeId: user.id } } }, { shoots: { some: { crew: { some: { userId: user.id } } } } }],
};

/** Everything the screens need. With a viewer, only what is in their spaces or theirs, and only admins get other people's email. */
// shortcut: sends every project and shoot, load finished and archived ones in pages when there are thousands.
export async function readData(db: PrismaClient, viewerId?: string): Promise<Data> {
  // To-dos done over a month ago and leave from over a year ago stay in the database, but nobody looks at them.
  const data = await read(db, undefined, undefined, { OR: [{ doneOn: null }, { doneOn: { gte: fromDay(addDays(localNow().slice(0, 10), -30)) } }] }, { endDate: { gte: fromDay(addDays(localNow().slice(0, 10), -365)) } });
  if (!viewerId) return data;
  const viewer = data.users.find((user) => user.id === viewerId);
  if (!viewer || !seesErrands(viewer)) data.errands = data.errands.filter((errand) => errand.who === viewerId || errand.by === viewerId);
  if (!viewer || !seesLeave(viewer)) data.leaves = data.leaves.filter((leave) => leave.who === viewerId);
  // What someone pins is their own business.
  data.users = data.users.map(({ pins, ...user }) => (user.id === viewerId && pins ? { ...user, pins } : user));
  if (viewer?.role === "admin") return data;
  const seen = new Set(viewer && (await db.project.findMany({ where: seenBy(viewer), select: { id: true } })).map((project) => project.id));
  const since = addDays(localNow().slice(0, 10), -7);
  // Whoever books people or kit has to know what is taken elsewhere, but not what for.
  const books = viewer && (can(viewer, "see") || can(viewer, "shoots") || can(viewer, "pick") || data.shoots.some((shoot) => shoot.crew.camera === viewerId));
  if (books) data.hidden = data.shoots.filter((shoot) => !seen.has(shoot.project) && !shoot.archived && shoot.endDate >= since)
    .map(({ id, code, date, endDate, call, wrap, crew, kit, logs }) => ({ id, code, date, endDate, call, wrap, crew, kit, logs, name: "Another space's shoot", project: "", space: "", client: "", location: "" }));
  data.projects = data.projects.filter((project) => seen.has(project.id));
  data.shoots = data.shoots.filter((shoot) => seen.has(shoot.project));
  data.spaces = data.spaces.filter((space) => viewer?.spaces?.includes(space.id) || data.projects.some((project) => project.space === space.id));
  return { ...data, users: data.users.map((user) => (user.id === viewerId ? user : { ...user, email: "" })) };
}

/** Only the shoots that can matter to a change: itself, one with the same code, and all it could clash with. */
async function shootsFor(tx: Tx, change: Change, today: Day): Promise<Prisma.ShootWhereInput> {
  if (change.do === "removeKit") return { kit: { some: { kitItemId: change.id } } };
  if (change.do === "removeUser") return { crew: { some: { userId: change.id } } };
  // Managers hear which shoots it touches.
  if (change.do === "addLeave") return { archivedAt: null, crew: { some: { userId: change.leave.who } }, startDate: { lte: fromDay(change.leave.to) }, endDate: { gte: fromDay(change.leave.from) } };
  const matter: Prisma.ShootWhereInput[] = [];
  const id = "id" in change && !["setRole", "setAlso", "setEmail", "joinSpace", "removeUser", "setPassword", "giveAccount", "editTitle", "removeTitle", "editWork", "removeWork"].includes(change.do) ? change.id : undefined;
  if (id) matter.push({ id }, { projectId: id });
  // The last day of the last shoot finishes the shooting.
  if (change.do === "endDay") matter.push({ project: { shoots: { some: { id } } } });
  if ("shoot" in change && change.shoot.code) matter.push({ code: change.shoot.code });
  if (["createShoot", "editShoot", "reschedule", "restore", "setKit"].includes(change.do)) {
    const saved = id ? await tx.shoot.findUnique({ where: { id }, select: { startDate: true } }) : null;
    const planned = "shoot" in change ? change.shoot.date : "date" in change ? change.date : undefined;
    const [first] = [saved ? day(saved.startDate) : undefined, planned].filter((d) => d !== undefined).sort();
    if (first) matter.push({ archivedAt: null, OR: [{ endDate: { gte: fromDay(first) } }, { logs: { some: { day: { gte: fromDay(first) } } } }] });
  }
  // Any of its shoots can meet any booking that is not over yet.
  if (change.do === "restoreProject") matter.push({ archivedAt: null, OR: [{ endDate: { gte: fromDay(today) } }, { logs: { some: { day: { gte: fromDay(today) } } } }] });
  return { OR: matter };
}

/** The project a change is about, or the one its shoot is for. For a space, all that are in it. */
const projectsFor = (change: Change): Prisma.ProjectWhereInput => {
  if (change.do === "removeUser") return { OR: [{ creativeId: change.id }, { tasks: { some: { assigneeId: change.id } } }] };
  const id = change.do === "createShoot" ? change.shoot.project : "id" in change ? change.id : undefined;
  return { OR: id ? [{ id }, { spaceId: id }, { shoots: { some: { id } } }] : [] };
};

const errandsFor = (change: Change): Prisma.ErrandWhereInput =>
  change.do === "removeUser" ? { whoId: change.id, doneOn: null } : { id: { in: "id" in change ? [change.id] : [] } };

const leavesFor = (change: Change): Prisma.LeaveWhereInput =>
  change.do === "addLeave" ? { whoId: change.leave.who } : { id: { in: "id" in change ? [change.id] : [] } };

/** The id of a client or location by name, whatever the capitals. Adds it when it is new. */
async function idByName(tx: Tx, table: "client" | "location", name: string): Promise<string> {
  const id = randomUUID();
  const rows = Prisma.raw(table === "client" ? "clients" : "locations");
  await tx.$executeRaw`insert into ${rows} (id, name) values (${id}::uuid, ${name}) on conflict (lower(name)) do nothing`;
  const [row] = await tx.$queryRaw<{ id: string }[]>`select id from ${rows} where lower(name) = lower(${name})`;
  return row.id;
}

async function writeShoot(tx: Tx, old: Shoot | undefined, shoot: Shoot) {
  const shootId = shoot.id;
  const changed = (key: keyof Shoot) => JSON.stringify(old?.[key]) !== JSON.stringify(shoot[key]);
  const fields = {
    code: shoot.code, name: shoot.name, projectId: shoot.project,
    startDate: fromDay(shoot.date), endDate: fromDay(shoot.endDate), movedFrom: shoot.movedFrom ? fromDay(shoot.movedFrom) : null,
    callTime: fromTime(shoot.call), wrapTime: fromTime(shoot.wrap), link: shoot.link ?? null,
    locationId: await idByName(tx, "location", shoot.location),
    ...(changed("archived") && { archivedAt: shoot.archived ? new Date() : null }),
  };
  if (old) await tx.shoot.update({ where: { id: shootId }, data: fields });
  else await tx.shoot.create({ data: { ...fields, id: shootId } });

  if (changed("crew")) {
    await tx.shootCrew.deleteMany({ where: { shootId } });
    await tx.shootCrew.createMany({ data: (Object.entries(shoot.crew) as [string, string][]).map(([job, userId]) => ({ shootId, job, userId })) });
  }
  if (changed("kit")) {
    await tx.shootKit.deleteMany({ where: { shootId, kitItemId: { notIn: shoot.kit } } });
    await tx.shootKit.createMany({ data: shoot.kit.map((kitItemId) => ({ shootId, kitItemId })), skipDuplicates: true });
  }
  if (changed("logs")) {
    await tx.dayLog.deleteMany({ where: { shootId } });
    await tx.dayLog.createMany({
      data: shoot.logs.map(({ start, end }) => ({ shootId, day: fromDay(start.slice(0, 10)), startedAt: fromStamp(start), endedAt: end ? fromStamp(end) : null })),
    });
  }
}

export const projectRow = (project: Project, clientId: string) => ({
  id: project.id, name: project.name, clientId, spaceId: project.space, steps: project.steps, step: project.step, stepNames: project.names ?? {},
  scope: project.scope, creativeId: project.creative ?? null, proposal: project.proposal, columns: project.columns ?? [],
});

async function writeProject(tx: Tx, old: Project | undefined, project: Project) {
  const { id: projectId, ...fields } = projectRow(project, await idByName(tx, "client", project.client));
  const archived = old?.archived !== project.archived && { archivedAt: project.archived ? new Date() : null };
  if (old) await tx.project.update({ where: { id: projectId }, data: { ...fields, ...archived } });
  else await tx.project.create({ data: { ...fields, id: projectId } });

  await writeStages(tx, projectId, old?.stages ?? [], project.stages);
  await writeTasks(tx, projectId, old?.tasks ?? [], project.tasks);
  // Last, once its tasks are in another one.
  if (old && old.stages !== project.stages) await tx.stage.deleteMany({ where: { projectId, id: { notIn: project.stages.map((stage) => stage.id) } } });
  const said = project.reviews.filter((review) => !old?.reviews.includes(review));
  if (said.length) await tx.review.createMany({ data: said.map(({ id, by, approved, text }) => ({ id, projectId, authorId: by, approved, body: text })) });
  if (old && old.files !== project.files) {
    const ids = project.files.map((file) => file.id);
    await tx.proposalFile.deleteMany({ where: { projectId, id: { notIn: ids } } });
    await tx.proposalFile.updateMany({ where: { id: { in: ids } }, data: { projectId } });
  }
}

export const taskRow = (projectId: string, task: Task, position: number) => ({
  id: task.id, projectId, title: task.title, stageId: task.stage, position, assigneeId: task.assignee ?? null,
  startDate: task.start ? fromDay(task.start) : null, dueDate: task.due ? fromDay(task.due) : null, link: task.link ?? null,
  details: task.details ?? null, priority: task.priority ?? null,
});

export const stageRow = (projectId: string, stage: Stage, position: number) => ({ id: stage.id, projectId, name: stage.name, position, done: !!stage.done, review: !!stage.review, locked: !!stage.locked });
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- what the app works out itself is not a column
export const userRow = ({ title, removed, noAccount, spaces, ...user }: User) => ({ ...user, ...(removed && { removedAt: new Date(), pins: [] }), also: user.also ?? [], alsoWorks: (user.alsoWorks ?? []).map((work) => work.id), titleId: title?.id ?? null });

async function writeStages(tx: Tx, projectId: string, old: Stage[], stages: Stage[]) {
  if (old === stages) return;
  for (const [i, stage] of stages.entries()) {
    if (old[i] === stage) continue;
    const row = stageRow(projectId, stage, i);
    await tx.stage.upsert({ where: { id: stage.id }, create: row, update: row });
  }
}

/** Saves only the tasks that changed or moved. A move shifts many others, so all places go in one statement. */
async function writeTasks(tx: Tx, projectId: string, old: Task[], tasks: Task[]) {
  if (old === tasks) return;
  const gone = old.filter((task) => !tasks.some((t) => t.id === task.id)).map((task) => task.id);
  if (gone.length) await tx.task.deleteMany({ where: { id: { in: gone } } });
  const added = tasks.flatMap((task, i) => (old.some((t) => t.id === task.id) ? [] : [taskRow(projectId, task, i)]));
  if (added.length) await tx.task.createMany({ data: added });
  const moved = tasks.flatMap((task, i) => (old[i]?.id === task.id ? [] : [{ id: task.id, position: i }]));
  if (moved.length) {
    await tx.$executeRaw`update tasks set position = place.position
      from unnest(${moved.map((m) => m.id)}::uuid[], ${moved.map((m) => m.position)}::int[]) as place(id, position) where tasks.id = place.id`;
  }
  for (const [i, task] of tasks.entries()) {
    const was = old.findIndex((t) => t.id === task.id);
    if (was < 0 || old[was] === task) continue;
    const { id, ...row } = taskRow(projectId, task, i);
    await tx.task.update({ where: { id }, data: row });
    if (task.todos !== old[was].todos) {
      await tx.todo.deleteMany({ where: { taskId: task.id, id: { notIn: task.todos.map((todo) => todo.id) } } });
      const start = Date.now();
      for (const [n, todo] of task.todos.filter((t) => !old[was].todos.includes(t)).entries()) {
        await tx.todo.upsert({ where: { id: todo.id }, create: { id: todo.id, taskId: task.id, body: todo.text, done: todo.done, createdAt: new Date(start + n) }, update: { done: todo.done } });
      }
    }
    const said = task.comments.filter((comment) => !old[was].comments.includes(comment));
    if (said.length) await tx.taskComment.createMany({ data: said.map(({ id, by, text, approved }) => ({ id, taskId: task.id, authorId: by, body: text, approved })) });
  }
}

/** The fields that differ, before and after. */
function differences(before: object = {}, after: object = {}) {
  const [a, b] = [before, after] as Record<string, unknown>[];
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((key) => key !== "id" && JSON.stringify(a[key]) !== JSON.stringify(b[key]));
  const pick = (from: Record<string, unknown>) => Object.fromEntries(keys.filter((key) => from[key] !== undefined).map((key) => [key, from[key]])) as Prisma.InputJsonObject;
  return { before: pick(a), after: pick(b) };
}

/** A shoot with names in place of ids, so its history still reads well after an item or person is gone. */
const withNames = (shoot: Shoot | undefined, { users, kit, works }: Data) => shoot && {
  ...shoot,
  space: undefined,
  crew: Object.fromEntries(Object.entries(shoot.crew).map(([job, id]) => [works.find((work) => work.id === job)?.name ?? job, users.find((u) => u.id === id)?.name ?? id])),
  kit: shoot.kit.map((id) => kit.find((k) => k.id === id)?.name ?? id),
};
const projectWithNames = (project: Project | undefined, { users, spaces }: Data) => project && {
  ...project,
  space: spaces.find((s) => s.id === project.space)?.name,
  creative: users.find((u) => u.id === project.creative)?.name,
  files: project.files.map((file) => file.name),
  reviews: project.reviews.map((review) => (review.approved ? "Approved. " : "Changes: ") + review.text),
  stages: project.stages.map((stage) => stage.name),
  columns: project.columns?.map((column) => project.stages.find((stage) => stage.id === column)?.name ?? column),
  tasks: project.tasks.map((task) => task.title),
};

async function writeHistory(tx: Tx, actorId: string, change: Change, before: Data, after: Data, subjectId: string, newId: string) {
  const find = <T extends { id: string }>(list: T[]) => list.find((x) => x.id === subjectId);
  const record = { actorId, action: change.do, subjectId };
  if (change.do === "joinSpace" || change.do === "addUser" || change.do === "addName" || change.do === "giveAccount" || change.do === "setRole" || change.do === "setAlso" || change.do === "setEmail" || change.do === "removeUser" || change.do === "setPassword") {
    const user = find(after.users)!;
    const named = (u?: User) => u && { ...u, spaces: after.spaces.filter((s) => u.spaces?.includes(s.id)).map((s) => s.name), email: u.noAccount ? undefined : u.email, title: u.title?.name, alsoWorks: u.alsoWorks?.map((work) => work.name) };
    await tx.history.create({ data: { ...record, subject: "user", subjectName: user.name, ...differences(named(find(before.users)), named(user)) } });
  } else if (change.do === "addErrand" || change.do === "editErrand" || change.do === "tickErrand" || change.do === "deleteErrand") {
    const named = (data: Data) => { const errand = find(data.errands); return errand && { ...errand, who: data.users.find((u) => u.id === errand.who)?.name }; };
    const [a, b] = [named(before), named(after)];
    await tx.history.create({ data: { ...record, subject: "errand", subjectName: (b ?? a)!.text, ...differences(a, b) } });
  } else if (change.do === "addLeave" || change.do === "answerLeave" || change.do === "removeLeave") {
    const [a, b] = [find(before.leaves), find(after.leaves)];
    await tx.history.create({ data: { ...record, subject: "leave", subjectName: after.users.find((u) => u.id === (b ?? a)!.who)!.name, ...differences(a, b) } });
  } else if (change.do === "addTitle" || change.do === "editTitle" || change.do === "removeTitle") {
    const named = (title?: Title) => title && { ...title, work: title.work?.name };
    const [a, b] = [named(find(before.titles)), named(find(after.titles))];
    await tx.history.create({ data: { ...record, subject: "title", subjectName: (b ?? a)!.name, ...differences(a, b) } });
  } else if (change.do === "addWork" || change.do === "editWork" || change.do === "removeWork") {
    const [a, b] = [find(before.works), find(after.works)!];
    await tx.history.create({ data: { ...record, subject: "title", subjectName: b.name, ...differences(a, b) } });
  } else if (change.do === "addTemplate" || change.do === "editTemplate" || change.do === "removeTemplate") {
    const [a, b] = [find(before.templates), find(after.templates)];
    await tx.history.create({ data: { ...record, subject: "space", subjectName: `Template ${(b ?? a)!.name}`, ...differences(a, b) } });
  } else if (change.do === "addKit" || change.do === "removeKit") {
    const item = find(after.kit)!;
    const diff = differences(find(before.kit), item);
    const takenOff = before.shoots.filter((s) => !after.shoots.includes(s)).map((s) => `${s.code} ${s.name}`);
    await tx.history.create({ data: { ...record, subject: "kit", subjectName: item.name, before: diff.before, after: takenOff.length ? { ...diff.after, takenOff } : diff.after } });
  } else if ("task" in change) {
    const taskId = change.do === "addTask" ? newId : change.task;
    const [a, b] = [before, after].map((data) => {
      const project = find(data.projects);
      const task = project?.tasks.find((t) => t.id === taskId);
      return task && { ...task, stage: project?.stages.find((s) => s.id === task.stage)?.name, assignee: data.users.find((u) => u.id === task.assignee)?.name, todos: task.todos.map((t) => `${t.done ? "Done: " : ""}${t.text}`), comments: task.comments.map((c) => (c.approved === undefined ? "" : c.approved ? "Client approved. " : "Client wants changes: ") + c.text) };
    });
    // Comments only grow, so the new one is enough.
    const diff = differences(a && { ...a, comments: [] }, b && { ...b, comments: b.comments.slice(a?.comments.length ?? 0) });
    await tx.history.create({ data: { ...record, subject: "task", subjectId: taskId, subjectName: `${find(before.projects)!.name}: ${(b ?? a)!.title}`, ...diff } });
  } else if (change.do === "addSpace" || change.do === "renameSpace" || change.do === "setupSpace" || change.do === "deleteSpace") {
    const [a, b] = [find(before.spaces), find(after.spaces)];
    await tx.history.create({ data: { ...record, subject: "space", subjectName: (b ?? a)!.name, ...differences(a, b) } });
  } else if (find(before.projects) || find(after.projects)) {
    const [a, b] = [find(before.projects), find(after.projects)];
    await tx.history.create({ data: { ...record, subject: "project", subjectName: (b ?? a)!.name, ...differences(projectWithNames(a, before), projectWithNames(b, after)) } });
  } else {
    const [a, b] = [find(before.shoots), find(after.shoots)];
    const { code, name } = (b ?? a)!;
    await tx.history.create({ data: { ...record, subject: "shoot", subjectName: `${code} ${name}`, ...differences(withNames(a, before), withNames(b, after)) } });
  }
}

/** Changes that cannot affect who or what is booked. */
const NO_BOOKING = ["addSpace", "setupSpace", "addTemplate", "editTemplate", "removeTemplate", "renameSpace", "deleteSpace", "createProject", "editProject", "finishStep", "stepBack", "reviewProposal", "setProposal", "addFile", "removeFile", "addTask", "editTask", "moveTask", "commentTask", "reviewTask", "addTodo", "tickTodo", "removeTodo", "deleteTask", "addStage", "editStage", "moveColumn", "deleteStage", "pinProject", "addErrand", "editErrand", "tickErrand", "deleteErrand", "addLeave", "answerLeave", "removeLeave", "joinSpace"];
const BOOKINGS_LOCK = 7201;

/** Checks and saves one change with its history record, all or nothing. `now` is the shoots' local time. */
export async function makeChange(db: PrismaClient, actorId: string | undefined, input: unknown, now: Stamp) {
  const parsed = changeInput.safeParse(input);
  if (!parsed.success) throw new Refused("Something here is missing or not valid. Check it and try again.");
  const change = parsed.data;
  if (!actorId) throw new Refused("Sign in first.");
  // Slow on purpose, so it happens before anything is locked.
  const hash = "password" in change ? await hashPassword(change.password) : undefined;

  try {
    return await db.$transaction(async (tx) => {
      await tx.$executeRaw`select set_config('statement_timeout', '5s', true), set_config('lock_timeout', '3s', true)`;
      // Every change locks its project. Those to shoots can affect bookings too, so they go one at a time.
      // shortcut: one lock for all bookings, split it by month if hundreds of people plan at the same moment.
      if (!NO_BOOKING.includes(change.do)) await tx.$executeRaw`select pg_advisory_xact_lock(${BOOKINGS_LOCK})`;
      const about = change.do === "createShoot" ? change.shoot.project : "id" in change ? change.id : undefined;
      if (about) await tx.$queryRaw`select id from projects where id = ${about}::uuid or id = (select project_id from shoots where id = ${about}::uuid) for update`;
      if (change.do === "editErrand" || change.do === "tickErrand") await tx.$queryRaw`select id from errands where id = ${about}::uuid for update`;
      if (change.do === "removeUser") await tx.$queryRaw`select id from projects where creative_id = ${about}::uuid or id in (select project_id from tasks where assignee_id = ${about}::uuid) for update`;
      // Two pins at the same moment both stay.
      if (change.do === "pinProject") await tx.$queryRaw`select id from users where id = ${actorId}::uuid for update`;
      // Holds a space still, so it cannot go while a project is put in it.
      if (change.do === "deleteSpace") await tx.$queryRaw`select id from spaces for update`;

      const before = await read(tx, await shootsFor(tx, change, now.slice(0, 10)), projectsFor(change), errandsFor(change), leavesFor(change));
      const me = before.users.find((user) => user.id === actorId);
      if (!me) throw new Refused("Sign in first.");
      const uploads = await tx.proposalFile.findMany({
        where: { uploadedById: actorId, projectId: null, readyAt: { not: null } }, select: { id: true, name: true, size: true },
      });
      const newId = randomUUID();
      const after = applyChange(before, me, change, { now, id: newId, uploads });

      const unusedFiles: string[] = [];
      for (const space of after.spaces.filter((s) => !before.spaces.includes(s))) await tx.space.upsert({ where: { id: space.id }, create: space, update: space });
      if (change.do === "deleteSpace") await tx.space.delete({ where: { id: change.id } });
      for (const template of after.templates.filter((t) => !before.templates.includes(t))) await tx.template.upsert({ where: { id: template.id }, create: template, update: template });
      if (change.do === "removeTemplate") await tx.template.deleteMany({ where: { id: change.id } });
      for (const old of before.projects) {
        const next = after.projects.find((p) => p.id === old.id);
        if (next === old) continue;
        unusedFiles.push(...old.files.filter((file) => !next?.files.includes(file)).map((file) => file.id));
        if (next) await writeProject(tx, old, next);
        // Its shoots, tasks and PDFs go with it.
        else await tx.project.delete({ where: { id: old.id } });
      }
      const started = after.projects.find((p) => p.id === newId);
      if (started) await writeProject(tx, undefined, started);
      for (const old of before.shoots) {
        const next = after.shoots.find((s) => s.id === old.id);
        if (next === old || change.do === "deleteProject") continue;
        if (next) await writeShoot(tx, old, next);
        else await tx.shoot.delete({ where: { id: old.id } });
      }
      const created = after.shoots.find((s) => s.id === newId);
      if (created) await writeShoot(tx, undefined, created);
      for (const { removed, ...work } of after.works.filter((w) => !before.works.includes(w))) {
        const row = { ...work, removedAt: removed ? new Date() : null };
        await tx.work.upsert({ where: { id: work.id }, create: row, update: row });
      }
      for (const { work, ...title } of after.titles.filter((t) => t.id === newId)) await tx.title.create({ data: { ...title, workId: work?.id } });
      if (change.do === "editTitle") await tx.title.update({ where: { id: change.id }, data: { name: change.name, rules: change.rules } });
      if (change.do === "removeTitle") await tx.title.delete({ where: { id: change.id } });
      for (const user of after.users.filter((u) => !before.users.includes(u))) {
        const row = userRow(user);
        await tx.user.upsert({ where: { id: user.id }, create: row, update: row });
        // Only what differs, so two ticks at the same moment both stay.
        const old = before.users.find((u) => u.id === user.id)?.spaces ?? [], now = user.spaces ?? [];
        const left = old.filter((space) => !now.includes(space)), joined = now.filter((space) => !old.includes(space));
        if (left.length) await tx.spaceMember.deleteMany({ where: { userId: user.id, spaceId: { in: left } } });
        if (joined.length) await tx.spaceMember.createMany({ data: joined.map((spaceId) => ({ spaceId, userId: user.id })), skipDuplicates: true });
      }
      for (const { id, text, who, by, due, done } of after.errands.filter((e) => !before.errands.includes(e))) {
        const row = { id, body: text, whoId: who ?? null, authorId: by, dueDate: due ? fromDay(due) : null, doneOn: done ? fromDay(done) : null };
        await tx.errand.upsert({ where: { id }, create: row, update: row });
      }
      for (const { id, who, from, to, start, end, status } of after.leaves.filter((l) => !before.leaves.includes(l))) {
        if (change.do === "answerLeave") {
          // Someone else may have answered or removed it at the same moment.
          const { count } = await tx.leave.updateMany({ where: { id, status: "pending" }, data: { status } });
          if (!count) throw new Refused("Someone else just answered this leave.");
          continue;
        }
        await tx.leave.create({ data: { id, status, whoId: who, startDate: fromDay(from), endDate: fromDay(to), startTime: start ? fromTime(start) : null, endTime: end ? fromTime(end) : null } });
      }
      if (change.do === "removeLeave") await tx.leave.deleteMany({ where: { id: change.id } });
      if (change.do === "deleteErrand") await tx.errand.deleteMany({ where: { id: change.id } });
      let id = "id" in change ? change.id : newId;
      for (const { removed, ...item } of after.kit.filter((k) => !before.kit.includes(k))) {
        const saved = { ...item, removedAt: removed ? new Date() : null };
        await tx.kitItem.upsert({ where: { id: item.id }, create: saved, update: saved });
        id = item.id;
      }
      if (hash) await tx.password.upsert({ where: { userId: id }, create: { userId: id, hash }, update: { hash, version: { increment: 1 } } });
      // A new password signs every browser out, so their notifications stop too.
      if (hash || change.do === "removeUser") await tx.pushDevice.deleteMany({ where: { userId: id } });
      // Without a password every sign-in of theirs ends at once.
      if (change.do === "removeUser") await tx.password.deleteMany({ where: { userId: id } });
      if (change.do !== "pinProject") await writeHistory(tx, actorId, change, before, after, id, newId);
      return { id, unusedFiles, notices: noticesFor(change, before, after, actorId, now.slice(0, 10)) };
    }, { maxWait: 5000, timeout: 9000 });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
    // The rules above catch these first, except when two requests cross.
    if (error.code === "P2002") throw new Refused("Someone just used the same name, code or email. Choose another.");
    if (error.code === "P2028" || /lock timeout|statement timeout/.test(error.message)) throw new Refused("The app is busy. Try again in a moment.");
    throw error;
  }
}
