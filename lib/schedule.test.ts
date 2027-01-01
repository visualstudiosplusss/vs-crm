import assert from "node:assert/strict";
import { test } from "node:test";
import { KIT } from "./kit.ts";
import {
  addDays, busyPeople, formatDuration, minutesBetween, monthGrid, nextCode,
  searchShoots, shiftMonth, statusOf, takenKit, dayLabel, moveTo, reschedule, daysOf, runsOn, elapsed, unarchive, canLogTime, daysAway, nextDay, withoutKit, isOpen, canEditInventory,
} from "./schedule.ts";
import { seed } from "./seed.ts";

const today = "2026-12-29";
const data = seed(`${today}T10:15`);

test("dates cross month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftMonth("2026-01-31", 1), "2026-02-01");
  assert.equal(shiftMonth("2026-01-31", -1), "2025-12-01");
  assert.equal(monthGrid("2027-02-10").length, 42);
  const grid = monthGrid(today);
  assert.equal(grid[0], "2026-11-30");
  assert.equal(grid.at(-1), "2027-01-10");
});

test("durations work past midnight", () => {
  assert.equal(formatDuration(minutesBetween("2026-12-29T22:30", "2026-12-30T01:05")), "2h 35m");
});

test("people and kit are taken only on that day, ignoring the shoot being edited", () => {
  const live = data.shoots.find((s) => statusOf(s, today) === "live")!;
  assert.equal(busyPeople(data.shoots, today).get("kasun"), live);
  assert.equal(busyPeople(data.shoots, today, today, live.id).has("kasun"), false);
  assert.equal(takenKit(data.shoots, today).get("sony-fx3-1"), live);
  assert.equal(takenKit(data.shoots, addDays(today, 3)).size, 0);
});

test("search matches every word across code, client, place and crew", () => {
  assert.equal(searchShoots(data, "galle kasun").length, 1);
  assert.equal(searchShoots(data, "vs-0141")[0].name, "Villa lookbook");
  assert.equal(searchShoots(data, "galle leah").length, 0);
});

test("dummy data is consistent at any hour", () => {
  assert.equal(nextCode(data.shoots), "VS-0152");
  for (const hour of ["00", "12", "23"]) {
    const { shoots, users } = seed(`${today}T${hour}:59`);
    for (const shoot of shoots) {
      assert.ok(shoot.call < shoot.wrap, shoot.code);
      const busy = busyPeople(shoots, shoot.date, shoot.endDate, shoot.id);
      const taken = takenKit(shoots, shoot.date, shoot.endDate, shoot.id);
      for (const [role, id] of Object.entries(shoot.crew) as [string, string][]) {
        assert.equal(users.find((u) => u.id === id)?.role, role);
        assert.ok(!busy.has(id), `${id} double booked`);
      }
      for (const id of shoot.kit) {
        assert.ok(KIT.some((k) => k.id === id), id);
        assert.ok(!taken.has(id), `${id} double booked`);
      }
    }
  }
});

test("a three-day shoot runs one day at a time and books crew throughout", () => {
  const base = { ...data.shoots[0], id: "x", date: "2026-12-30", endDate: "2027-01-01", logs: [] };
  const one = { start: "2026-12-30T09:00", end: "2026-12-30T17:00" };
  assert.equal(statusOf(base, "2026-12-29"), "upcoming");
  assert.equal(statusOf({ ...base, logs: [{ start: one.start }] }, "2026-12-30"), "live");
  assert.equal(statusOf({ ...base, logs: [one] }, "2026-12-30"), "between");
  assert.equal(statusOf({ ...base, logs: [one] }, "2027-01-02"), "unlogged");
  const three = { start: "2027-01-01T09:00", end: "2027-01-01T10:30" };
  assert.equal(statusOf({ ...base, logs: [one, three] }, "2027-01-01"), "done");
  assert.equal(elapsed([one, three], "2027-01-01T12:00"), "9h 30m");
  assert.equal(dayLabel(base, "2026-12-31"), "Day 2 of 3");
  assert.ok(busyPeople([base], "2026-12-31").has("mina"));
  assert.ok(busyPeople([base], "2026-12-28", "2026-12-30").has("mina"));
  assert.equal(busyPeople([base], "2027-01-02").size, 0);
});

