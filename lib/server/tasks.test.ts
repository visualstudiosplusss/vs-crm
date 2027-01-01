import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { Refused } from "../changes.ts";
import { addDays, localNow } from "../schedule.ts";
import { seed } from "../seed.ts";
import type { Data, Task } from "../types.ts";
import { readActivity, readDay } from "./activity.ts";
import { makeChange, readData } from "./data.ts";
import { fillDatabase } from "./fill.ts";
import { checkLogin } from "./login.ts";
import { startTestDb } from "./test-db.ts";

const today = "2026-12-29";
const now = `${today}T10:15`;
let pg: Awaited<ReturnType<typeof startTestDb>>;
let data: Data;

before(async () => { pg = await startTestDb(); });
after(() => pg?.stop());
beforeEach(async () => {
  await pg.sql("truncate users, spaces, projects, clients, locations, shoots, kit_items, titles, history, rate_limits cascade");
  await fillDatabase(pg.db, seed(now));
  // Its shooting is finished, so its cards can move.
  await pg.sql("update projects set step = 'editing' where name = 'Showroom reveal'");
  data = await readData(pg.db);
});

const user = (first: string) => data.users.find((u) => u.name.startsWith(first))!.id;
const project = (name = "Showroom reveal") => data.projects.find((p) => p.name === name)!;
const task = (title: string) => project().tasks.find((t) => t.title === title)!;
const NAMES = { todo: "To do", doing: "Rough cut", review: "Client review", done: "Published" };
type Status = keyof typeof NAMES;
const stage = (name: string) => project().stages.find((s) => s.name === name)!;
const statusOf = (t: Task) => (Object.keys(NAMES) as Status[]).find((key) => stage(NAMES[key]).id === t.stage);
const column = (status: Status) => project().tasks.filter((t) => statusOf(t) === status).map((t) => t.title);
const as = async (first: string, change: Record<string, unknown>) => {
  await makeChange(pg.db, user(first), change, now);
  data = await readData(pg.db);
};
const add = (title: string, fields: Record<string, unknown> = {}) => as("Ruwan", { do: "addTask", id: project().id, task: { title, ...fields } });
const move = (first: string, title: string, status: Status, more: Record<string, unknown> = {}) =>
  as(first, { do: "moveTask", id: project().id, task: task(title).id, stage: stage(NAMES[status]).id, before: null, ...more });
const refused = (work: Promise<unknown>, message?: RegExp) =>
  assert.rejects(work, (error: Error) => error instanceof Refused && (!message || message.test(error.message)) || assert.fail(`${error.name}: ${error.message}`));

// Showroom reveal has Dilan (creative), Leah (camera) and Sahan (helper). Eva and Ravi are editors.

test("a manager adds a task with an editor and a deadline, and it is saved", async () => {
  await add("Rough cut", { assignee: user("Eva"), start: "2027-01-04", due: "2027-01-08", priority: "high", details: "Two minutes" });
  const { id, stage: at, ...saved } = task("Rough cut");
  assert.deepEqual([!!id, at], [true, stage("To do").id]);
  assert.deepEqual(project().stages.map((s) => [s.name, !!s.done]), [["To do", false], ["Rough cut", false], ["Client review", false], ["Final cut", false], ["Final approval", false], ["Published", true]]);
  assert.deepEqual(saved, { title: "Rough cut", assignee: user("Eva"), start: "2027-01-04", due: "2027-01-08", priority: "high", details: "Two minutes", todos: [], comments: [] });
});

