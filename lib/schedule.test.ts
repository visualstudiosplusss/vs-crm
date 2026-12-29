import assert from "node:assert/strict";
import { test } from "node:test";
import { KIT } from "./kit.ts";
import {
  addDays, busyPeople, formatDuration, minutesBetween, monthGrid, nextCode,
  searchShoots, shiftMonth, statusOf, takenKit,
} from "./schedule.ts";
import { seed } from "./seed.ts";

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
  assert.equal(busyPeople(data.shoots, today, live.id).has("kasun"), false);
  assert.equal(takenKit(data.shoots, today).get("sony-fx3-1"), live);
  assert.equal(takenKit(data.shoots, addDays(today, 3)).size, 0);
});

test("search matches every word across code, client, place and crew", () => {
  assert.equal(searchShoots(data, "galle kasun").length, 2);
  assert.equal(searchShoots(data, "vs-0141")[0].name, "Villa lookbook");
  assert.equal(searchShoots(data, "galle leah").length, 0);
});

test("dummy data is consistent at any hour", () => {
  assert.equal(nextCode(data.shoots), "VS-0153");
  for (const hour of ["00", "12", "23"]) {
    const { shoots, users } = seed(`${today}T${hour}:59`);
    for (const shoot of shoots) {
      assert.ok(shoot.call < shoot.wrap, shoot.code);
      const busy = busyPeople(shoots, shoot.date, shoot.id);
      const taken = takenKit(shoots, shoot.date, shoot.id);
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
