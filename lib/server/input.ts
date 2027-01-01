import { z } from "zod";
import { KIT_CATEGORIES } from "../kit.ts";
import { STEPS } from "../projects.ts";
import { isDay, RULES } from "../schedule.ts";
import type { Rule } from "../types.ts";

const id = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
// "2027-02-31" is a valid Date in JavaScript (3 March), so the day has to read back the same.
export const changeDay = z.string().refine((value) => isDay(value) && new Date(`${value}T00:00Z`).toISOString().startsWith(value));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const role = z.enum(["admin", "manager", "creative", "camera", "helper", "editor"]);
const rules = z.array(z.enum(Object.keys(RULES) as [Rule, ...Rule[]])).max(20);
/** A standard kind of work, or the id of one an admin added. */
const work = z.union([role.exclude(["admin", "manager"]), id]);
const also = z.array(work).max(50);
const email = z.string().trim().toLowerCase().max(200).pipe(z.email());
const password = z.string().min(10).max(200);
const proposal = z.string().trim().max(20_000);

const shoot = z.strictObject({
  project: id,
  code: text(30).toUpperCase(),
  name: text(120),
  location: text(200),
  date: changeDay,
  endDate: changeDay,
  call: time,
  wrap: time,
  // A standard job or an added kind of work, to who does it.
  crew: z.record(z.string().max(40), id),
});

/** Own names for steps. */
const ownStep = z.string().regex(/^own-[a-z0-9]{1,20}$/).transform((step) => step as `own-${string}`);
const steps = z.array(z.union([z.enum(STEPS), ownStep])).min(1).max(20).refine((list) => new Set(list).size === list.length);
const stepNames = z.record(z.string().regex(/^(proposal|approval|shooting|editing|published|own-[a-z0-9]{1,20})$/), text(40)).refine((names) => Object.keys(names).length <= 25);

const project = z.strictObject({
  name: text(120),
  client: text(120),
  space: id,
  steps,
  scope: proposal,
  creative: id.nullable(),
  names: stepNames.optional(),
});

// Only web links, because others can run code when someone opens them.
const link = z.url({ protocol: /^https?$/ }).max(1000).nullable();

const task = z.strictObject({
  title: text(120),
  assignee: id.nullable(),
  start: changeDay.nullable(),
  due: changeDay.nullable(),
  link,
  details: text(5000).nullable(),
  priority: z.enum(["urgent", "high", "low"]).nullable(),
}).partial();
const errand = z.strictObject({ text: text(200), who: id.nullable(), due: changeDay.nullable() });
const note = text(2000);
const shortName = text(40);
const noTwice = (names: string[]) => new Set(names.map((name) => name.toLowerCase())).size === names.length;
const columns = z.array(shortName).min(2).max(20).refine(noTwice);
const setup = z.strictObject({
  steps,
  names: stepNames,
  columns,
  deliver: z.array(shortName).max(20).refine(noTwice),
});
// A step, or the id of a stage.
const column = z.union([id, z.enum(STEPS)]);

