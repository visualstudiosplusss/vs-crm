import { randomUUID } from "node:crypto";
import type { PrismaClient } from "../generated/prisma/client.ts";
import type { Data } from "../types.ts";
import { fromDay, fromStamp, fromTime, projectRow, stageRow, taskRow } from "./data.ts";

/** Puts sample data into empty tables. `known` keeps the ids of the same people, kit, projects and shoots from an earlier fill. */
export async function fillDatabase(db: PrismaClient, { users, kit, spaces, projects, shoots }: Omit<Data, "templates" | "titles" | "works" | "errands" | "leaves">, known?: Data) {
  const ids = new Map<string, string>();
  for (const user of users) ids.set(user.id, known?.users.find((u) => u.name === user.name)?.id ?? randomUUID());
  for (const item of kit) ids.set(item.id, known?.kit.find((k) => k.name === item.name)?.id ?? randomUUID());
  for (const shoot of shoots) ids.set(shoot.id, known?.shoots.find((s) => s.code === shoot.code)?.id ?? randomUUID());
  for (const space of spaces) ids.set(space.id, known?.spaces.find((s) => s.name === space.name)?.id ?? randomUUID());
  for (const project of projects) ids.set(project.id, known?.projects.find((p) => p.name === project.name)?.id ?? randomUUID());
  const id = (old: string) => ids.get(old)!;
  const named = (names: string[]) => new Map([...new Set(names)].map((name) => [name, randomUUID() as string]));
  const rows = (map: Map<string, string>) => [...map].map(([name, rowId]) => ({ id: rowId, name }));
  const clients = named(projects.map((p) => p.client));
  const locations = named(shoots.map((s) => s.location));

  await db.$transaction([
    db.user.createMany({ data: users.map(({ name, email, role, ...user }) => ({ name, email, role, id: id(user.id) })) }),
    db.kitItem.createMany({ data: kit.map((item) => ({ id: id(item.id), name: item.name, category: item.category })) }),
    db.client.createMany({ data: rows(clients) }),
    db.location.createMany({ data: rows(locations) }),
    db.space.createMany({ data: spaces.map((space) => ({ ...space, id: id(space.id) })) }),
    db.spaceMember.createMany({ data: users.flatMap((user) => (user.spaces ?? []).map((space) => ({ spaceId: id(space), userId: id(user.id) }))) }),
    db.project.createMany({ data: projects.map((p) => projectRow({ ...p, id: id(p.id), space: id(p.space), creative: p.creative && id(p.creative) }, clients.get(p.client)!)) }),
    db.shoot.createMany({
      data: shoots.map((s) => ({
        id: id(s.id), code: s.code, name: s.name, projectId: id(s.project), locationId: locations.get(s.location)!,
        startDate: fromDay(s.date), endDate: fromDay(s.endDate), callTime: fromTime(s.call), wrapTime: fromTime(s.wrap),
      })),
    }),
    db.shootCrew.createMany({ data: shoots.flatMap((s) => (Object.entries(s.crew) as [string, string][]).map(([job, user]) => ({ shootId: id(s.id), job, userId: id(user) }))) }),
    db.shootKit.createMany({ data: shoots.flatMap((s) => s.kit.map((item) => ({ shootId: id(s.id), kitItemId: id(item) }))) }),
    db.dayLog.createMany({
      data: shoots.flatMap((s) => s.logs.map(({ start, end }) => ({ shootId: id(s.id), day: fromDay(start.slice(0, 10)), startedAt: fromStamp(start), endedAt: end ? fromStamp(end) : null }))),
    }),
    db.stage.createMany({ data: projects.flatMap((p) => p.stages.map((stage, i) => stageRow(id(p.id), stage, i))) }),
    db.task.createMany({ data: projects.flatMap((p) => p.tasks.map((task, i) => taskRow(id(p.id), { ...task, assignee: task.assignee && id(task.assignee) }, i))) }),
  ]);
}
