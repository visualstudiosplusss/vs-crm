import { randomUUID } from "node:crypto";
import { applyChange, Refused } from "../changes.ts";
import { Prisma, type PrismaClient } from "../generated/prisma/client.ts";
import type { CrewRole, Data, Day, Shoot, Stamp } from "../types.ts";
import { changeInput, type Change } from "./input.ts";
import { hashPassword } from "./login.ts";

type Tx = Prisma.TransactionClient;

// Postgres dates and times have no zone, and Prisma hands them over as UTC.
const day = (value: Date): Day => value.toISOString().slice(0, 10);
const stamp = (value: Date): Stamp => value.toISOString().slice(0, 16);
export const fromDay = (value: Day) => new Date(`${value}T00:00Z`);
export const fromStamp = (value: Stamp) => new Date(`${value}Z`);
export const fromTime = (value: string) => new Date(`1970-01-01T${value}Z`);

const parts = {
  client: true, location: true, crew: true,
  kit: { orderBy: { kitItemId: "asc" } }, logs: { orderBy: { day: "asc" } }, files: { orderBy: { createdAt: "asc" } },
} satisfies Prisma.ShootInclude;

const toShoot = (row: Prisma.ShootGetPayload<{ include: typeof parts }>): Shoot => ({
  id: row.id, code: row.code, name: row.name, client: row.client.name, location: row.location.name,
  date: day(row.startDate), endDate: day(row.endDate), ...(row.movedFrom && { movedFrom: day(row.movedFrom) }),
  call: stamp(row.callTime).slice(11), wrap: stamp(row.wrapTime).slice(11), proposal: row.proposal,
  crew: Object.fromEntries(row.crew.map(({ job, userId }) => [job, userId])),
  kit: row.kit.map(({ kitItemId }) => kitItemId),
  logs: row.logs.map((log) => ({ start: stamp(log.startedAt), ...(log.endedAt && { end: stamp(log.endedAt) }) })),
  files: row.files.map(({ id, name, size }) => ({ id, name, size })),
  ...(row.archivedAt && { archived: true }),
});

async function read(db: PrismaClient | Tx, where?: Prisma.ShootWhereInput): Promise<Data> {
  const [users, kit, shoots] = await Promise.all([
    db.user.findMany({ select: { id: true, name: true, email: true, role: true }, orderBy: { name: "asc" } }),
    db.kitItem.findMany({ orderBy: { name: "asc" } }),
    db.shoot.findMany({ where, include: parts, orderBy: [{ startDate: "asc" }, { callTime: "asc" }] }),
  ]);
  return {
    users, shoots: shoots.map(toShoot),
    kit: kit.map(({ id, name, category, removedAt }) => ({ id, name, category, ...(removedAt && { removed: true }) })),
  };
}

/** Everything the screens need. With a viewer, only admins get other people's email. */
// shortcut: sends every shoot, load finished and archived ones in pages when there are thousands.
export async function readData(db: PrismaClient, viewerId?: string): Promise<Data> {
  const data = await read(db);
  if (!viewerId || data.users.find((user) => user.id === viewerId)?.role === "admin") return data;
  return { ...data, users: data.users.map((user) => (user.id === viewerId ? user : { ...user, email: "" })) };
}

