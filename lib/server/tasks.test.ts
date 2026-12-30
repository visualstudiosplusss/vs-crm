import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { Refused } from "../changes.ts";
import { addDays } from "../schedule.ts";
import { seed } from "../seed.ts";
import type { Data, Task } from "../types.ts";
import { readActivity } from "./activity.ts";
import { makeChange, readData } from "./data.ts";
import { fillDatabase } from "./fill.ts";
import { startTestDb } from "./test-db.ts";

const today = "2026-12-29";
const now = `${today}T10:15`;
let pg: Awaited<ReturnType<typeof startTestDb>>;
let data: Data;

before(async () => { pg = await startTestDb(); });
after(() => pg?.stop());
beforeEach(async () => {
  await pg.sql("truncate users, clients, locations, shoots, kit_items, titles, history, rate_limits cascade");
  await fillDatabase(pg.db, seed(now));
  data = await readData(pg.db);
});

const user = (first: string) => data.users.find((u) => u.name.startsWith(first))!.id;
const shoot = (name = "Showroom reveal") => data.shoots.find((s) => s.name === name)!;
const task = (title: string) => shoot().tasks.find((t) => t.title === title)!;
const NAMES = { todo: "To do", doing: "In progress", review: "In review", done: "Done" };
type Status = keyof typeof NAMES;
const stage = (name: string) => shoot().stages.find((s) => s.name === name)!;
const statusOf = (t: Task) => (Object.keys(NAMES) as Status[]).find((key) => stage(NAMES[key]).id === t.stage);
const column = (status: Status) => shoot().tasks.filter((t) => statusOf(t) === status).map((t) => t.title);
const as = async (first: string, change: Record<string, unknown>) => {
  await makeChange(pg.db, user(first), change, now);
  data = await readData(pg.db);
};
const add = (title: string, fields: Record<string, unknown> = {}) => as("Ruwan", { do: "addTask", id: shoot().id, task: { title, ...fields } });
const move = (first: string, title: string, status: Status, more: Record<string, unknown> = {}) =>
  as(first, { do: "moveTask", id: shoot().id, task: task(title).id, stage: stage(NAMES[status]).id, before: null, ...more });
const refused = (work: Promise<unknown>, message?: RegExp) =>
  assert.rejects(work, (error: Error) => error instanceof Refused && (!message || message.test(error.message)) || assert.fail(`${error.name}: ${error.message}`));

// Showroom reveal has Dilan (creative), Leah (camera) and Sahan (helper). Eva and Ravi are editors.

test("a manager adds a task with an editor and a deadline, and it is saved", async () => {
  await add("Rough cut", { assignee: user("Eva"), start: "2027-01-04", due: "2027-01-08", priority: "high", details: "Two minutes" });
  const { id, stage: at, ...saved } = task("Rough cut");
  assert.deepEqual([!!id, at], [true, stage("To do").id]);
  assert.deepEqual(shoot().stages.map((s) => [s.name, !!s.done]), [["To do", false], ["In progress", false], ["In review", false], ["Done", true]]);
  assert.deepEqual(saved, { title: "Rough cut", assignee: user("Eva"), start: "2027-01-04", due: "2027-01-08", priority: "high", details: "Two minutes", comments: [] });
});

test("only managers and admins plan the work", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const id = shoot().id, taskId = task("Rough cut").id;
  for (const first of ["Eva", "Ravi", "Dilan", "Leah", "Sahan"]) {
    await refused(as(first, { do: "addTask", id, task: { title: "X" } }));
    await refused(as(first, { do: "addSteps", id }));
    await refused(as(first, { do: "editTask", id, task: taskId, fields: { due: "2027-02-01" } }));
    await refused(as(first, { do: "deleteTask", id, task: taskId }));
  }
  await as("Nadia", { do: "editTask", id, task: taskId, fields: { due: "2027-02-01", assignee: null } });
  assert.deepEqual([task("Rough cut").due, task("Rough cut").assignee], ["2027-02-01", undefined]);
  await as("Ruwan", { do: "deleteTask", id, task: taskId });
  assert.equal(task("Rough cut"), undefined);
});

