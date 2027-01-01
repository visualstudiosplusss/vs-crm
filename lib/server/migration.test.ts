import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { USUAL } from "../projects.ts";
import { readData } from "./data.ts";
import { startTestDb } from "./test-db.ts";

test("moving to projects keeps every shoot, proposal, PDF, task and comment", async () => {
  const pg = await startTestDb("0003");
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  try {
    await pg.sql(`
      insert into users (id, name, email, role) values ('${id(1)}', 'Mina', 'mina@example.com', 'creative'), ('${id(2)}', 'Omar', 'omar@example.com', 'camera');
      insert into clients (id, name) values ('${id(3)}', 'Kite & Co');
      insert into locations (id, name) values ('${id(4)}', 'Lagoon');
      insert into shoots (id, code, name, client_id, location_id, start_date, end_date, call_time, wrap_time, proposal, archived_at) values
        ('${id(10)}', 'A', 'Shot', '${id(3)}', '${id(4)}', '2026-12-01', '2026-12-01', '09:00', '17:00', 'Low horizon', null),
        ('${id(11)}', 'B', 'Planned', '${id(3)}', '${id(4)}', '2027-02-01', '2027-02-01', '09:00', '17:00', '', null),
        ('${id(12)}', 'C', 'Finished', '${id(3)}', '${id(4)}', '2026-11-01', '2026-11-01', '09:00', '17:00', '', now());
      insert into shoot_crew (shoot_id, job, user_id) values ('${id(10)}', 'creative', '${id(1)}'), ('${id(10)}', 'camera', '${id(2)}');
      insert into day_logs (shoot_id, day, started_at, ended_at) values ('${id(10)}', '2026-12-01', '2026-12-01 09:00', '2026-12-01 16:00');
      insert into proposal_files (id, shoot_id, name, size, uploaded_by, ready_at) values ('${id(20)}', '${id(10)}', 'Idea.pdf', 9, '${id(1)}', now());
      insert into stages (id, shoot_id, name, position, done) values ('${id(30)}', '${id(10)}', 'Doing', 0, false), ('${id(31)}', '${id(10)}', 'Done', 1, true), ('${id(32)}', '${id(12)}', 'Doing', 0, false), ('${id(33)}', '${id(12)}', 'Done', 1, true);
      insert into tasks (id, shoot_id, title, stage_id, position) values ('${id(40)}', '${id(10)}', 'Rough cut', '${id(30)}', 0), ('${id(41)}', '${id(12)}', 'Deliver', '${id(33)}', 0);
      insert into task_comments (id, task_id, author_id, body) values ('${id(50)}', '${id(40)}', '${id(1)}', 'Shorter');`);
    for (const name of ["0003_projects", "0004_todos", "0005_shoot_link", "0006_card_reviews", "0007_columns", "0008_push_devices", "0009_locked_stages", "0010_pins", "0011_history_by_time", "0012_second_roles", "0013_closed_accounts", "0014_role_rules", "0015_errands", "0016_leave", "0017_leave_approval", "0018_space_members", "0019_works", "0020_project_setup", "0021_templates", "0022_first_templates", "0023_own_steps"]) await pg.sql(readFileSync(join(import.meta.dirname, `../../prisma/migrations/${name}/migration.sql`), "utf8"));

    const { projects, shoots, spaces, templates } = await readData(pg.db);
    const of = (name: string) => projects.find((p) => p.name === name)!;
    assert.deepEqual(shoots.map((s) => [s.name, s.project === of(s.name).id, s.client]), [["Finished", true, "Kite & Co"], ["Shot", true, "Kite & Co"], ["Planned", true, "Kite & Co"]]);
    assert.deepEqual([of("Shot").step, of("Planned").step, of("Finished").step, of("Finished").archived], ["editing", "shooting", "published", true]);
    const { proposal, creative, files, stages, tasks, space } = of("Shot");
    assert.deepEqual([proposal, creative, files, stages.map((s) => s.name), space], ["Low horizon", id(1), [{ id: id(20), name: "Idea.pdf", size: 9 }], ["Doing", "Done"], spaces[0].id]);
    assert.deepEqual(tasks.map((t) => [t.title, t.stage, t.comments[0].text]), [["Rough cut", id(30), "Shorter"]]);
    assert.deepEqual(templates.map((t) => t.name), ["Blank", "Design", "Video production", "Web development"]);
    assert.deepEqual(templates[2].setup, USUAL);
    assert.equal(of("Planned").stages.at(-1)?.done, true);
  } finally {
    await pg.stop();
  }
});
