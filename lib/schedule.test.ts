import assert from "node:assert/strict";
import { test } from "node:test";
import { KIT } from "./kit.ts";
import {
  addDays, busyPeople, formatDuration, minutesBetween, monthGrid, nextCode,
  searchShoots, shiftMonth, statusOf, takenKit, dayLabel, elapsed,
} from "./schedule.ts";
import { seed } from "./seed.ts";
import { upgrade } from "./upgrade.ts";

const today = "2026-12-29";
const data = seed(`${today}T10:15`);

test("dates cross month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(shiftMonth("2026-01-31", 1), "2026-02-01");
  assert.equal(shiftMonth("2026-01-31", -1), "2025-12-01");
  assert.equal(monthGrid("2027-02-10").length, 28);
  const grid = monthGrid(today);
  assert.equal(grid[0], "2026-11-30");
  assert.equal(grid.at(-1), "2027-01-03");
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
      for (const [role, id] of Object.entries(shoot.crew)) {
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

test("data saved before multi-day shoots still loads with its times", () => {
  const { endDate, files, logs, ...old } = data.shoots[0];
  const saved = { users: data.users, shoots: [{ ...old, startedAt: logs[0].start, endedAt: logs[0].end }] };
  assert.deepEqual(upgrade(saved).shoots[0], { ...old, endDate, files, logs });
  assert.deepEqual(upgrade(data), data);
});
