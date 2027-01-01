import { columnsOf, sharedSteps, stepName } from "../projects.ts";
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { Refused } from "../changes.ts";
import { seed } from "../seed.ts";
import type { Data } from "../types.ts";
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
  await pg.sql("truncate users, spaces, projects, clients, locations, shoots, kit_items, titles, history, rate_limits cascade");
  await fillDatabase(pg.db, seed(now));
  data = await readData(pg.db);
});

const user = (first: string) => data.users.find((u) => u.name.startsWith(first))!.id;
const project = (name: string) => data.projects.find((p) => p.name === name)!;
const shoot = (name: string) => data.shoots.find((s) => s.name === name)!;
const as = async (first: string, change: Record<string, unknown>, at = now) => {
  const result = await makeChange(pg.db, user(first), change, at);
  data = await readData(pg.db);
  return result;
};
const refused = (work: Promise<unknown>, message?: RegExp) =>
  assert.rejects(work, (error: Error) => error instanceof Refused && (!message || message.test(error.message)) || assert.fail(`${error.name}: ${error.message}`));
const brief = (more: Record<string, unknown> = {}) => ({
  name: "Launch", client: "Orbit Labs", space: data.spaces[0].id, steps: ["proposal", "approval", "shooting", "editing"], scope: "One film, two reels", creative: user("Mina"), ...more,
});
const WEB = { steps: ["proposal", "approval", "editing"], names: { editing: "Building", published: "Launched" }, columns: ["To do", "In progress", "Testing", "Client review", "Live"], deliver: ["Page"] };
const EDITS = ["Rough cut", "Client review", "Final cut", "Final approval"];
const start = (more = {}, columns = ["To do", ...EDITS, "Published"], deliver = ["Commercial", "Reel 1", "Reel 2"]) => as("Ruwan", { do: "createProject", project: brief(more), columns, deliver });
const finish = (first: string) => as(first, { do: "finishStep", id: project("Launch").id, step: project("Launch").step });
const plan = (more: Record<string, unknown> = {}) => ({ project: project("Launch").id, code: "VS-0900", name: "Day one", location: "Kandy", date: "2027-03-01", endDate: "2027-03-01", call: "09:00", wrap: "17:00", crew: { camera: user("Omar") }, ...more });

test("a full project goes from proposal to published, with corrections and two shoots a week apart", async () => {
  await start();
  const id = project("Launch").id;
  assert.deepEqual([project("Launch").step, project("Launch").tasks.map((t) => t.title), project("Launch").stages.map((s) => s.name)],
    ["proposal", ["Commercial", "Reel 1", "Reel 2"], ["To do", ...EDITS, "Published"]]);
  await refused(finish("Mina"), /proposal/i);
  await as("Mina", { do: "setProposal", id, text: "Open on the logo." });
  await refused(finish("Dilan"));
  await finish("Mina");

  await refused(as("Ruwan", { do: "createShoot", shoot: plan() }), /client approves/i);
  await refused(finish("Ruwan"), /client/i);
  await refused(as("Mina", { do: "reviewProposal", id, approved: true, text: "" }));
  await refused(as("Ruwan", { do: "reviewProposal", id, approved: false, text: "" }), /changed/i);
  await as("Ruwan", { do: "reviewProposal", id, approved: false, text: "No logo first" });
  assert.equal(project("Launch").step, "proposal");
  await finish("Mina");
  await as("Ruwan", { do: "reviewProposal", id, approved: true, text: "" });
  assert.deepEqual([project("Launch").step, project("Launch").reviews.map((r) => [r.approved, r.text])], ["shooting", [[false, "No logo first"], [true, ""]]]);

  await refused(finish("Ruwan"), /dates first/i);
  // Only a photographer, on two days a week apart.
  await as("Ruwan", { do: "createShoot", shoot: plan() });
  await as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0901", name: "Day two", date: "2027-03-08", endDate: "2027-03-08", crew: { camera: user("Omar"), helper: user("Priya") } }) });
  assert.equal(shoot("Day one").client, "Orbit Labs");
  const work = async (name: string) => { for (const [what, time] of [["startDay", "09:00"], ["endDay", "15:00"]]) await as("Omar", { do: what, id: shoot(name).id }, `${shoot(name).date}T${time}`); };
  await work("Day one");
  await refused(finish("Ruwan"), /days left/i);
  await work("Day two");
  await finish("Ruwan");
  assert.equal(project("Launch").step, "editing");

  await refused(finish("Ruwan"), /every task/i);
  const last = project("Launch").stages.at(-1)!.id;
  for (const t of project("Launch").tasks) await as("Ruwan", { do: "moveTask", id, task: t.id, stage: last, before: null });
  await finish("Ruwan");
  assert.equal(project("Launch").step, "published");
  await as("Ruwan", { do: "stepBack", id, step: "published" });
  assert.equal(project("Launch").step, "editing");
});

