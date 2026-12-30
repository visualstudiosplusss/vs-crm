import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import EmbeddedPostgres from "embedded-postgres";
import { Pool } from "pg";
import { PrismaClient } from "../generated/prisma/client.ts";

const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });

/** A real, empty Postgres for one test run, with the real migrations. Never touches Neon. */
export async function startTestDb() {
  const dir = mkdtempSync(join(tmpdir(), "vs-shoots-"));
  const port = await freePort();
  const server = new EmbeddedPostgres({
    databaseDir: join(dir, "data"), port, user: "test", password: "test", persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"], onLog: () => {}, onError: () => {},
  });
  await server.initialise();
  await server.start();
  const pool = new Pool({ connectionString: `postgresql://test:test@localhost:${port}/postgres`, max: 10 });
  const migrations = join(import.meta.dirname, "../../prisma/migrations");
  for (const name of readdirSync(migrations, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()) {
    await pool.query(readFileSync(join(migrations, name, "migration.sql"), "utf8"));
  }
  const db = new PrismaClient({ adapter: new PrismaPg(pool) });
  return {
    db,
    sql: (text: string, values?: unknown[]) => pool.query(text, values),
    async stop() {
      await db.$disconnect();
      await pool.end();
      await server.stop();
      // Windows holds on to the files for a moment after the server stops.
      rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 });
    },
  };
}