test("the assigned person moves a task through every stage, and a manager can send it back with a comment", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  // Dilan, Leah and Sahan are on this shoot, but the task is not theirs.
  for (const first of ["Ravi", "Dilan", "Leah", "Sahan"]) await refused(move(first, "Rough cut", "doing"), /only the person assigned/i);
  await move("Eva", "Rough cut", "doing");
  await as("Eva", { do: "editTask", id: shoot().id, task: task("Rough cut").id, fields: { link: "https://example.com/cut-1" } });
  await move("Eva", "Rough cut", "review");

  await as("Ruwan", { do: "commentTask", id: shoot().id, task: task("Rough cut").id, text: "Shorter opening, please" });
  await move("Ruwan", "Rough cut", "doing");
  assert.deepEqual([statusOf(task("Rough cut")), task("Rough cut").comments.map((c) => [c.by, c.text])], ["doing", [[user("Ruwan"), "Shorter opening, please"]]]);

  await move("Eva", "Rough cut", "review");
  await move("Eva", "Rough cut", "done");
  assert.equal(statusOf(task("Rough cut")), "done");
});

test("dropping a card puts it exactly there, and the order stays", async () => {
  for (const title of ["A", "B", "C"]) await add(title);
  assert.deepEqual(column("todo"), ["A", "B", "C"]);
  await move("Ruwan", "C", "todo", { before: task("A").id });
  assert.deepEqual(column("todo"), ["C", "A", "B"]);
  await move("Ruwan", "A", "doing");
  await move("Ruwan", "B", "doing", { before: task("A").id });
  assert.deepEqual([column("todo"), column("doing")], [["C"], ["B", "A"]]);
  // The card it was dropped before has moved away in the meantime.
  await move("Ruwan", "C", "doing", { before: "00000000-0000-4000-8000-000000000000" });
  assert.deepEqual(column("doing"), ["B", "A", "C"]);
});

test("moves made at the same moment are both kept", async () => {
  for (const title of ["A", "B", "C", "D"]) await add(title);
  const id = shoot().id;
  await Promise.all(["A", "B", "C", "D"].map((title, i) =>
    makeChange(pg.db, user("Ruwan"), { do: "moveTask", id, task: task(title).id, stage: stage(i % 2 ? "In progress" : "In review").id, before: null }, now)));
  data = await readData(pg.db);
  assert.deepEqual([column("todo"), column("doing").sort(), column("review").sort()], [[], ["B", "D"], ["A", "C"]]);
});

test("the usual steps fill an empty board with deadlines after the last shoot day", async () => {
  await as("Ruwan", { do: "addSteps", id: shoot().id });
  const { tasks, endDate } = shoot();
  assert.ok(tasks.some((t) => t.title === "Rough cut") && tasks.some((t) => /review/i.test(t.title)));
  for (const t of tasks) assert.ok(t.start! > endDate && t.due! >= t.start!, t.title);
  assert.equal(tasks[0].start, addDays(endDate, 1));
  await refused(as("Ruwan", { do: "addSteps", id: shoot().id }), /already/i);
});

test("people on the project can comment, others cannot", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const say = (first: string) => as(first, { do: "commentTask", id: shoot().id, task: task("Rough cut").id, text: `Hi from ${first}` });
  for (const first of ["Eva", "Leah", "Dilan", "Ruwan", "Nadia"]) await say(first);
  for (const first of ["Ravi", "Omar"]) await refused(say(first));
  assert.deepEqual(task("Rough cut").comments.map((c) => c.text.slice(8)), ["Eva", "Leah", "Dilan", "Ruwan", "Nadia"]);
  assert.match(task("Rough cut").comments[0].at, /^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
});

