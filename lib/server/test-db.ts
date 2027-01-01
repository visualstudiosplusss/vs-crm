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

/** A real, empty Postgres for one test run, with the real migrations, or only those before `until`. Never touches Neon. */
export async function startTestDb(until = "~") {
  const dir = mkdtempSync(join(tmpdir(), "vs-shoots-"));
  const port = await freePort();
  const server = new EmbeddedPostgres({
    databaseDir: join(dir, "data"), port, user: "test", password: "test", persistent: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    // Its separate read and write processes can outlive the server on Windows, and then stopping never ends.
    postgresFlags: ["-c", "io_method=sync", "-c", "timezone=GMT"], onLog: () => {}, onError: () => {},
  });
  await server.initialise();
  await server.start();
  const pool = new Pool({ connectionString: `postgresql://test:test@localhost:${port}/postgres`, max: 10 });
  const migrations = join(import.meta.dirname, "../../prisma/migrations");
  for (const name of readdirSync(migrations, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).filter((name) => name < until).sort()) {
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
      // Windows can hold on to the files after the server stops. A leftover temp folder is no reason to fail.
      try { rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 200 }); } catch {}
    },
  };
}