test("a project has only the steps it was given, in that order", async () => {
  await start({ steps: ["shooting"], creative: null }, ["To do", "In progress", "Done"], ["Photos"]);
  assert.deepEqual([project("Launch").step, project("Launch").steps, project("Launch").stages.map((s) => s.name)], ["shooting", ["shooting"], ["To do", "In progress", "Done"]]);
  await as("Ruwan", { do: "createShoot", shoot: plan() });
  const id = project("Launch").id;
  await refused(as("Ruwan", { do: "editProject", id, project: { steps: ["editing"] } }), /has shoots/i);
  await as("Ruwan", { do: "editProject", id, project: { steps: ["editing", "shooting"] } });
  assert.deepEqual(project("Launch").steps, ["editing", "shooting"]);
  await start({ name: "Reels only", steps: ["editing"] });
  await refused(as("Ruwan", { do: "createShoot", shoot: plan({ project: project("Reels only").id, code: "VS-0902" }) }), /step for shoots/i);
  await refused(start({ steps: [] }));
  await assert.rejects(pg.sql("update projects set step = 'approval' where id = $1", [id]), /ticked/);
});

test("unticking the step a project is at takes it to the next one", async () => {
  await start();
  await as("Ruwan", { do: "editProject", id: project("Launch").id, project: { steps: ["shooting", "editing"] } });
  assert.equal(project("Launch").step, "shooting");
});

test("when shooting is finished, the editor gets the cards nobody has", async () => {
  await start({ steps: ["shooting", "editing"] });
  const id = project("Launch").id, next = { do: "finishStep", id, step: "shooting", editor: user("Eva") };
  await as("Ruwan", { do: "editTask", id, task: project("Launch").tasks[1].id, fields: { assignee: user("Ravi") } });
  await refused(as("Ruwan", next), /dates first/);
  await as("Ruwan", { do: "createShoot", shoot: plan({ date: "2027-01-02", endDate: "2027-01-02" }) });
  await refused(as("Ruwan", next), /days left/);
  const shoot = data.shoots.find((s) => s.code === "VS-0900")!.id;
  await as("Omar", { do: "startDay", id: shoot }, "2027-01-02T09:00");
  await as("Omar", { do: "endDay", id: shoot }, "2027-01-02T17:00");
  await refused(as("Omar", next, "2027-01-02T17:01"));
  await as("Ruwan", next, "2027-01-02T17:01");
  assert.deepEqual([project("Launch").step, ...project("Launch").tasks.map((t) => t.assignee)], ["editing", user("Eva"), user("Ravi"), user("Eva")]);
  await refused(as("Ruwan", { do: "finishStep", id, step: "editing", editor: user("Eva") }));
});