test("bad tasks are refused", async () => {
  await add("Rough cut", { assignee: user("Eva"), start: "2027-01-04", due: "2027-01-08" });
  await refused(add("Late", { start: "2027-01-08", due: "2027-01-04" }), /deadline/i);
  await refused(add("Nobody", { assignee: "00000000-0000-4000-8000-000000000000" }), /account/i);
  await refused(add(""));
  await refused(add("Script", { link: "javascript:alert(1)" }));
  await refused(as("Ruwan", { do: "editTask", id: shoot().id, task: task("Rough cut").id, fields: { due: "2027-01-01" } }), /deadline/i);
  await refused(as("Ruwan", { do: "editTask", id: shoot().id, task: task("Rough cut").id, fields: { stage: stage("Done").id } }));
  await refused(as("Ruwan", { do: "moveTask", id: shoot("Spring menu").id, task: task("Rough cut").id, stage: stage("Done").id, before: null }), /no longer/i);
  await assert.rejects(pg.sql("update tasks set due_date = start_date - 1"), /dates/);
});

test("an archived project cannot change, and deleting it takes its tasks along", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const id = shoot().id;
  await as("Eva", { do: "commentTask", id, task: task("Rough cut").id, text: "On it" });
  await as("Ruwan", { do: "archive", id });
  await refused(move("Eva", "Rough cut", "review"), /restore/i);
  await as("Ruwan", { do: "deleteShoot", id });
  for (const table of ["stages", "tasks", "task_comments"]) assert.equal((await pg.sql(`select count(*) from ${table} ${table === "task_comments" ? "" : `where shoot_id = '${id}'`}`)).rows[0].count, "0");
});

test("history says who moved which task", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  await move("Eva", "Rough cut", "doing");
  const { rows } = await pg.sql("select h.action, h.subject, h.subject_name, h.before, h.after, u.name from history h join users u on u.id = h.actor_id order by h.id");
  assert.equal(rows[0].after.assignee, data.users.find((u) => u.id === user("Eva"))!.name);
  assert.deepEqual([rows[1].action, rows[1].subject, rows[1].subject_name, rows[1].before, rows[1].after, rows[1].name.split(" ")[0]],
    ["moveTask", "task", `${shoot().code} Rough cut`, { stage: "To do" }, { stage: "In progress" }, "Eva"]);
});

test("a photographer moves the tasks assigned to them, and no others", async () => {
  await add("Back up the footage", { assignee: user("Leah") });
  await add("Rough cut", { assignee: user("Eva") });
  await move("Leah", "Back up the footage", "doing");
  await move("Leah", "Back up the footage", "review");
  assert.equal(statusOf(task("Back up the footage")), "review");
  await refused(move("Leah", "Rough cut", "doing"));
  await refused(move("Eva", "Back up the footage", "doing"));
});

test("ending the last shoot day sets up the to-do list, once", async () => {
  const name = "Coffee origin story", { id, endDate } = shoot(name);
  const at = async (change: string, time: string) => { await makeChange(pg.db, user("Omar"), { do: change, id }, `${endDate}T${time}`); data = await readData(pg.db); };
  await at("startDay", "09:00");
  assert.equal(shoot(name).tasks.length, 0);
  await at("endDay", "15:00");
  const made = shoot(name).tasks;
  assert.ok(made.length > 3 && made.every((t) => t.stage === shoot(name).stages[0].id && t.due! > endDate));
  await at("undoDay", "15:01");
  await at("endDay", "15:30");
  assert.deepEqual(shoot(name).tasks, made);
});

