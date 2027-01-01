import { changeInput } from "./input.ts";
import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { does, jobsOf, statusOf, titleOf } from "../schedule.ts";
import { seed } from "../seed.ts";
import type { Data, Role } from "../types.ts";
import { Refused } from "../changes.ts";
import { makeChange, readData } from "./data.ts";
import { fillDatabase } from "./fill.ts";
import { withinLimit } from "./limit.ts";
import { checkLogin, makeToken, readToken } from "./login.ts";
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
  await refresh();
});

const refresh = async () => { data = await readData(pg.db); };
const user = (first: string) => data.users.find((u) => u.name.startsWith(first))!.id;
const shoot = (name: string) => data.shoots.find((s) => s.name === name)!;
const project = (name: string) => data.projects.find((p) => p.name === name)!;
const kit = (name: string) => data.kit.find((k) => k.name === name)!.id;
const count = async (table: string) => Number((await pg.sql(`select count(*) from ${table}`)).rows[0].count);
/** Makes a change as someone, then reads everything again. */
async function as(first: string, change: Record<string, unknown>, at = now) {
  const result = await makeChange(pg.db, user(first), change, at);
  await refresh();
  return result;
}
const refused = (work: Promise<unknown>, message?: RegExp) =>
  assert.rejects(work, (error: Error) => error instanceof Refused && (!message || message.test(error.message)) || assert.fail(`${error.name}: ${error.message}`));

const plan = (change: Record<string, unknown> = {}) => ({
  project: project("Showroom reveal").id, code: "VS-0900", name: "New one", location: "Colombo", date: "2027-03-01", endDate: "2027-03-02",
  call: "09:00", wrap: "17:00", crew: { creative: user("Mina"), camera: user("Omar") }, ...change,
});

// --- The tables themselves ---

test("the database refuses broken rows even if the app has a bug", async () => {
  const id = shoot("Spring menu").id;
  const bad = (text: string, values: unknown[], rule: RegExp) => assert.rejects(pg.sql(text, values), rule);
  await bad("insert into users (id, name, email, role) values (gen_random_uuid(), 'X', 'NADIA@example.com', 'helper')", [], /email/);
  await bad("insert into kit_items (id, name, category) values (gen_random_uuid(), 'CANON r5', 'Camera')", [], /name/);
  await bad("update shoots set code = 'VS-0141' where id = $1", [id], /code/);
  await bad("update shoots set end_date = start_date - 1 where id = $1", [id], /dates/);
  await bad("update shoots set wrap_time = call_time where id = $1", [id], /times/);
  await bad("insert into shoot_crew (shoot_id, job, user_id) values ($1, 'camera', $2)", [id, user("Leah")], /shoot_crew_pkey/);
  await bad("insert into day_logs (shoot_id, day, started_at, ended_at) values ($1, '2027-01-05', '2027-01-05 10:00', '2027-01-05 09:00')", [id], /times/);
  await bad("insert into shoot_kit (shoot_id, kit_item_id) values ($1, gen_random_uuid())", [id], /foreign key/);
});

test("sample data comes back from the database as it went in", () => {
  const source = seed(now);
  assert.deepEqual([data.users.length, data.shoots.length, data.kit.length], [source.users.length, source.shoots.length, source.kit.length]);
  for (const from of source.shoots) {
    const saved = data.shoots.find((s) => s.code === from.code)!;
    const { name, client, location, date, endDate, call, wrap, logs } = from;
    assert.deepEqual({ name: saved.name, client: saved.client, location: saved.location, date: saved.date, endDate: saved.endDate, call: saved.call, wrap: saved.wrap, logs: saved.logs }, { name, client, location, date, endDate, call, wrap, logs });
    assert.deepEqual([Object.keys(saved.crew).sort(), saved.kit.length], [Object.keys(from.crew).sort(), from.kit.length]);
    assert.equal(statusOf(saved, today), statusOf(from, today));
  }
});