test("what the client says about a card moves it, and changes become to-dos for the editor", async () => {
  await start({ steps: ["editing"] }, undefined, ["Reel 1"]);
  const reel = () => project("Launch").tasks[0], stage = (name: string) => project("Launch").stages.find((s) => s.name === name)!.id;
  const on = { id: project("Launch").id, task: reel().id };
  const say = (first: string, approved: boolean, text = "", at = reel().stage) => as(first, { do: "reviewTask", ...on, stage: at, approved, text });
  await as("Ruwan", { do: "editTask", ...on, fields: { assignee: user("Eva") } });
  await refused(say("Ruwan", true), /does not answer/);
  await as("Eva", { do: "moveTask", ...on, stage: stage("Client review"), before: null });
  await refused(say("Eva", true));
  await refused(say("Ruwan", false, " "), /wants changed/);
  await say("Ruwan", false, "- Shorter intro\n\n2. Bigger logo\n3 seconds of black at the end");
  assert.equal(reel().stage, stage("Rough cut"));
  assert.deepEqual(reel().todos.map((t) => t.text), ["Shorter intro", "Bigger logo", "3 seconds of black at the end"]);
  assert.equal(reel().comments[0].approved, false);
  await as("Eva", { do: "moveTask", ...on, stage: stage("Client review"), before: null });
  await refused(say("Ruwan", true, "", stage("Rough cut")), /just moved/);
  await say("Ruwan", true);
  assert.equal(reel().stage, stage("Final cut"));
  await as("Eva", { do: "moveTask", ...on, stage: stage("Final approval"), before: null });
  await say("Ruwan", true, "Great");
  assert.deepEqual([reel().stage, reel().comments.map((c) => c.approved)], [stage("Published"), [false, true, true]]);
});

test("a manager puts the board's columns in any order, with the finished one last", async () => {
  await start();
  const id = project("Launch").id, stage = (name: string) => project("Launch").stages.find((s) => s.name === name)!.id;
  const names = () => columnsOf(project("Launch")).map((column) => project("Launch").stages.find((s) => s.id === column)?.name ?? column);
  await as("Ruwan", { do: "addStage", id, name: "Client changes", review: false });
  assert.deepEqual(names(), ["proposal", "approval", "shooting", "To do", ...EDITS, "Client changes", "Published"]);
  await as("Ruwan", { do: "moveColumn", id, column: stage("Client changes"), before: "shooting" });
  await as("Ruwan", { do: "moveColumn", id, column: "approval", before: stage("Final cut") });
  assert.deepEqual(names(), ["proposal", "Client changes", "shooting", "To do", "Rough cut", "Client review", "approval", "Final cut", "Final approval", "Published"]);
  assert.equal(project("Launch").stages[0].name, "Client changes");
  await refused(as("Ruwan", { do: "moveColumn", id, column: stage("Published"), before: "proposal" }), /last column/);
  await refused(as("Eva", { do: "moveColumn", id, column: "shooting", before: "proposal" }));
  await as("Ruwan", { do: "deleteStage", id, stage: stage("Final cut") });
  assert.equal(names().length, 9);
});

test("a task can move before shooting is finished, by whoever has it and by managers only", async () => {
  await start({ steps: ["shooting", "editing"] });
  const { id, stages, tasks: [first] } = project("Launch");
  const move = (first_: string, to: number) => as(first_, { do: "moveTask", id, task: first.id, stage: stages[to].id, before: null });
  const at = () => project("Launch").stages.findIndex((s) => s.id === project("Launch").tasks.find((t) => t.id === first.id)!.stage);
  await as("Ruwan", { do: "editTask", id, task: first.id, fields: { assignee: user("Eva") } });
  await move("Eva", 1);
  assert.equal(at(), 1);
  await refused(move("Ravi", 2));
  await refused(move("Kasun", 2));
  await move("Ruwan", 2);
  assert.deepEqual([at(), project("Launch").step], [2, "shooting"]);
});