test("a manager shapes the stages of a project", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const id = shoot().id;
  const names = () => shoot().stages.map((s) => s.name);
  await as("Ruwan", { do: "addStage", id, name: "Client review" });
  assert.deepEqual(names(), ["To do", "In progress", "In review", "Client review", "Done"]);
  await as("Eva", { do: "moveTask", id, task: task("Rough cut").id, stage: stage("Client review").id, before: null });
  await as("Ruwan", { do: "moveStage", id, stage: stage("Client review").id, before: stage("In review").id });
  await as("Ruwan", { do: "renameStage", id, stage: stage("In review").id, name: "Final review" });
  assert.deepEqual(names(), ["To do", "In progress", "Client review", "Final review", "Done"]);
  await as("Ruwan", { do: "addTask", id, stage: stage("Final review").id, task: { title: "Check credits" } });
  assert.equal(task("Check credits").stage, stage("Final review").id);
  await as("Ruwan", { do: "deleteTask", id, task: task("Check credits").id });

  await refused(as("Ruwan", { do: "deleteStage", id, stage: stage("Client review").id }), /move the tasks/i);
  await refused(as("Ruwan", { do: "deleteStage", id, stage: stage("Done").id }), /finished/i);
  await refused(as("Ruwan", { do: "addStage", id, name: "client REVIEW" }), /already/i);
  await as("Ruwan", { do: "deleteStage", id, stage: stage("Final review").id });
  assert.deepEqual(names(), ["To do", "In progress", "Client review", "Done"]);
  for (const first of ["Eva", "Dilan", "Leah"]) {
    await refused(as(first, { do: "addStage", id, name: "Mine" }));
    await refused(as(first, { do: "renameStage", id, stage: stage("To do").id, name: "Mine" }));
    await refused(as(first, { do: "deleteStage", id, stage: stage("In progress").id }));
  }
  // Another project's stages are its own, even for the database.
  await assert.rejects(pg.sql("update tasks set stage_id = $1 where shoot_id = $2", [shoot("Sunset campaign").stages[0].id, id]), /foreign key/);
});

test("an admin makes a title, and it works like the one it is based on", async () => {
  await as("Nadia", { do: "addTitle", name: "Photographer", role: "camera" });
  const title = data.titles[0];
  await refused(as("Nadia", { do: "addTitle", name: "photographer", role: "helper" }), /already exists/i);
  await refused(as("Nadia", { do: "addTitle", name: "Camera", role: "helper" }), /already exists/i);
  await refused(as("Nadia", { do: "addTitle", name: "Boss", role: "admin" }));
  await refused(as("Nadia", { do: "setRole", id: user("Sahan"), role: "helper", title: title.id }), /no longer exists/i);
  await as("Nadia", { do: "setRole", id: user("Sahan"), role: "camera", title: title.id });
  assert.deepEqual(data.users.find((u) => u.id === user("Sahan"))!.title, title);
  await as("Sahan", { do: "addKit", name: "Flash", category: "Light" });
  await refused(as("Nadia", { do: "removeTitle", id: title.id }), /Sahan/);
  await as("Nadia", { do: "setRole", id: user("Sahan"), role: "helper" });
  await as("Nadia", { do: "removeTitle", id: title.id });
  assert.deepEqual([data.titles, data.users.find((u) => u.id === user("Sahan"))!.title], [[], undefined]);
});

test("recent activity is for managers, and can be for one project", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  await move("Eva", "Rough cut", "doing");
  await as("Ruwan", { do: "setProposal", id: shoot("Spring menu").id, text: "Hi" });
  const code = shoot().code;
  const texts = async (first: string, id?: string) => (await readActivity(pg.db, user(first), id)).map((a) => a.text);
  assert.deepEqual(await texts("Ruwan"), [`wrote the proposal for ${shoot("Spring menu").code} Spring menu`, `moved ${code} Rough cut to In progress`, `added ${code} Rough cut`]);
  assert.deepEqual(await texts("Nadia", shoot().id), [`moved ${code} Rough cut to In progress`, `added ${code} Rough cut`]);
  for (const first of ["Eva", "Dilan", "Leah"]) assert.deepEqual(await texts(first), []);
});