/** Everything the app can change. Anything else sent to the server is refused. */
export const changeInput = z.discriminatedUnion("do", [
  z.strictObject({ do: z.literal("addSpace"), name: shortName }),
  z.strictObject({ do: z.literal("setupSpace"), id, setup }),
  z.strictObject({ do: z.literal("addTemplate"), name: shortName, setup }),
  z.strictObject({ do: z.literal("editTemplate"), id, name: shortName, setup }),
  z.strictObject({ do: z.literal("removeTemplate"), id }),
  z.strictObject({ do: z.literal("joinSpace"), id, space: id, on: z.boolean() }),
  z.strictObject({ do: z.literal("renameSpace"), id, name: shortName }),
  z.strictObject({ do: z.literal("deleteSpace"), id }),
  // Everything to deliver by name, like "Reel 1".
  z.strictObject({ do: z.literal("createProject"), project, columns, deliver: z.array(text(120)).max(100) }),
  z.strictObject({ do: z.literal("editProject"), id, project: project.partial() }),
  // The step it was at, so two people pressing at once do not skip one.
  // `editor` gets the cards nobody has yet, when the edit starts.
  z.strictObject({ do: z.literal("finishStep"), id, step: z.union([z.enum([...STEPS, "published"]), ownStep]), editor: id.optional() }),
  z.strictObject({ do: z.literal("stepBack"), id, step: z.union([z.enum([...STEPS, "published"]), ownStep]) }),
  z.strictObject({ do: z.literal("reviewProposal"), id, approved: z.boolean(), text: z.string().trim().max(2000) }),
  z.strictObject({ do: z.enum(["archiveProject", "restoreProject", "deleteProject"]), id }),
  z.strictObject({ do: z.literal("createShoot"), shoot }),
  z.strictObject({ do: z.literal("editShoot"), id, shoot: shoot.omit({ project: true }).partial() }),
  z.strictObject({ do: z.literal("reschedule"), id, date: changeDay, endDate: changeDay.optional(), call: time, wrap: time }),
  z.strictObject({ do: z.enum(["archive", "restore", "deleteShoot", "startDay", "endDay", "undoDay"]), id }),
  z.strictObject({ do: z.literal("linkShoot"), id, link }),
  z.strictObject({ do: z.literal("setProposal"), id, text: proposal }),
  z.strictObject({ do: z.enum(["addFile", "removeFile"]), id, file: id }),
  z.strictObject({ do: z.literal("setKit"), id, item: id, on: z.boolean() }),
  z.strictObject({ do: z.literal("addTask"), id, stage: id.optional(), task: task.required({ title: true }) }),
  z.strictObject({ do: z.literal("editTask"), id, task: id, fields: task }),
  z.strictObject({ do: z.literal("moveTask"), id, task: id, stage: id, before: id.nullable() }),
  z.strictObject({ do: z.literal("commentTask"), id, task: id, text: note }),
  // The stage it was in, so two people answering at once do not move it twice.
  z.strictObject({ do: z.literal("reviewTask"), id, task: id, stage: id, approved: z.boolean(), text: z.string().trim().max(2000) }),
  z.strictObject({ do: z.literal("addTodo"), id, task: id, text: text(200) }),
  z.strictObject({ do: z.literal("tickTodo"), id, task: id, todo: id, done: z.boolean() }),
  z.strictObject({ do: z.literal("removeTodo"), id, task: id, todo: id }),
  z.strictObject({ do: z.literal("deleteTask"), id, task: id }),
  z.strictObject({ do: z.literal("addStage"), id, name: shortName, review: z.boolean(), locked: z.boolean().default(false) }),
  z.strictObject({ do: z.literal("editStage"), id, stage: id, name: shortName, review: z.boolean(), locked: z.boolean().default(false) }),
  z.strictObject({ do: z.literal("moveColumn"), id, column, before: column }),
  z.strictObject({ do: z.literal("deleteStage"), id, stage: id }),
  // Someone without an account, to give work to.
  z.strictObject({ do: z.literal("addName"), name: text(80), role: work }),
  z.strictObject({ do: z.literal("giveAccount"), id, email, role, title: id.optional(), also: also.optional(), spaces: z.array(id).max(200).optional(), password }),
  z.strictObject({ do: z.literal("addUser"), name: text(80), email, role, title: id.optional(), also: also.optional(), spaces: z.array(id).max(200).optional(), password }),
  z.strictObject({ do: z.literal("setRole"), id, role, title: id.optional() }),
  z.strictObject({ do: z.literal("setAlso"), id, also }),
  z.strictObject({ do: z.literal("setEmail"), id, email }),
  z.strictObject({ do: z.literal("removeUser"), id }),
  // Admin is left out, so nobody becomes one through a harmless-looking title.
  z.strictObject({ do: z.literal("addTitle"), name: text(40), role: role.exclude(["admin"]), work: id.optional(), rules }),
  z.strictObject({ do: z.literal("editTitle"), id, name: text(40), rules }),
  z.strictObject({ do: z.literal("removeTitle"), id }),
  z.strictObject({ do: z.literal("addWork"), name: text(40) }),
  z.strictObject({ do: z.literal("editWork"), id, name: text(40) }),
  z.strictObject({ do: z.literal("removeWork"), id }),
  z.strictObject({ do: z.literal("setPassword"), id, password }),
  z.strictObject({ do: z.literal("pinProject"), id, on: z.boolean() }),
  z.strictObject({ do: z.literal("addErrand"), errand }),
  z.strictObject({ do: z.literal("editErrand"), id, errand }),
  z.strictObject({ do: z.literal("tickErrand"), id, done: z.boolean() }),
  z.strictObject({ do: z.literal("deleteErrand"), id }),
  z.strictObject({ do: z.literal("addLeave"), leave: z.strictObject({ who: id, from: changeDay, to: changeDay, start: time.nullable(), end: time.nullable() }) }),
  z.strictObject({ do: z.literal("answerLeave"), id, approved: z.boolean() }),
  z.strictObject({ do: z.literal("removeLeave"), id }),
  z.strictObject({ do: z.literal("addKit"), name: text(60), category: z.enum(KIT_CATEGORIES) }),
  z.strictObject({ do: z.literal("removeKit"), id }),
]);

export type Change = z.infer<typeof changeInput>;
export type ProjectInput = z.infer<typeof project>;
export type ShootInput = z.infer<typeof shoot>;
export type TaskInput = z.infer<typeof task>;