test("the right people hear about a change, and never the one who made it", async () => {
  const told = async (first: string, change: Record<string, unknown>, at = now) => (await as(first, change, at)).notices.map((n) => [n.title, n.to.map((id) => data.users.find((u) => u.id === id)!.name.split(" ")[0]).sort()]);
  const make = { do: "createProject", project: brief(), columns: ["To do", ...EDITS, "Published"], deliver: ["Reel 1"] };
  assert.deepEqual(await told("Ruwan", make), [["Write the proposal", ["Mina"]]]);
  const id = project("Launch").id, task = project("Launch").tasks[0].id;
  await as("Mina", { do: "setProposal", id, text: "Hi" });
  assert.deepEqual(await told("Mina", { do: "finishStep", id, step: "proposal" }), [["Proposal is ready for the client", ["Nadia", "Ruwan", "Tara"]]]);
  assert.deepEqual(await told("Ruwan", { do: "reviewProposal", id, approved: true, text: "" }), [["Client approved the proposal", ["Mina"]], ["Book the shooting dates", ["Nadia", "Tara"]]]);
  assert.deepEqual(await told("Ruwan", { do: "createShoot", shoot: plan({ date: "2027-01-02", endDate: "2027-01-02" }) }), [["You are on Day one", ["Omar"]]]);
  await as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0901", name: "Day two", date: "2027-01-03", endDate: "2027-01-03" }) });
  const [one, two] = ["VS-0900", "VS-0901"].map((code) => data.shoots.find((s) => s.code === code)!.id);
  await as("Omar", { do: "startDay", id: one }, "2027-01-02T09:00");
  assert.deepEqual(await told("Omar", { do: "endDay", id: one }, "2027-01-02T17:00"), []);
  await as("Omar", { do: "startDay", id: two }, "2027-01-03T09:00");
  assert.deepEqual(await told("Omar", { do: "endDay", id: two }, "2027-01-03T17:00"), [["Shooting is finished", ["Nadia", "Ruwan", "Tara"]]]);
  assert.deepEqual(await told("Ruwan", { do: "finishStep", id, step: "shooting", editor: user("Eva") }, "2027-01-03T17:01"), [["Reel 1 is yours", ["Eva"]]]);
  const review = project("Launch").stages.find((s) => s.name === "Client review")!.id;
  assert.deepEqual(await told("Eva", { do: "moveTask", id, task, stage: review, before: null }), [["Reel 1 is ready for the client", ["Nadia", "Ruwan", "Tara"]]]);
  assert.deepEqual(await told("Ruwan", { do: "reviewTask", id, task, stage: review, approved: false, text: "Shorter" }), [["Client wants changes on Reel 1", ["Eva"]]]);
  assert.deepEqual(await told("Eva", { do: "commentTask", id, task, text: "Done" }), [["Eva Mendis on Reel 1", ["Nadia", "Ruwan", "Tara"]]]);
  assert.deepEqual(await told("Eva", { do: "commentTask", id, task, text: "Again" }), [["Eva Mendis on Reel 1", ["Nadia", "Ruwan", "Tara"]]]);
  // Managers give deadlines, the person hears about it and cannot change it.
  assert.deepEqual(await told("Ruwan", { do: "editTask", id, task, fields: { due: "2027-01-20" } }), [["Reel 1 is due 20 Jan", ["Eva"]]]);
  await refused(as("Eva", { do: "editTask", id, task, fields: { due: "2027-02-20" } }));
});

test("pressing next twice at the same moment moves one step", async () => {
  await start({ steps: ["proposal", "shooting"] });
  const id = project("Launch").id;
  await as("Ruwan", { do: "setProposal", id, text: "Hi" });
  const results = await Promise.allSettled(["Ruwan", "Mina"].map((first) => makeChange(pg.db, user(first), { do: "finishStep", id, step: "proposal" }, now)));
  assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
});

test("only managers and admins start, edit and archive projects and spaces", async () => {
  await start();
  const id = project("Launch").id, space = data.spaces[0].id;
  for (const first of ["Mina", "Leah", "Sahan", "Eva"]) {
    for (const change of [{ do: "createProject", project: brief(), columns: ["To do", "Done"], deliver: [] }, { do: "editProject", id, project: { name: "X" } }, { do: "stepBack", id, step: "proposal" },
      { do: "archiveProject", id }, { do: "addSpace", name: "X" }, { do: "renameSpace", id: space, name: "X" }, { do: "deleteSpace", id: space }]) await refused(as(first, change));
  }
});