test("only managers and admins plan the work", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const id = project().id, taskId = task("Rough cut").id;
  for (const first of ["Eva", "Ravi", "Dilan", "Leah", "Sahan"]) {
    await refused(as(first, { do: "addTask", id, task: { title: "X" } }));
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
  await as("Eva", { do: "editTask", id: project().id, task: task("Rough cut").id, fields: { link: "https://example.com/cut-1" } });
  await move("Eva", "Rough cut", "review");

  await as("Ruwan", { do: "commentTask", id: project().id, task: task("Rough cut").id, text: "Shorter opening, please" });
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
  const id = project().id;
  await Promise.all(["A", "B", "C", "D"].map((title, i) =>
    makeChange(pg.db, user("Ruwan"), { do: "moveTask", id, task: task(title).id, stage: stage(i % 2 ? "Rough cut" : "Client review").id, before: null }, now)));
  data = await readData(pg.db);
  assert.deepEqual([column("todo"), column("doing").sort(), column("review").sort()], [[], ["B", "D"], ["A", "C"]]);
});

test("people on the project can comment, others cannot", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const say = (first: string) => as(first, { do: "commentTask", id: project().id, task: task("Rough cut").id, text: `Hi from ${first}` });
  for (const first of ["Eva", "Leah", "Dilan", "Ruwan", "Nadia"]) await say(first);
  for (const first of ["Ravi", "Omar"]) await refused(say(first));
  assert.deepEqual(task("Rough cut").comments.map((c) => c.text.slice(8)), ["Eva", "Leah", "Dilan", "Ruwan", "Nadia"]);
  assert.match(task("Rough cut").comments[0].at, /^\d{4}-\d\d-\d\dT\d\d:\d\d$/);
});

test("a manager puts to-dos on a card, and whoever has the card ticks them", async () => {
  await add("Reel 1", { assignee: user("Eva") });
  const id = project().id, on = { id, task: task("Reel 1").id };
  for (const text of ["Pick music", "Add subtitles"]) await as("Ruwan", { do: "addTodo", ...on, text });
  const todo = (text: string) => task("Reel 1").todos.find((t) => t.text === text)!;
  await as("Eva", { do: "tickTodo", ...on, todo: todo("Pick music").id, done: true });
  assert.deepEqual(task("Reel 1").todos.map((t) => [t.text, t.done]), [["Pick music", true], ["Add subtitles", false]]);
  for (const first of ["Eva", "Ravi", "Leah"]) {
    await refused(as(first, { do: "addTodo", ...on, text: "X" }));
    await refused(as(first, { do: "removeTodo", ...on, todo: todo("Pick music").id }));
  }
  await refused(as("Ravi", { do: "tickTodo", ...on, todo: todo("Add subtitles").id, done: true }), /only the person assigned/i);
  await refused(as("Ruwan", { do: "addTodo", ...on, text: "  " }));
  // Moving the card keeps its list.
  await move("Eva", "Reel 1", "doing");
  await as("Eva", { do: "tickTodo", ...on, todo: todo("Pick music").id, done: false });
  await as("Ruwan", { do: "removeTodo", ...on, todo: todo("Add subtitles").id });
  assert.deepEqual(task("Reel 1").todos.map((t) => [t.text, t.done]), [["Pick music", false]]);
  await as("Ruwan", { do: "deleteTask", ...on });
  assert.equal((await pg.sql("select count(*) from todos")).rows[0].count, "0");
});

test("bad tasks are refused", async () => {
  await add("Rough cut", { assignee: user("Eva"), start: "2027-01-04", due: "2027-01-08" });
  await refused(add("Late", { start: "2027-01-08", due: "2027-01-04" }), /due date/i);
  await refused(add("Nobody", { assignee: "00000000-0000-4000-8000-000000000000" }), /account/i);
  await refused(add(""));
  await refused(add("Script", { link: "javascript:alert(1)" }));
  await refused(as("Ruwan", { do: "editTask", id: project().id, task: task("Rough cut").id, fields: { due: "2027-01-01" } }), /due date/i);
  await refused(as("Ruwan", { do: "editTask", id: project().id, task: task("Rough cut").id, fields: { stage: stage("Published").id } }));
  await refused(as("Ruwan", { do: "moveTask", id: project("Spring menu").id, task: task("Rough cut").id, stage: stage("Published").id, before: null }), /no longer/i);
  await assert.rejects(pg.sql("update tasks set due_date = start_date - 1"), /dates/);
});