test("a client or location used by two shoots is stored once, whatever the capitals", async () => {
  const stored = async () => [await count("clients"), await count("locations")];
  const start = [new Set(data.projects.map((p) => p.client)).size, new Set(data.shoots.map((s) => s.location)).size];
  assert.deepEqual(await stored(), start);
  await as("Ruwan", { do: "editProject", id: project("Showroom reveal").id, project: { client: "saffron TABLE" } });
  await as("Ruwan", { do: "createShoot", shoot: plan({ location: "colombo 07" }) });
  assert.deepEqual(await stored(), start);
  assert.deepEqual([shoot("New one").client, shoot("New one").location], ["Saffron Table", "Colombo 07"]);
  await as("Ruwan", { do: "editShoot", id: shoot("New one").id, shoot: { location: "Kandy" } });
  assert.deepEqual(await stored(), [start[0], start[1] + 1]);
});

test("only admins see everyone's email", async () => {
  const seen = async (first: string) => (await readData(pg.db, user(first))).users.filter((u) => u.email).map((u) => u.id);
  assert.equal((await seen("Nadia")).length, data.users.length);
  assert.deepEqual(await seen("Leah"), [user("Leah")]);
});

// --- Who may do what ---

test("every action allows only the right people", async () => {
  const everyone: [string, Role][] = [["Nadia", "admin"], ["Ruwan", "manager"], ["Dilan", "creative"], ["Leah", "camera"], ["Sahan", "helper"], ["Eva", "editor"]];
  // Showroom reveal has Dilan, Leah and Sahan. Mina, Omar and Priya hold the same titles but are not on it.
  const outsiders = ["Mina", "Omar", "Priya"];
  const id = shoot("Showroom reveal").id;
  const actions: [Record<string, unknown>, string[]][] = [
    [{ do: "createShoot", shoot: plan() }, ["Nadia", "Ruwan"]],
    [{ do: "editShoot", id, shoot: { name: "Renamed" } }, ["Nadia", "Ruwan"]],
    [{ do: "reschedule", id, date: "2027-03-01", call: "09:00", wrap: "17:00" }, ["Nadia", "Ruwan"]],
    [{ do: "archive", id }, ["Nadia", "Ruwan"]],
    [{ do: "setProposal", id: project("Showroom reveal").id, text: "Hi" }, ["Nadia", "Ruwan", "Dilan"]],
    [{ do: "setKit", id, item: kit("Canon R5"), on: true }, ["Nadia", "Leah"]],
    [{ do: "startDay", id }, ["Nadia", "Dilan", "Leah", "Sahan"]],
    [{ do: "linkShoot", id, link: "https://drive.google.com/x" }, ["Nadia", "Ruwan", "Leah"]],
    [{ do: "addUser", name: "New", email: "new@example.com", role: "helper", password: "long enough 1" }, ["Nadia"]],
    [{ do: "setPassword", id: user("Priya"), password: "long enough 1" }, ["Nadia"]],
    [{ do: "setRole", id: user("Priya"), role: "camera" }, ["Nadia"]],
    [{ do: "addTitle", name: "Photographer", role: "camera", rules: ["kit"] }, ["Nadia"]],
    [{ do: "addKit", name: "Gimbal", category: "Support" }, ["Nadia", "Leah", "Omar"]],
    [{ do: "removeKit", id: kit("Slider") }, ["Nadia", "Leah", "Omar"]],
  ];
  const start = seed(now);
  for (const [change, allowed] of actions) {
    for (const first of [...everyone.map(([name]) => name), ...outsiders]) {
      // Shoot day for startDay, so only the title decides.
      const at = change.do === "startDay" ? "2027-01-02T10:00" : now;
      const work = makeChange(pg.db, user(first), change, at);
      if (!allowed.includes(first)) { await refused(work); continue; }
      await work;
      await pg.sql("truncate users, spaces, projects, clients, locations, shoots, kit_items, titles, history cascade");
      const ids = data;
      await fillDatabase(pg.db, start, ids);
    }
    await refused(makeChange(pg.db, undefined, change, now), /sign in/i);
    await refused(makeChange(pg.db, "00000000-0000-4000-8000-000000000000", change, now), /sign in/i);
  }
});

test("deleting needs a manager and an archived shoot", async () => {
  const id = shoot("Spring menu").id;
  await refused(as("Ruwan", { do: "deleteShoot", id }), /archive/i);
  await as("Ruwan", { do: "archive", id });
  await refused(as("Ishara", { do: "deleteShoot", id }));
  await as("Ruwan", { do: "deleteShoot", id });
  assert.equal(shoot("Spring menu"), undefined);
  assert.equal(Number((await pg.sql("select count(*) from shoot_crew where shoot_id = $1", [id])).rows[0].count), 0);
});