test("spaces have their own names, and only empty ones can go", async () => {
  await as("Ruwan", { do: "addSpace", name: "Weddings" });
  await refused(as("Ruwan", { do: "addSpace", name: "weddings" }), /already/i);
  const id = data.spaces.find((s) => s.name === "Weddings")!.id;
  await start({ space: id });
  await refused(as("Ruwan", { do: "deleteSpace", id }), /move the projects/i);
  await as("Ruwan", { do: "editProject", id: project("Launch").id, project: { space: data.spaces.find((s) => s.id !== id)!.id } });
  await as("Ruwan", { do: "deleteSpace", id });
  assert.equal(data.spaces.some((s) => s.id === id), false);
});

test("a web project has its own steps and columns and no shooting, and its space only sets how new ones start", async () => {
  const setup = WEB, [space, other] = data.spaces.map((s) => s.id);
  await as("Ruwan", { do: "setupSpace", id: space, setup });
  await refused(as("Eva", { do: "setupSpace", id: space, setup }));
  await refused(as("Ruwan", { do: "setupSpace", id: space, setup: { ...setup, columns: ["To do", "to do"] } }));
  assert.deepEqual([data.spaces.find((s) => s.id === space)!.setup, data.spaces.find((s) => s.id === other)!.setup], [setup, undefined]);
  assert.deepEqual(project("Heritage film").names, {});

  await start({ space, steps: setup.steps, names: setup.names }, setup.columns, ["Home page"]);
  const made = project("Launch"), id = made.id;
  assert.deepEqual([made.steps, made.stages.map((s) => s.name), made.stages.filter((s) => s.review).map((s) => s.name), made.stages.at(-1)!.done], [setup.steps, setup.columns, ["Client review"], true]);
  await as("Mina", { do: "setProposal", id, text: "Five pages" });
  await finish("Mina");
  await as("Ruwan", { do: "reviewProposal", id, approved: true, text: "" });
  assert.equal(stepName(project("Launch"), project("Launch").step), "Building");
  await refused(as("Ruwan", { do: "createShoot", shoot: plan() }));
  // In one list with a film, the work has a name that fits both.
  assert.deepEqual(sharedSteps(data.projects).map((s) => s.name), ["Proposal", "Client approval", "Shooting", "In progress", "Finished"]);
  assert.deepEqual(sharedSteps([project("Launch")]).map((s) => s.name), ["Proposal", "Client approval", "Building", "Launched"]);
});

test("a project has steps of its own in any order, which are finished by hand", async () => {
  const steps = ["own-design", "editing", "own-testing"], names = { "own-design": "Design", editing: "Building", "own-testing": "Testing" };
  await refused(start({ steps, names: {} }), /name/i);
  await refused(start({ steps: ["nonsense"] }));
  await start({ steps, names }, ["To do", "Live"], ["Home page"]);
  const id = project("Launch").id, at = () => stepName(project("Launch"), project("Launch").step);
  assert.deepEqual(columnsOf(project("Launch")), project("Launch").stages.map((s) => s.id));
  assert.equal(at(), "Design");
  await refused(finish("Eva"));
  await finish("Ruwan");
  assert.equal(at(), "Building");
  await refused(finish("Ruwan"), /Move every task to Live/);
  await as("Ruwan", { do: "moveTask", id, task: project("Launch").tasks[0].id, stage: project("Launch").stages[1].id, before: null });
  await finish("Ruwan");
  assert.equal(at(), "Testing");
  // One more in between, and the step it is at goes: the work goes on at the next.
  await as("Ruwan", { do: "editProject", id, project: { steps: ["own-design", "editing", "own-seo"], names: { ...names, "own-seo": "SEO" } } });
  assert.equal(at(), "Published");
  await as("Ruwan", { do: "stepBack", id, step: "published" });
  assert.equal(at(), "SEO");
});

