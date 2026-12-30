// Puts the sample people, kit and shoots into an empty database: npm run db:seed
// Every sample account gets the password in SAMPLE_PASSWORD. Remove them, or give them new passwords, before real use.
import { PrismaPg } from "@prisma/adapter-pg";
import { config } from "dotenv";
import { PrismaClient } from "../lib/generated/prisma/client.ts";
import { localNow } from "../lib/schedule.ts";
import { seed } from "../lib/seed.ts";
import { fillDatabase } from "../lib/server/fill.ts";
import { hashPassword } from "../lib/server/login.ts";

config({ path: [".env.local", ".env"], quiet: true });
const password = process.env.SAMPLE_PASSWORD;
if (!password || password.length < 10) throw new Error("Set SAMPLE_PASSWORD to at least 10 characters. See .env.example.");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL_UNPOOLED?.replace("sslmode=require", "sslmode=verify-full") }) });
if (await db.user.count()) console.log("This database already has accounts, so nothing was added.");
else {
  await fillDatabase(db, seed(localNow()));
  for (const { id } of await db.user.findMany({ select: { id: true } })) await db.password.create({ data: { userId: id, hash: await hashPassword(password) } });
  console.log("Sample data added.");
}
await db.$disconnect();
