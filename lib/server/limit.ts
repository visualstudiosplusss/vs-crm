import type { PrismaClient } from "../generated/prisma/client.ts";

/** Counts one request, and says if `key` is still within `max` per window. One atomic step, so parallel functions share the count. */
export async function withinLimit(db: PrismaClient, key: string, max: number, seconds: number): Promise<boolean> {
  const [row] = await db.$queryRaw<{ count: number }[]>`
    insert into rate_limits as r (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when r.window_start <= now() - make_interval(secs => ${seconds}) then 1 else r.count + 1 end,
      window_start = case when r.window_start <= now() - make_interval(secs => ${seconds}) then now() else r.window_start end
    returning count`;
  // Old rows go now and then, so the table stays small.
  if (Math.random() < 0.01) await db.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 86_400_000) } } });
  return row.count <= max;
}