test("managers save a setup as a template, change it and remove it", async () => {
  const setup = WEB, all = () => data.templates.map((t) => [t.name, t.setup.columns.length]), before = all();
  await refused(as("Eva", { do: "addTemplate", name: "Online shop", setup }));
  await as("Ruwan", { do: "addTemplate", name: "Online shop", setup });
  await refused(as("Ruwan", { do: "addTemplate", name: "online shop", setup }), /already/i);
  const id = data.templates.find((t) => t.name === "Online shop")!.id;
  await refused(as("Eva", { do: "removeTemplate", id }));
  await as("Ruwan", { do: "editTemplate", id, name: "Shop", setup: { ...setup, columns: ["To do", "Done"] } });
  assert.deepEqual(all().filter(([name]) => /shop/i.test(String(name))), [["Shop", 2]]);
  await as("Ruwan", { do: "removeTemplate", id });
  assert.deepEqual(all(), before);
});

test("archiving a project frees its crew, and restoring keeps what others took", async () => {
  const id = project("Coffee origin story").id;
  await refused(as("Ruwan", { do: "archiveProject", id: project("Heritage film").id }), /running/i);
  await as("Ruwan", { do: "archiveProject", id });
  assert.equal(shoot("Coffee origin story").archived, true);
  await refused(as("Ruwan", { do: "restore", id: shoot("Coffee origin story").id }), /project first/i);
  await start({ steps: ["shooting"] });
  await as("Ruwan", { do: "createShoot", shoot: plan({ date: "2026-12-31", endDate: "2026-12-31" }) });
  await as("Ruwan", { do: "restoreProject", id });
  assert.deepEqual([project("Coffee origin story").archived, shoot("Coffee origin story").archived, Object.keys(shoot("Coffee origin story").crew).sort()], [undefined, undefined, ["creative", "helper"]]);
});

test("deleting a project takes its shoots and PDFs along", async () => {
  const id = project("Spring menu").id;
  const { id: file } = await pg.db.proposalFile.create({ data: { name: "Idea.pdf", size: 9, uploadedById: user("Ruwan"), readyAt: new Date() } });
  await as("Ruwan", { do: "addFile", id, file });
  await refused(as("Ruwan", { do: "deleteProject", id }), /archive/i);
  await as("Ruwan", { do: "archiveProject", id });
  const { unusedFiles } = await as("Ruwan", { do: "deleteProject", id });
  assert.deepEqual([unusedFiles, project("Spring menu"), shoot("Spring menu")], [[file], undefined, undefined]);
});

test("only managers move tasks in or out of a locked stage", async () => {
  await start({ steps: ["editing"] }, undefined, ["Reel 1"]);
  const { id, tasks: [{ id: task }] } = project("Launch");
  const stage = (name: string) => project("Launch").stages.find((s) => s.name === name)!;
  const move = (first: string, name: string) => as(first, { do: "moveTask", id, task, stage: stage(name).id, before: null });
  const lock = (first: string, locked: boolean) => as(first, { do: "editStage", id, stage: stage("Final cut").id, name: "Final cut", review: false, locked });
  await as("Ruwan", { do: "editTask", id, task, fields: { assignee: user("Eva") } });
  await refused(lock("Eva", true));
  await lock("Ruwan", true);
  assert.equal(stage("Final cut").locked, true);
  await move("Eva", "Rough cut");
  await refused(move("Eva", "Final cut"), /Only a project manager/);
  await move("Ruwan", "Final cut");
  await refused(move("Eva", "Rough cut"), /Only a project manager/);
  await lock("Ruwan", false);
  await move("Eva", "Rough cut");
  assert.equal(project("Launch").tasks[0].stage, stage("Rough cut").id);
});

test("everyone pins their own projects, and nobody sees another's pins", async () => {
  await start();
  const id = project("Launch").id, pins = async (first: string) => (await readData(pg.db, user(first))).users.filter((u) => u.pins).map((u) => [u.name, u.pins]);
  await as("Eva", { do: "pinProject", id, on: true });
  await as("Eva", { do: "pinProject", id, on: true });
  assert.deepEqual(await pins("Eva"), [["Eva Mendis", [id]]]);
  assert.deepEqual([await pins("Ruwan"), await pins("Nadia")], [[], []]);
  await as("Eva", { do: "pinProject", id, on: false });
  assert.deepEqual(await pins("Eva"), []);
});