test("an archived project cannot change, and deleting it takes its tasks along", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const id = project().id;
  await as("Eva", { do: "commentTask", id, task: task("Rough cut").id, text: "On it" });
  await as("Ruwan", { do: "archiveProject", id });
  await refused(move("Eva", "Rough cut", "review"), /restore/i);
  await as("Ruwan", { do: "deleteProject", id });
  for (const table of ["stages", "tasks", "task_comments"]) assert.equal((await pg.sql(`select count(*) from ${table} ${table === "task_comments" ? "" : `where project_id = '${id}'`}`)).rows[0].count, "0");
});

test("history says who moved which task", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  await move("Eva", "Rough cut", "doing");
  const { rows } = await pg.sql("select h.action, h.subject, h.subject_name, h.before, h.after, u.name from history h join users u on u.id = h.actor_id order by h.id");
  assert.equal(rows[0].after.assignee, data.users.find((u) => u.id === user("Eva"))!.name);
  assert.deepEqual([rows[1].action, rows[1].subject, rows[1].subject_name, rows[1].before, rows[1].after, rows[1].name.split(" ")[0]],
    ["moveTask", "task", `${project().name}: Rough cut`, { stage: "To do" }, { stage: "Rough cut" }, "Eva"]);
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

test("a manager shapes the stages of a project", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  const id = project().id;
  const names = () => project().stages.map((s) => s.name);
  await as("Ruwan", { do: "addStage", id, name: "Colour", review: false });
  assert.deepEqual(names(), ["To do", "Rough cut", "Client review", "Final cut", "Final approval", "Colour", "Published"]);
  await as("Eva", { do: "moveTask", id, task: task("Rough cut").id, stage: stage("Colour").id, before: null });
  await as("Ruwan", { do: "moveColumn", id, column: stage("Colour").id, before: stage("Final cut").id });
  await as("Ruwan", { do: "editStage", id, stage: stage("Final cut").id, name: "Sound", review: false });
  assert.deepEqual(names(), ["To do", "Rough cut", "Client review", "Colour", "Sound", "Final approval", "Published"]);
  await as("Ruwan", { do: "addTask", id, stage: stage("Sound").id, task: { title: "Check credits" } });
  assert.equal(task("Check credits").stage, stage("Sound").id);
  await as("Ruwan", { do: "deleteTask", id, task: task("Check credits").id });

  await refused(as("Ruwan", { do: "deleteStage", id, stage: stage("Published").id }), /finished/i);
  await refused(as("Ruwan", { do: "addStage", id, name: "COLOUR", review: false }), /already/i);
  await as("Ruwan", { do: "deleteStage", id, stage: stage("Sound").id });
  assert.deepEqual(names(), ["To do", "Rough cut", "Client review", "Colour", "Final approval", "Published"]);
  for (const first of ["Eva", "Dilan", "Leah"]) {
    await refused(as(first, { do: "addStage", id, name: "Mine", review: false }));
    await refused(as(first, { do: "editStage", id, stage: stage("To do").id, name: "Mine", review: false }));
    await refused(as(first, { do: "deleteStage", id, stage: stage("Rough cut").id }));
  }
  // Tasks in a removed stage go to the one before it, or from the first to the next.
  await as("Ruwan", { do: "deleteStage", id, stage: stage("Colour").id });
  assert.equal(statusOf(task("Rough cut")), "review");
  await as("Ruwan", { do: "moveTask", id, task: task("Rough cut").id, stage: stage("To do").id, before: null });
  await as("Nadia", { do: "deleteStage", id, stage: stage("To do").id });
  assert.equal(task("Rough cut").stage, stage("Rough cut").id);
  for (const name of ["Rough cut", "Client review"]) await as("Ruwan", { do: "deleteStage", id, stage: stage(name).id });
  await refused(as("Ruwan", { do: "deleteStage", id, stage: stage("Final approval").id }), /at least one stage/i);
  // Another project's stages are its own, even for the database.
  await assert.rejects(pg.sql("update tasks set stage_id = $1 where project_id = $2", [project("Sunset campaign").stages[0].id, id]), /foreign key/);
});