/** Only the shoots that can matter to a change: itself, one with the same code, and all it could clash with. */
async function shootsFor(tx: Tx, change: Change): Promise<Prisma.ShootWhereInput> {
  if (change.do === "removeKit") return { kit: { some: { kitItemId: change.id } } };
  const matter: Prisma.ShootWhereInput[] = [];
  const id = "id" in change && !["setRole", "setPassword"].includes(change.do) ? change.id : undefined;
  if (id) matter.push({ id });
  if ("shoot" in change && change.shoot.code) matter.push({ code: change.shoot.code });
  if (["createShoot", "editShoot", "reschedule", "restore", "setKit"].includes(change.do)) {
    const saved = id ? await tx.shoot.findUnique({ where: { id }, select: { startDate: true } }) : null;
    const planned = "shoot" in change ? change.shoot.date : "date" in change ? change.date : undefined;
    const [first] = [saved ? day(saved.startDate) : undefined, planned].filter((d) => d !== undefined).sort();
    if (first) matter.push({ archivedAt: null, OR: [{ endDate: { gte: fromDay(first) } }, { logs: { some: { day: { gte: fromDay(first) } } } }] });
  }
  return { OR: matter };
}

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
    code: shoot.code, name: shoot.name, proposal: shoot.proposal,
    startDate: fromDay(shoot.date), endDate: fromDay(shoot.endDate), movedFrom: shoot.movedFrom ? fromDay(shoot.movedFrom) : null,
    callTime: fromTime(shoot.call), wrapTime: fromTime(shoot.wrap),
    clientId: await idByName(tx, "client", shoot.client), locationId: await idByName(tx, "location", shoot.location),
    ...(changed("archived") && { archivedAt: shoot.archived ? new Date() : null }),
  };
  if (old) await tx.shoot.update({ where: { id: shootId }, data: fields });
  else await tx.shoot.create({ data: { ...fields, id: shootId } });

  if (changed("crew")) {
    await tx.shootCrew.deleteMany({ where: { shootId } });
    await tx.shootCrew.createMany({ data: (Object.entries(shoot.crew) as [CrewRole, string][]).map(([job, userId]) => ({ shootId, job, userId })) });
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
  if (changed("files")) {
    const ids = shoot.files.map((file) => file.id);
    await tx.proposalFile.deleteMany({ where: { shootId, id: { notIn: ids } } });
    await tx.proposalFile.updateMany({ where: { id: { in: ids } }, data: { shootId } });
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
const withNames = (shoot: Shoot | undefined, { users, kit }: Data) => shoot && {
  ...shoot,
  crew: Object.fromEntries(Object.entries(shoot.crew).map(([job, id]) => [job, users.find((u) => u.id === id)?.name ?? id])),
  kit: shoot.kit.map((id) => kit.find((k) => k.id === id)?.name ?? id),
};

async function writeHistory(tx: Tx, actorId: string, change: Change, before: Data, after: Data, subjectId: string) {
  const find = <T extends { id: string }>(list: T[]) => list.find((x) => x.id === subjectId);
  const record = { actorId, action: change.do, subjectId };
  if (change.do === "addUser" || change.do === "setRole" || change.do === "setPassword") {
    const user = find(after.users)!;
    await tx.history.create({ data: { ...record, subject: "user", subjectName: user.name, ...differences(find(before.users), user) } });
  } else if (change.do === "addKit" || change.do === "removeKit") {
    const item = find(after.kit)!;
    const diff = differences(find(before.kit), item);
    const takenOff = before.shoots.filter((s) => !after.shoots.includes(s)).map((s) => `${s.code} ${s.name}`);
    await tx.history.create({ data: { ...record, subject: "kit", subjectName: item.name, before: diff.before, after: takenOff.length ? { ...diff.after, takenOff } : diff.after } });
  } else {
    const [a, b] = [find(before.shoots), find(after.shoots)];
    const { code, name } = (b ?? a)!;
    await tx.history.create({ data: { ...record, subject: "shoot", subjectName: `${code} ${name}`, ...differences(withNames(a, before), withNames(b, after)) } });
  }
}

const PROPOSAL_ONLY = ["setProposal", "addFile", "removeFile"];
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
      // Every change locks its shoot. All but proposals can affect bookings too, so those go one at a time.
      // shortcut: one lock for all bookings, split it by month if hundreds of people plan at the same moment.
      if (!PROPOSAL_ONLY.includes(change.do)) await tx.$executeRaw`select pg_advisory_xact_lock(${BOOKINGS_LOCK})`;
      if ("id" in change) await tx.$queryRaw`select id from shoots where id = ${change.id}::uuid for update`;

      const before = await read(tx, await shootsFor(tx, change));
      const me = before.users.find((user) => user.id === actorId);
      if (!me) throw new Refused("Sign in first.");
      const uploads = await tx.proposalFile.findMany({
        where: { uploadedById: actorId, shootId: null, readyAt: { not: null } }, select: { id: true, name: true, size: true },
      });
      const newId = randomUUID();
      const after = applyChange(before, me, change, { now, id: newId, uploads });

      const unusedFiles: string[] = [];
      for (const old of before.shoots) {
        const next = after.shoots.find((s) => s.id === old.id);
        if (next === old) continue;
        unusedFiles.push(...old.files.filter((file) => !next?.files.includes(file)).map((file) => file.id));
        if (next) await writeShoot(tx, old, next);
        else await tx.shoot.delete({ where: { id: old.id } });
      }
      const created = after.shoots.find((s) => s.id === newId);
      if (created) await writeShoot(tx, undefined, created);
      for (const user of after.users.filter((u) => !before.users.includes(u))) {
        await tx.user.upsert({ where: { id: user.id }, create: user, update: user });
      }
      let id = "id" in change ? change.id : newId;
      for (const { removed, ...item } of after.kit.filter((k) => !before.kit.includes(k))) {
        const saved = { ...item, removedAt: removed ? new Date() : null };
        await tx.kitItem.upsert({ where: { id: item.id }, create: saved, update: saved });
        id = item.id;
      }
      if (hash) await tx.password.upsert({ where: { userId: id }, create: { userId: id, hash }, update: { hash, version: { increment: 1 } } });
      await writeHistory(tx, actorId, change, before, after, id);
      return { id, unusedFiles };
    }, { maxWait: 5000, timeout: 9000 });
  } catch (error) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) throw error;
    // The rules above catch these first, except when two requests cross.
    if (error.code === "P2002") throw new Refused("Someone just used the same name, code or email. Choose another.");
    if (error.code === "P2028" || /lock timeout|statement timeout/.test(error.message)) throw new Refused("The app is busy. Try again in a moment.");
    throw error;
  }
}