test("an admin cannot change their own title", () => refused(as("Nadia", { do: "setRole", id: user("Nadia"), role: "helper" })));

// --- Booking ---

test("nobody and nothing is on two shoots on one day", async () => {
  await as("Ruwan", { do: "createShoot", shoot: plan() });
  await refused(as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0901", date: "2027-03-02" }) }), /already on New one/);
  await as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0902", name: "After", date: "2027-03-03", endDate: "2027-03-03" }) });
  await refused(as("Ruwan", { do: "reschedule", id: shoot("After").id, date: "2027-03-02", call: "09:00", wrap: "17:00" }), /already on New one/);

  await as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0903", name: "Same day", date: "2027-03-02", crew: { creative: user("Dilan"), camera: user("Leah") } }) });
  await as("Omar", { do: "setKit", id: shoot("New one").id, item: kit("Canon R5"), on: true });
  await refused(as("Leah", { do: "setKit", id: shoot("Same day").id, item: kit("Canon R5"), on: true }), /out with New one/);
});

test("two managers booking the same person at the same moment: one wins", async () => {
  for (let round = 0; round < 5; round++) {
    const date = `2027-04-0${round + 1}`;
    const results = await Promise.allSettled(["Ruwan", "Tara", "Nadia"].map((first, i) =>
      makeChange(pg.db, user(first), { do: "createShoot", shoot: plan({ code: `VS-1${round}${i}`, date, endDate: date }) }, now)));
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    for (const r of results) if (r.status === "rejected") assert.ok(r.reason instanceof Refused, String(r.reason));
  }
});

test("two people picking the same kit at the same moment: one gets it", async () => {
  await as("Ruwan", { do: "createShoot", shoot: plan() });
  await as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0901", name: "Other", crew: { creative: user("Dilan"), camera: user("Leah") } }) });
  const item = kit("Slider");
  const results = await Promise.allSettled([
    makeChange(pg.db, user("Omar"), { do: "setKit", id: shoot("New one").id, item, on: true }, now),
    makeChange(pg.db, user("Leah"), { do: "setKit", id: shoot("Other").id, item, on: true }, now),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
});

test("picking kit and editing the proposal at the same moment keeps both", async () => {
  const id = shoot("Showroom reveal").id;
  await Promise.all([
    makeChange(pg.db, user("Leah"), { do: "setKit", id, item: kit("Canon R5"), on: true }, now),
    makeChange(pg.db, user("Dilan"), { do: "setProposal", id: project("Showroom reveal").id, text: "Under a sheet, then light." }, now),
    makeChange(pg.db, user("Ruwan"), { do: "editShoot", id, shoot: { location: "Galle Road" } }, now),
  ]);
  await refresh();
  const saved = shoot("Showroom reveal");
  assert.deepEqual([saved.kit.includes(kit("Canon R5")), project("Showroom reveal").proposal, saved.location], [true, "Under a sheet, then light.", "Galle Road"]);
});

test("a shoot's plan has to make sense", async () => {
  const create = (change: Record<string, unknown>) => as("Ruwan", { do: "createShoot", shoot: plan(change) });
  await refused(create({ endDate: "2027-02-28" }), /last day/i);
  await refused(create({ endDate: "2027-05-01" }), /31 days/);
  await refused(create({ wrap: "09:00" }), /end time/i);
  await refused(create({ code: "vs-0141" }), /already used/);
  await refused(create({ crew: { creative: user("Mina") } }), /camera person/i);
  assert.equal(data.shoots.length, seed(now).shoots.length);
});

// --- Times, moving, archive ---

test("a day starts once and ends once, with the server's clock", async () => {
  const id = shoot("Autumn drop").id;
  await refused(as("Omar", { do: "startDay", id }));
  await as("Leah", { do: "startDay", id, start: "2020-01-01T00:00" }, `${today}T14:03`).then(() => assert.fail("extra input accepted"), () => {});
  await as("Leah", { do: "startDay", id }, `${today}T14:03`);
  await refused(as("Leah", { do: "startDay", id }), /running/);
  await as("Dilan", { do: "endDay", id }, `${today}T18:20`);
  assert.deepEqual(shoot("Autumn drop").logs, [{ start: `${today}T14:03`, end: `${today}T18:20` }]);
  await refused(as("Leah", { do: "startDay", id }, `${today}T19:00`));
  await as("Leah", { do: "undoDay", id });
  assert.equal(statusOf(shoot("Autumn drop"), today), "live");
  await as("Leah", { do: "undoDay", id });
  assert.deepEqual(shoot("Autumn drop").logs, []);
  await refused(as("Omar", { do: "startDay", id: shoot("Spring menu").id }), /can start on/);
});

test("the photographer says where the photos are, and only web links are kept", async () => {
  const id = shoot("Autumn drop").id, link = "https://drive.google.com/drive/folders/abc";
  await as("Leah", { do: "linkShoot", id, link });
  assert.equal(shoot("Autumn drop").link, link);
  assert.ok(!changeInput.safeParse({ do: "linkShoot", id, link: "javascript:alert(1)" }).success);
  await as("Leah", { do: "linkShoot", id, link: null });
  assert.equal(shoot("Autumn drop").link, undefined);
});

test("starting twice at the same moment makes one start", async () => {
  const id = shoot("Autumn drop").id;
  const results = await Promise.allSettled([1, 2, 3].map(() => makeChange(pg.db, user("Leah"), { do: "startDay", id }, now)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
});

test("rescheduling keeps worked days and remembers the old date", async () => {
  await as("Ruwan", { do: "reschedule", id: shoot("Spring menu").id, date: "2027-02-01", call: "10:00", wrap: "12:00" });
  const moved = shoot("Spring menu");
  assert.deepEqual([moved.date, moved.endDate, moved.movedFrom, moved.call], ["2027-02-01", "2027-02-01", "2027-01-05", "10:00"]);
  const film = shoot("Heritage film");
  await as("Ruwan", { do: "reschedule", id: film.id, date: "2027-02-10", call: film.call, wrap: film.wrap });
  assert.deepEqual(shoot("Heritage film").logs, film.logs);
  await refused(as("Ruwan", { do: "reschedule", id: moved.id, date: "2026-12-01", call: "10:00", wrap: "12:00" }), /later day/);
});

test("a shoot gets longer or shorter without moving", async () => {
  const change = (name: string, date: string, endDate: string) => as("Ruwan", { do: "reschedule", id: shoot(name).id, date, endDate, call: "09:00", wrap: "17:00" });
  await change("Spring menu", "2027-02-01", "2027-02-03");
  await change("Spring menu", "2027-02-01", "2027-02-02");
  assert.deepEqual([shoot("Spring menu").date, shoot("Spring menu").endDate], ["2027-02-01", "2027-02-02"]);
  await refused(change("Spring menu", "2027-02-01", "2027-01-31"), /last day/);
  await refused(change("Spring menu", "2027-02-01", "2027-04-01"), /31 days/);
  // One planned for yesterday that nobody started.
  await pg.sql(`delete from shoot_crew where shoot_id <> '${shoot("Spring menu").id}'`);
  await pg.sql(`update shoots set start_date = '2026-12-28', end_date = '2026-12-28' where name = 'Spring menu'`);
  await change("Spring menu", "2026-12-28", "2026-12-30");
  assert.deepEqual([shoot("Spring menu").date, shoot("Spring menu").endDate], ["2026-12-28", "2026-12-30"]);
});

test("an archived shoot is free, read-only, and comes back without what others took", async () => {
  const id = shoot("Coffee origin story").id;
  await refused(as("Ruwan", { do: "archive", id: shoot("Heritage film").id }), /running/);
  await as("Ruwan", { do: "archive", id });
  await refused(as("Omar", { do: "setKit", id, item: kit("Slider"), on: true }));
  await as("Ruwan", { do: "createShoot", shoot: plan({ date: "2026-12-31", endDate: "2026-12-31", crew: { creative: user("Dilan"), camera: user("Omar") } }) });
  await as("Ruwan", { do: "restore", id });
  assert.deepEqual([shoot("Coffee origin story").archived, Object.keys(shoot("Coffee origin story").crew).sort()], [undefined, ["creative", "helper"]]);
});

// --- Inventory and accounts ---

test("removed kit leaves unfinished shoots only, and comes back as the same item", async () => {
  const id = kit("Sony FX3 #1");
  const had = data.shoots.filter((s) => s.kit.includes(id)).map((s) => s.name).sort();
  await as("Leah", { do: "removeKit", id });
  assert.deepEqual(data.shoots.filter((s) => s.kit.includes(id)).map((s) => s.name).sort(), had.filter((name) => name !== "Heritage film"));
  assert.equal(data.kit.find((k) => k.id === id)?.removed, true);
  await refused(as("Kasun", { do: "setKit", id: shoot("Rooftop session").id, item: id, on: true }), /kit list/);
  await as("Leah", { do: "addKit", name: "sony fx3 #1", category: "Camera" });
  assert.equal(data.kit.find((k) => k.id === id)?.removed, undefined);
  await refused(as("Leah", { do: "addKit", name: "SONY FX3 #1", category: "Camera" }), /already in/);
});

test("an email has one account", async () => {
  await as("Nadia", { do: "addUser", name: "Ana", email: "Ana@Example.com", role: "camera", password: "long enough 1" });
  assert.equal(data.users.find((u) => u.name === "Ana")?.email, "ana@example.com");
  await refused(as("Nadia", { do: "addUser", name: "Ana 2", email: "ANA@example.com", role: "helper", password: "long enough 1" }), /already has an account/);
});

test("an admin changes an email, and the person signs in with the new one", async () => {
  await as("Nadia", { do: "addUser", name: "Ana", email: "ana@example.com", role: "camera", password: "long enough 1" });
  const { id } = data.users.find((u) => u.name === "Ana")!;
  await refused(as("Ruwan", { do: "setEmail", id, email: "new@example.com" }));
  await refused(as("Nadia", { do: "setEmail", id, email: "not an email" }));
  await refused(as("Nadia", { do: "setEmail", id, email: data.users.find((u) => u.name.startsWith("Ruwan"))!.email }), /already has an account/);
  await as("Nadia", { do: "setEmail", id, email: "Ana.New@Example.com" });
  assert.equal((await checkLogin(pg.db, "ana.new@example.com", "long enough 1"))?.id, id);
  assert.equal(await checkLogin(pg.db, "ana@example.com", "long enough 1"), undefined);
  // Who is only a name has no account to change.
  await as("Nadia", { do: "addName", name: "Sam", role: "helper" });
  await refused(as("Nadia", { do: "setEmail", id: data.users.find((u) => u.name === "Sam")!.id, email: "sam@example.com" }), /no longer exists/);
});

test("an admin adds a kind of work, and it gets a place on shoots", async () => {
  await refused(as("Ruwan", { do: "addWork", name: "Sound" }), /role|admin|allowed/i);
  await refused(as("Nadia", { do: "addWork", name: "camera" }), /already exists/);
  await as("Nadia", { do: "addWork", name: "Sound" });
  await refused(as("Nadia", { do: "addWork", name: "SOUND" }), /already exists/);
  const sound = data.works[0].id, title = () => data.titles.find((t) => t.name === "Recordist")!;
  await as("Nadia", { do: "addTitle", name: "Recordist", role: "manager", work: sound, rules: [] });
  // It brings no rights, whatever role was sent along.
  assert.deepEqual([title().role, title().work?.name], ["helper", "Sound"]);
  await as("Nadia", { do: "setRole", id: user("Eva"), role: "helper", title: title().id });
  await as("Nadia", { do: "setAlso", id: user("Ravi"), also: [sound, "camera"] });
  const person = (first: string) => data.users.find((u) => u.id === user(first))!;
  assert.deepEqual([does(person("Eva"), sound), does(person("Eva"), "helper"), does(person("Ravi"), sound), titleOf(person("Ravi"))], [true, false, true, "Editor, camera and sound"]);
  // The role already is that work.
  await as("Nadia", { do: "setAlso", id: user("Eva"), also: [sound] });
  assert.equal(person("Eva").alsoWorks, undefined);

  const create = (code: string, crew: Record<string, string>) => as("Ruwan", { do: "createShoot", shoot: plan({ code, name: code, date: "2027-06-01", endDate: "2027-06-01", crew }) });
  await refused(create("W-0", { camera: user("Omar"), juggler: user("Eva") }), /kind of work/);
  await create("W-1", { camera: user("Omar"), [sound]: user("Eva") });
  assert.equal(jobsOf(shoot("W-1"), user("Eva"), data.works), "Sound");
  await refused(create("W-2", { camera: user("Leah"), [sound]: user("Eva") }), /already on W-1/);

  await as("Nadia", { do: "editWork", id: sound, name: "Audio" });
  assert.deepEqual([title().work?.name, titleOf(person("Ravi"))], ["Audio", "Editor, camera and audio"]);
  await refused(as("Nadia", { do: "removeWork", id: sound }), /Recordist/);
  await as("Nadia", { do: "setRole", id: user("Eva"), role: "editor" });
  await as("Nadia", { do: "removeTitle", id: title().id });
  await as("Nadia", { do: "removeWork", id: sound });
  // Gone from people, but the shoot still says who did it, and the name is free again.
  assert.deepEqual([titleOf(person("Ravi")), jobsOf(shoot("W-1"), user("Eva"), data.works)], ["Editor and camera", "Audio"]);
  await as("Ruwan", { do: "editShoot", id: shoot("W-1").id, shoot: { location: "Galle" } });
  await as("Nadia", { do: "addWork", name: "Audio" });
  assert.deepEqual(data.works.map((w) => [w.name, !!w.removed]).sort(), [["Audio", false], ["Audio", true]]);
});

// --- Sign-in ---

test("only the right email and password sign in", async () => {
  await as("Nadia", { do: "addUser", name: "Ana", email: "ana@example.com", role: "camera", password: "blue kite 42" });
  assert.equal((await checkLogin(pg.db, " Ana@Example.com ", "blue kite 42"))?.id, user("Ana"));
  for (const [email, password] of [["ana@example.com", "blue kite 43"], ["ana@example.com", ""], ["nobody@example.com", "blue kite 42"], ["nadia@example.com", ""], ["", ""]]) {
    assert.equal(await checkLogin(pg.db, email, password), undefined);
  }
  const { rows } = await pg.sql("select hash from passwords");
  assert.ok(rows.length === 1 && !rows[0].hash.includes("blue"));
  assert.ok(!JSON.stringify((await pg.sql("select * from history")).rows).includes("blue kite"));
  assert.ok(!JSON.stringify(await readData(pg.db)).includes(rows[0].hash));
});

test("a sign-in lasts 30 days, cannot be forged, and ends with a new password", async () => {
  const secret = "s".repeat(32);
  await as("Nadia", { do: "addUser", name: "Ana", email: "ana@example.com", role: "camera", password: "blue kite 42" });
  const login = (await checkLogin(pg.db, "ana@example.com", "blue kite 42"))!;
  const token = await makeToken(login, secret);
  const inDays = (days: number) => new Date(Date.now() + days * 86_400_000);
  assert.equal(await readToken(pg.db, token, secret), login.id);
  assert.equal(await readToken(pg.db, token, secret, inDays(29.9)), login.id);
  assert.equal(await readToken(pg.db, token, secret, inDays(30.1)), undefined);
  assert.equal(await readToken(pg.db, token, "x".repeat(32)), undefined);
  const [head, body, sign] = token.split(".");
  const asNadia = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url").toString()), sub: user("Nadia") })).toString("base64url");
  const unsigned = Buffer.from('{"alg":"none"}').toString("base64url");
  for (const bad of [`${head}.${asNadia}.${sign}`, `${unsigned}.${asNadia}.`, "", "x", undefined]) assert.equal(await readToken(pg.db, bad, secret), undefined);
  await as("Nadia", { do: "setPassword", id: login.id, password: "green kite 43" });
  assert.equal(await readToken(pg.db, token, secret), undefined);
  assert.equal(await checkLogin(pg.db, "ana@example.com", "blue kite 42"), undefined);
  assert.ok(await checkLogin(pg.db, "ana@example.com", "green kite 43"));
});

// --- PDFs ---

test("a PDF joins a project only if this person uploaded it", async () => {
  const add = async (first: string, ready = true) =>
    (await pg.db.proposalFile.create({ data: { name: "Idea.pdf", size: 2048, uploadedById: user(first), readyAt: ready ? new Date() : null } })).id;
  const id = project("Showroom reveal").id;
  const file = await add("Dilan");
  await refused(as("Ruwan", { do: "addFile", id, file }), /upload/i);
  await refused(as("Dilan", { do: "addFile", id, file: await add("Dilan", false) }), /upload/i);
  await as("Dilan", { do: "addFile", id, file });
  assert.deepEqual(project("Showroom reveal").files, [{ id: file, name: "Idea.pdf", size: 2048 }]);
  const result = await as("Dilan", { do: "removeFile", id, file });
  assert.deepEqual([project("Showroom reveal").files, result.unusedFiles], [[], [file]]);
});

// --- History ---

test("each change leaves one record, and a refused one leaves none", async () => {
  const id = shoot("Spring menu").id;
  await refused(as("Leah", { do: "archive", id }));
  assert.equal(await count("history"), 0);
  await as("Ruwan", { do: "editShoot", id, shoot: { location: "Kandy" } });
  await as("Ruwan", { do: "archive", id });
  await as("Ruwan", { do: "deleteShoot", id });
  const { rows } = await pg.sql("select h.action, h.subject_name, h.before, h.after, u.name from history h join users u on u.id = h.actor_id order by h.id");
  assert.deepEqual(rows.map((r) => [r.action, r.subject_name, r.name]), [
    ["editShoot", "VS-0150 Spring menu", "Ruwan Silva"], ["archive", "VS-0150 Spring menu", "Ruwan Silva"], ["deleteShoot", "VS-0150 Spring menu", "Ruwan Silva"],
  ]);
  assert.deepEqual([rows[0].before, rows[0].after], [{ location: "Colombo 07" }, { location: "Kandy" }]);
  assert.equal(rows[2].before.client, "Saffron Table");
  await assert.rejects(pg.sql("delete from history"), /only be added to/);
  await assert.rejects(pg.sql("update history set action = 'x'"), /only be added to/);
});

// --- Limits and bad input ---

test("the rate limit holds when requests arrive together", async () => {
  const results = await Promise.all(Array.from({ length: 30 }, () => withinLimit(pg.db, "change:a", 10, 60)));
  assert.equal(results.filter(Boolean).length, 10);
  assert.equal(await withinLimit(pg.db, "change:b", 10, 60), true);
  await pg.sql("update rate_limits set window_start = window_start - interval '61 seconds' where key = 'change:a'");
  assert.equal(await withinLimit(pg.db, "change:a", 10, 60), true);
});

test("made-up input is refused before it reaches the database", async () => {
  const id = shoot("Spring menu").id;
  for (const change of [
    null, "archive", {}, { do: "dropTables" }, { do: "archive" }, { do: "archive", id: "1' or '1'='1" }, { do: "archive", id, extra: 1 },
    { do: "setProposal", id, text: "x".repeat(20_001) }, { do: "setRole", id: user("Omar"), role: "owner" },
    { do: "createShoot", shoot: plan({ date: "2027-02-31" }) }, { do: "createShoot", shoot: plan({ call: "25:00" }) }, { do: "createShoot", shoot: plan({ name: "  " }) },
    { do: "editShoot", id, shoot: { logs: [] } }, { do: "addUser", name: "A", email: "not an email", role: "helper", password: "long enough 1" }, { do: "addUser", name: "A", email: "a@example.com", role: "helper", password: "short" },
  ]) await refused(makeChange(pg.db, user("Nadia"), change, now));
  await refused(makeChange(pg.db, user("Nadia"), { do: "archive", id: "00000000-0000-4000-8000-000000000000" }, now), /not found|no longer/i);
  assert.equal(await count("history"), 0);
});

test("a manager can put anyone in any role, and only that shoot opens up for them", async () => {
  await as("Ruwan", { do: "createShoot", shoot: plan({ code: "VS-0950", name: "Editor films", date: "2027-05-03", endDate: "2027-05-03", crew: { camera: user("Eva") } }) });
  const kit = data.kit.find((item) => !item.removed)!.id;
  await as("Eva", { do: "setKit", id: shoot("Editor films").id, item: kit, on: true });
  await refused(as("Eva", { do: "setKit", id: shoot("Rooftop session").id, item: kit, on: true }));
  await refused(as("Eva", { do: "editShoot", id: shoot("Editor films").id, shoot: { crew: { camera: user("Leah") } } }));
  await as("Ruwan", { do: "editShoot", id: shoot("Editor films").id, shoot: { crew: { camera: user("Leah") } } });
  await refused(as("Eva", { do: "setKit", id: shoot("Editor films").id, item: kit, on: false }));
});