test("an admin makes a title, and it works like the one it is based on", async () => {
  await as("Nadia", { do: "addTitle", name: "Photographer", role: "camera", rules: ["kit"] });
  const title = data.titles[0];
  await refused(as("Nadia", { do: "addTitle", name: "photographer", role: "helper", rules: [] }), /already exists/i);
  await refused(as("Nadia", { do: "addTitle", name: "Camera", role: "helper", rules: [] }), /already exists/i);
  await refused(as("Nadia", { do: "addTitle", name: "Boss", role: "admin", rules: [] }));
  await refused(as("Nadia", { do: "setRole", id: user("Sahan"), role: "helper", title: title.id }), /no longer exists/i);
  await as("Nadia", { do: "setRole", id: user("Sahan"), role: "camera", title: title.id });
  assert.deepEqual(data.users.find((u) => u.id === user("Sahan"))!.title, title);
  await as("Sahan", { do: "addKit", name: "Flash", category: "Light" });
  await refused(as("Nadia", { do: "removeTitle", id: title.id }), /Sahan/);
  await as("Nadia", { do: "setRole", id: user("Sahan"), role: "helper" });
  await as("Nadia", { do: "removeTitle", id: title.id });
  assert.deepEqual([data.titles, data.users.find((u) => u.id === user("Sahan"))!.title], [[], undefined]);
});

test("a role an admin made can do what its rules say, and nothing else", async () => {
  await as("Nadia", { do: "addTitle", name: "Studio lead", role: "editor", rules: ["see", "tasks"] });
  const title = data.titles[0], p = data.projects.find((x) => x.stages.length && !x.archived)!;
  const add = { do: "addTask", id: p.id, task: { title: "From the lead" } }, space = { do: "addSpace", name: "Lead" };
  await refused(as("Sahan", add), /role does not allow/);
  await as("Nadia", { do: "setRole", id: user("Sahan"), role: "editor", title: title.id });
  await as("Sahan", add);
  for (const change of [space, { do: "archiveProject", id: p.id }, { do: "addKit", name: "Lamp", category: "Light" }]) await refused(as("Sahan", change), /role does not allow/);
  // Nobody but an admin changes the rules, whatever theirs are.
  await refused(as("Sahan", { do: "editTitle", id: title.id, name: "Studio lead", rules: ["projects"] }), /role does not allow/);
  await refused(as("Nadia", { do: "editTitle", id: title.id, name: "Studio lead", rules: ["accounts"] }));
  await as("Nadia", { do: "editTitle", id: title.id, name: "Space keeper", rules: ["projects"] });
  assert.deepEqual(data.users.find((u) => u.id === user("Sahan"))!.title, { ...title, name: "Space keeper", rules: ["projects"] });
  await as("Sahan", space);
  await refused(as("Sahan", add), /role does not allow/);
});

test("someone can have a second role, but never a second way to be admin", async () => {
  const id = user("Eva");
  await refused(as("Ruwan", { do: "setAlso", id, also: ["camera"] }));
  await as("Nadia", { do: "setAlso", id, also: ["camera", "editor", "camera"] });
  assert.deepEqual(data.users.find((u) => u.id === id)!.also, ["camera"]);
  await as("Eva", { do: "addKit", name: "Second body", category: "Camera" });
  for (const role of ["admin", "manager"]) await refused(as("Nadia", { do: "setAlso", id, also: [role] }));
  // A new main role that was a second one is not counted twice.
  await as("Nadia", { do: "setRole", id, role: "camera" });
  assert.equal(data.users.find((u) => u.id === id)!.also, undefined);
  await as("Nadia", { do: "setRole", id, role: "editor" });
  await refused(as("Eva", { do: "addKit", name: "Third body", category: "Camera" }));
});

