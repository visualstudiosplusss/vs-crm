import { z } from "zod";
import { KIT_CATEGORIES } from "../kit.ts";
import { isDay } from "../schedule.ts";

const id = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
// "2027-02-31" is a valid Date in JavaScript (3 March), so the day has to read back the same.
const day = z.string().refine((value) => isDay(value) && new Date(`${value}T00:00Z`).toISOString().startsWith(value));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const role = z.enum(["admin", "manager", "creative", "camera", "helper", "editor"]);
const password = z.string().min(10).max(200);
const proposal = z.string().trim().max(20_000);

const shoot = z.strictObject({
  code: text(30).toUpperCase(),
  name: text(120),
  client: text(120),
  location: text(200),
  date: day,
  endDate: day,
  call: time,
  wrap: time,
  proposal,
  crew: z.strictObject({ creative: id, camera: id, helper: id }).partial(),
  files: z.array(id).max(20),
});

const task = z.strictObject({
  title: text(120),
  assignee: id.nullable(),
  start: day.nullable(),
  due: day.nullable(),
  // Only web links, because others can run code when someone opens them.
  link: z.url({ protocol: /^https?$/ }).max(1000).nullable(),
  details: text(5000).nullable(),
  priority: z.enum(["urgent", "high", "low"]).nullable(),
}).partial();
const note = text(2000);
const stageName = text(40);

/** Everything the app can change. Anything else sent to the server is refused. */
export const changeInput = z.discriminatedUnion("do", [
  z.strictObject({ do: z.literal("createShoot"), shoot }),
  z.strictObject({ do: z.literal("editShoot"), id, shoot: shoot.partial() }),
  z.strictObject({ do: z.literal("reschedule"), id, date: day, call: time, wrap: time }),
  z.strictObject({ do: z.enum(["archive", "restore", "deleteShoot", "startDay", "endDay", "undoDay"]), id }),
  z.strictObject({ do: z.literal("setProposal"), id, text: proposal }),
  z.strictObject({ do: z.enum(["addFile", "removeFile"]), id, file: id }),
  z.strictObject({ do: z.literal("setKit"), id, item: id, on: z.boolean() }),
  z.strictObject({ do: z.literal("addTask"), id, stage: id.optional(), task: task.required({ title: true }) }),
  z.strictObject({ do: z.literal("addSteps"), id }),
  z.strictObject({ do: z.literal("editTask"), id, task: id, fields: task }),
  z.strictObject({ do: z.literal("moveTask"), id, task: id, stage: id, before: id.nullable() }),
  z.strictObject({ do: z.literal("commentTask"), id, task: id, text: note }),
  z.strictObject({ do: z.literal("deleteTask"), id, task: id }),
  z.strictObject({ do: z.literal("addStage"), id, name: stageName }),
  z.strictObject({ do: z.literal("renameStage"), id, stage: id, name: stageName }),
  z.strictObject({ do: z.literal("moveStage"), id, stage: id, before: id }),
  z.strictObject({ do: z.literal("deleteStage"), id, stage: id }),
  z.strictObject({ do: z.literal("addUser"), name: text(80), email: z.string().trim().toLowerCase().max(200).pipe(z.email()), role, title: id.optional(), password }),
  z.strictObject({ do: z.literal("setRole"), id, role, title: id.optional() }),
  // Admin is left out, so nobody becomes one through a harmless-looking title.
  z.strictObject({ do: z.literal("addTitle"), name: text(40), role: role.exclude(["admin"]) }),
  z.strictObject({ do: z.literal("removeTitle"), id }),
  z.strictObject({ do: z.literal("setPassword"), id, password }),
  z.strictObject({ do: z.literal("addKit"), name: text(60), category: z.enum(KIT_CATEGORIES) }),
  z.strictObject({ do: z.literal("removeKit"), id }),
]);

export type Change = z.infer<typeof changeInput>;
export type ShootInput = z.infer<typeof shoot>;
export type TaskInput = z.infer<typeof task>;
