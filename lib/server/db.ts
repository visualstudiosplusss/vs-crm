import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";
import { PrismaClient } from "../generated/prisma/client";

function connect() {
  const pool = new Pool({
    // Says outright what pg already does with "require": check the server's certificate.
    connectionString: process.env.DATABASE_URL?.replace("sslmode=require", "sslmode=verify-full"),
    // Few per function, because many functions can run at once. Neon's pooler shares the rest.
    max: 5, idleTimeoutMillis: 5000, connectionTimeoutMillis: 5000, query_timeout: 8000,
  });
  attachDatabasePool(pool);
  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

// The dev server reloads this file often, and each reload would open more connections.
const kept = globalThis as { db?: PrismaClient };
export const db = (kept.db ??= connect());