test("a deleted account loses its sign-in and open work, and keeps its name on what is finished", async () => {
  const id = user("Eva"), open = () => data.projects.flatMap((p) => p.tasks.filter((task) => task.assignee === id && !p.stages.find((s) => s.id === task.stage)!.done));
  assert.ok(open().length > 0);
  await refused(as("Ruwan", { do: "removeUser", id }));
  await refused(as("Nadia", { do: "removeUser", id: user("Nadia") }), /Another admin/);
  await as("Nadia", { do: "removeUser", id });
  const gone = data.users.find((u) => u.id === id)!;
  assert.deepEqual([gone.removed, gone.name.startsWith("Eva"), open().length], [true, true, 0]);
  assert.equal(await pg.db.password.count({ where: { userId: id } }), 0);
  await refused(as("Nadia", { do: "setRole", id, role: "camera" }), /no longer exists/);
  await refused(as("Nadia", { do: "setPassword", id, password: "a new password 1" }), /no longer exists/);
  await refused(as("Eva", { do: "addKit", name: "Lamp", category: "Light" }));
  const p = data.projects.find((x) => x.tasks.length)!;
  await refused(as("Ruwan", { do: "editTask", id: p.id, task: p.tasks[0].id, fields: { assignee: id } }), /no longer has an account/);
  // The address is free again, for a new person.
  await as("Nadia", { do: "addUser", name: "Eva Two", email: "eva@example.com", role: "editor", password: "a new password 1" });
  assert.equal(data.users.filter((u) => u.email === "eva@example.com").length, 1);
});

test("a name gets work before it has an account, and keeps it when an admin makes one", async () => {
  await refused(as("Eva", { do: "addName", name: "Sam", role: "editor" }));
  await refused(as("Ruwan", { do: "addName", name: "Sam", role: "manager" } as never));
  await as("Ruwan", { do: "addName", name: "Sam", role: "editor" });
  const sam = () => data.users.find((u) => u.name === "Sam")!;
  const id = sam().id;
  assert.equal(sam().noAccount, true);
  await refused(as("Ruwan", { do: "addName", name: "sam", role: "camera" }), /already on the list/);
  await add("Teaser", { assignee: id });
  // Nothing to sign in with, and only an admin can change that.
  assert.equal(await checkLogin(pg.db, sam().email, ""), undefined);
  await refused(as("Nadia", { do: "setPassword", id, password: "long enough 1" }), /no longer exists/);
  await refused(as("Ruwan", { do: "giveAccount", id, email: "sam@example.com", role: "editor", password: "long enough 1" }));
  await refused(as("Nadia", { do: "giveAccount", id, email: "eva@example.com", role: "editor", password: "long enough 1" }), /already has an account/);
  await refused(as("Nadia", { do: "addUser", name: "Sam", email: "sam@example.com", role: "editor", password: "long enough 1" }), /Make account/);
  await as("Nadia", { do: "giveAccount", id, email: "Sam@example.com", role: "camera", also: ["editor"], password: "long enough 1" });
  assert.deepEqual([sam().id, sam().email, sam().role, sam().also, sam().noAccount], [id, "sam@example.com", "camera", ["editor"], undefined]);
  assert.equal(data.projects.flatMap((p) => p.tasks).find((t) => t.title === "Teaser")!.assignee, id);
  assert.equal((await checkLogin(pg.db, "sam@example.com", "long enough 1"))?.id, id);
  await refused(as("Nadia", { do: "giveAccount", id, email: "sam2@example.com", role: "editor", password: "long enough 1" }), /already has an account/);
});