test("moving a shoot keeps its length and remembers the old day", () => {
  const shoot = { ...data.shoots[0], date: "2026-12-30", endDate: "2027-01-01" };
  const moved = moveTo(shoot, "2027-01-30");
  assert.deepEqual([moved.date, moved.endDate, moved.movedFrom], ["2027-01-30", "2027-02-01", "2026-12-30"]);
  assert.equal(moveTo(shoot, "2026-12-30", moved).movedFrom, undefined);
  assert.equal(moveTo({ ...shoot, id: "" }, "2027-01-30").movedFrom, undefined);
});

test("rescheduling a started shoot moves only the days left", () => {
  const log = (day: string) => ({ start: `${day}T09:00`, end: `${day}T17:00` });
  const shoot = { ...data.shoots[0], date: "2026-12-28", endDate: "2026-12-30", logs: [log("2026-12-28")] };
  const moved = reschedule(shoot, "2027-01-10", "2026-12-29");
  assert.deepEqual(daysOf(moved), ["2026-12-28", "2027-01-10", "2027-01-11"]);
  assert.deepEqual([moved.movedFrom, moved.logs.length, dayLabel(moved, "2027-01-10")], ["2026-12-29", 1, "Day 2 of 3"]);
  assert.deepEqual([runsOn(moved, "2026-12-28"), runsOn(moved, "2026-12-29")], [true, false]);
  assert.equal(statusOf(moved, "2026-12-29"), "between");
  assert.deepEqual(daysOf(reschedule(moved, "2027-01-20", "2026-12-29")), ["2026-12-28", "2027-01-20", "2027-01-21"]);
});

test("rescheduling a wrapped shoot adds a day", () => {
  const shoot = { ...data.shoots[0], date: "2026-12-05", endDate: "2026-12-05", movedFrom: undefined, logs: [{ start: "2026-12-05T09:00", end: "2026-12-05T17:00" }] };
  const again = reschedule(shoot, "2027-01-10", "2026-12-29");
  assert.deepEqual([daysOf(again), again.movedFrom, statusOf(again, "2026-12-29")], [["2026-12-05", "2027-01-10"], undefined, "between"]);
});

test("an archived shoot is read-only and comes back without crew or kit taken since", () => {
  const base = { ...data.shoots[0], id: "a", date: "2027-02-01", endDate: "2027-02-02", logs: [], crew: { creative: "c1", camera: "c2" }, kit: ["k1", "k2"], archived: true };
  const other = { ...base, id: "b", archived: undefined, date: "2027-02-02", crew: { camera: "c2" }, kit: ["k2"] };
  assert.equal(statusOf(base, today), "archived");
  assert.equal(canLogTime(data.users.find((u) => u.role === "admin")!, base), false);
  const back = unarchive(base, [other], today);
  assert.deepEqual([statusOf(back, today), back.crew, back.kit], ["upcoming", { creative: "c1" }, ["k1"]]);
  // Days already gone cannot clash.
  assert.deepEqual(unarchive(base, [other], "2027-02-10").crew, base.crew);
});

test("the next shoot day skips days already worked", () => {
  const shoot = { ...data.shoots[0], date: "2026-12-29", endDate: "2026-12-31", logs: [{ start: "2026-12-29T09:00", end: "2026-12-29T17:00" }] };
  assert.equal(nextDay(shoot, today), "2026-12-30");
  assert.deepEqual([today, "2026-12-30", "2027-01-02"].map((day) => daysAway(day, today)), ["Today", "Tomorrow", "In 4 days"]);
});

test("removing kit takes it off unfinished shoots only", () => {
  const id = "sony-fx3-1";
  const all = { ...data, shoots: data.shoots.map((s) => (s.name === "Autumn drop" ? { ...s, kit: [id, "canon-r5"], archived: true } : s)) };
  const after = withoutKit(all, id, today);
  assert.equal(after.kit.find((item) => item.id === id)?.removed, true);
  assert.equal(after.shoots.some((s) => (s.archived || isOpen(s, today)) && s.kit.includes(id)), false);
  const past = (d: typeof all) => d.shoots.filter((s) => statusOf(s, today) === "done" && s.kit.includes(id)).length;
  assert.ok(past(all) > 0 && past(after) === past(all));
  assert.deepEqual(after.shoots.find((s) => s.name === "Autumn drop")?.kit, ["canon-r5"]);
  assert.deepEqual([...new Set(data.users.filter(canEditInventory).map((u) => u.role))], ["admin", "camera"]);
});