test("to-dos without a project: your own, and those a manager gives", async () => {
  // Done ones are read back for 30 days, counted from the real date.
  const today = localNow();
  const act = (first: string, change: Record<string, unknown>) => makeChange(pg.db, user(first), change, today);
  const seen = async (first: string) => (await readData(pg.db, user(first))).errands.map((e) => e.text);
  const [eva, ravi] = [user("Eva"), user("Ravi")];
  const own = await act("Eva", { do: "addErrand", errand: { text: "Buy batteries", who: eva, due: null } });
  assert.deepEqual(own.notices, []);
  const only = /Only project managers/;
  await refused(act("Eva", { do: "addErrand", errand: { text: "X", who: ravi, due: null } }), only);
  await refused(act("Eva", { do: "addErrand", errand: { text: "X", who: null, due: null } }), only);
  await refused(act("Eva", { do: "editErrand", id: own.id, errand: { text: "X", who: ravi, due: null } }), only);
  const given = await act("Ruwan", { do: "addErrand", errand: { text: "Call the printer", who: eva, due: "2027-01-05" } });
  assert.deepEqual(given.notices.map((n) => [n.to, n.body]), [[[eva], "Due 5 Jan, from Ruwan Silva"]]);

  assert.deepEqual([await seen("Eva"), await seen("Ravi"), await seen("Ruwan")], [["Buy batteries", "Call the printer"], [], ["Buy batteries", "Call the printer"]]);
  // What someone was given they tick off, but do not change.
  await refused(act("Eva", { do: "editErrand", id: given.id, errand: { text: "X", who: eva, due: null } }));
  await refused(act("Eva", { do: "deleteErrand", id: given.id }));
  for (const change of [{ do: "tickErrand", done: true }, { do: "deleteErrand" }]) await refused(act("Ravi", { ...change, id: own.id }));
  assert.deepEqual((await act("Eva", { do: "tickErrand", id: given.id, done: true })).notices.map((n) => n.to), [[user("Ruwan")]]);
  await act("Ruwan", { do: "editErrand", id: own.id, errand: { text: "Buy tape", who: ravi, due: null } });
  assert.deepEqual([await seen("Ravi"), await seen("Eva")], [["Buy tape"], ["Buy tape", "Call the printer"]]);

  // Open ones wait for someone else when an account goes, finished ones keep the name.
  await act("Nadia", { do: "removeUser", id: ravi });
  await act("Nadia", { do: "removeUser", id: eva });
  assert.deepEqual((await readData(pg.db)).errands.map((e) => [e.who, !!e.done]), [[undefined, false], [eva, true]]);
  await act("Nadia", { do: "tickErrand", id: given.id, done: false });
  await act("Nadia", { do: "deleteErrand", id: own.id });
  assert.deepEqual((await readData(pg.db)).errands.map((e) => [e.text, e.who]), [["Call the printer", undefined]]);
});

test("spaces: people see and manage only their own, and what they work on elsewhere", async () => {
  const [brands, social] = ["Brands", "Social media"].map((name) => data.spaces.find((s) => s.name === name)!.id);
  const spring = project("Spring menu"), reveal = project();
  assert.deepEqual([spring.space, reveal.space], [social, social]);
  const names = async (first: string) => { const seen = await readData(pg.db, user(first)); return { projects: seen.projects.map((p) => p.space), shoots: seen.shoots.map((s) => s.space), spaces: seen.spaces.map((s) => s.name), hidden: seen.hidden ?? [] }; };
  await refused(as("Ruwan", { do: "joinSpace", id: user("Ruwan"), space: social, on: false }), /Only admins/);
  for (const first of ["Ruwan", "Eva"]) await as("Nadia", { do: "joinSpace", id: user(first), space: social, on: false });
  const ruwan = await names("Ruwan");
  assert.ok(ruwan.projects.length && ruwan.projects.every((s) => s === brands) && ruwan.shoots.every((s) => s === brands));
  assert.deepEqual(ruwan.spaces, ["Brands"]);
  // They still learn who is taken elsewhere, but not for what.
  assert.ok(ruwan.hidden.length && ruwan.hidden.every((s) => s.name === "Another space's shoot" && !s.client && !s.location && !s.project));
  assert.ok((await names("Nadia")).projects.includes(social));
  // Nothing there can be changed, from any side.
  const shoot = data.shoots.find((s) => s.project === reveal.id)!;
  for (const change of [{ do: "addTask", id: reveal.id, task: { title: "X" } }, { do: "archiveProject", id: spring.id }, { do: "archive", id: shoot.id }, { do: "renameSpace", id: social, name: "Mine" }, { do: "deleteSpace", id: social },
    { do: "editProject", id: project("Tea harvest").id, project: { space: social } }, { do: "commentTask", id: reveal.id, task: reveal.tasks[0]?.id ?? user("Eva"), text: "Hi" }]) await refused(as("Ruwan", change));
  // Work in another space brings its project into view, and only that one.
  assert.ok(!(await names("Eva")).projects.includes(social));
  await as("Nadia", { do: "addTask", id: reveal.id, task: { title: "Cut it", assignee: user("Eva") } });
  assert.deepEqual((await names("Eva")).projects.filter((s) => s === social).length, 1);
  assert.deepEqual((await readActivity(pg.db, user("Ruwan"))).filter((a) => a.name.includes("Cut it")), []);
  // Back in, and at home in a space they make.
  await as("Nadia", { do: "joinSpace", id: user("Ruwan"), space: social, on: true });
  await as("Ruwan", { do: "addTask", id: reveal.id, task: { title: "Mine again" } });
  await as("Ruwan", { do: "addSpace", name: "Music" });
  assert.ok((await names("Ruwan")).spaces.includes("Music") && !(await names("Ravi")).spaces.includes("Music"));
});

test("leave: whole days and short leave, your own or by a manager", async () => {
  const [eva, ravi] = [user("Eva"), user("Ravi")];
  const day = localNow().slice(0, 10), plus = (days: number) => addDays(day, days);
  const act = (first: string, change: Record<string, unknown>) => makeChange(pg.db, user(first), change, `${day}T08:00`);
  const leave = (who: string, from: number, to = from, start: string | null = null, end: string | null = null) => ({ do: "addLeave", leave: { who, from: plus(from), to: plus(to), start, end } });
  const seen = async (first: string) => (await readData(pg.db, user(first))).leaves.map(({ who, from, to, start, end }) => [who, from, to, start, end]);
  const { id, notices } = await act("Eva", leave(eva, 40, 42));
  assert.deepEqual(notices.map((n) => n.title), ["Eva Mendis asks for leave"]);
  assert.ok(notices[0].to.includes(user("Ruwan")) && !notices[0].to.includes(eva));
  await refused(act("Eva", leave(ravi, 40)), /Only project managers/);
  await act("Ruwan", leave(ravi, 41, 41, "09:00", "11:00"));
  await act("Ruwan", leave(ravi, 41, 41, "11:00", "12:30"));
  for (const [change, why] of [[leave(ravi, 41), /already/], [leave(ravi, 41, 41, "10:00", "11:30"), /already/], [leave(eva, 42, 44), /already/], [leave(eva, 50, 49), /last day/], [leave(eva, 50, 51, "09:00", "10:00"), /one day/], [leave(eva, 50, 50, "10:00", "09:00"), /end time/], [leave(eva, 50, 50, "10:00"), /both/]] as const) await refused(act("Nadia", change), why);
  // It waits for a project manager or admin, and is answered once.
  const status = async () => (await readData(pg.db, eva)).leaves.map((l) => l.status);
  assert.deepEqual(await status(), ["pending"]);
  await refused(act("Eva", { do: "answerLeave", id, approved: true }), /Only project managers and admins/);
  assert.deepEqual((await act("Ruwan", { do: "answerLeave", id, approved: true })).notices.filter((n) => n.to.includes(eva)).map((n) => n.title), ["Your leave is approved"]);
  assert.deepEqual(await status(), ["approved"]);
  await refused(act("Nadia", { do: "answerLeave", id, approved: false }), /already approved/);
  // What was declined no longer stands in the way.
  const no = await act("Eva", leave(eva, 60));
  assert.equal((await act("Nadia", { do: "answerLeave", id: no.id, approved: false })).notices[0].title, "Your leave is declined");
  const again = await act("Eva", leave(eva, 60));
  assert.deepEqual(await status(), ["approved", "declined", "pending"]);
  for (const gone of [no.id, again.id]) await act("Eva", { do: "removeLeave", id: gone });
  assert.ok((await readData(pg.db, user("Ruwan"))).leaves.every((l) => l.status === "approved"), "what a manager adds is approved");
  // Only those who plan see everyone's.
  assert.deepEqual(await seen("Eva"), [[eva, plus(40), plus(42), undefined, undefined]]);
  assert.deepEqual((await seen("Ruwan")).length, 3);
  assert.deepEqual((await seen("Ravi"))[0], [ravi, plus(41), plus(41), "09:00", "11:00"]);
  await refused(act("Ravi", { do: "removeLeave", id }));
  await act("Eva", { do: "removeLeave", id });
  assert.deepEqual(await seen("Eva"), []);
  // Managers hear when it falls on a shoot.
  const shoot = data.shoots.find((s) => s.crew.camera && !s.archived && s.date > today)!;
  const told = await makeChange(pg.db, user("Ruwan"), { do: "addLeave", leave: { who: shoot.crew.camera, from: shoot.date, to: shoot.date, start: null, end: null } }, now);
  assert.ok(told.notices.some((n) => n.body.includes(`Booked on ${shoot.name}`)));
});

test("the daily report has what everyone did that day, for admins only", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  await move("Eva", "Rough cut", "done");
  await makeChange(pg.db, user("Eva"), { do: "addErrand", errand: { text: "Buy tape", who: user("Eva"), due: null } }, now);
  const day = localNow().slice(0, 10), nadia = user("Nadia");
  const told = async (of: string, who = nadia) => (await readDay(pg.db, who, of)).map((a) => [a.by, a.verb, a.to]);
  assert.deepEqual(await told(day), [[user("Eva"), "added the to-do", undefined], [user("Eva"), "moved", "Published"], [user("Ruwan"), "added", undefined]]);
  // Midnight is the studio's: the first minute of a day is in, the minute before it is the day before.
  const before = addDays(day, -5);
  for (const at of [`${before}T00:00+05:30`, `${addDays(before, -1)}T23:59+05:30`]) await pg.sql("insert into history (at, actor_id, action, subject, subject_id, subject_name, before, after) values ($1, $2, 'addTask', 'task', gen_random_uuid(), 'X', '{}', '{}')", [new Date(at), nadia]);
  assert.deepEqual([(await told(before)).length, (await told(addDays(before, -1))).length, (await told(addDays(before, 1))).length], [1, 1, 0]);
  for (const first of ["Ruwan", "Eva"]) assert.deepEqual(await told(day, user(first)), []);
});

test("managers see all activity, others only that of projects they work on", async () => {
  await add("Rough cut", { assignee: user("Eva") });
  await move("Eva", "Rough cut", "doing");
  await as("Ruwan", { do: "setProposal", id: project("Spring menu").id, text: "Hi" });
  const name = `${project().name}: Rough cut`, spring = "wrote the proposal for Spring menu", moved = `moved ${name} to Rough cut`, added = `added ${name}`;
  const seen = async (first: string, only?: string) => (await readActivity(pg.db, user(first), only)).map((a) => `${a.verb} ${a.name}${a.to ? ` to ${a.to}` : ""}`);
  assert.deepEqual(await seen("Ruwan"), [spring, moved, added]);
  assert.deepEqual(await seen("Nadia", project().id), [moved, added]);
  for (const { id: who, name: full, role } of data.users) {
    if (role === "admin" || role === "manager") continue;
    const on = (p: ReturnType<typeof project>) => p.creative === who || p.tasks.some((x) => x.assignee === who) || data.shoots.some((s) => s.project === p.id && Object.values(s.crew).includes(who));
    assert.deepEqual(await seen(full), [...(on(project("Spring menu")) ? [spring] : []), ...(on(project()) ? [moved, added] : [])], full);
  }
  // Asking for a project they are not on gives nothing.
  assert.deepEqual(await seen("Eva", project("Spring menu").id), []);
  assert.equal((await readActivity(pg.db, user("Eva")))[0].href, `/projects/${project().id}/board?task=${task("Rough cut").id}`);
});
