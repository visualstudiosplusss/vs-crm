"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { paintOf } from "../ui/time-chart";

export type Share = { label: string; value: number; look: string };

const TIP = { allowEscapeViewBox: { x: false, y: true }, cursor: false, shared: false, wrapperStyle: { zIndex: 20 }, contentStyle: { borderRadius: 12, border: "1.5px solid var(--color-line)", fontSize: 14, padding: "6px 12px" }, itemStyle: { color: "var(--color-ink)", padding: 0 }, labelFormatter: () => "" } as const;

/** One bar split by how many there are of each, with the numbers under it. */
export function ShareBar({ shares }: { shares: Share[] }) {
  const total = shares.reduce((sum, { value }) => sum + value, 0);
  return (
    <>
      {total > 0 ? (
        <ResponsiveContainer width="100%" height={20}>
          <BarChart accessibilityLayer={false} layout="vertical" data={[{}]} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barSize={16}>
            <XAxis type="number" hide domain={[0, total]} /><YAxis type="category" hide />
            <Tooltip {...TIP} />
            {shares.map(({ label, value, look }) => value > 0 && <Bar key={label} name={label} dataKey={() => value} stackId="all" fill={paintOf(look)} stroke="#fff" strokeWidth={2} radius={5} isAnimationActive={false} />)}
          </BarChart>
        </ResponsiveContainer>
      ) : <div aria-hidden className="h-4 rounded-md bg-well" />}
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap">
        {shares.map(({ label, value, look }) => (
          <div key={label} className="flex flex-row-reverse items-center justify-end gap-1.5">
            <dt className="flex items-center gap-1.5 text-tiny text-mute"><span aria-hidden className={`size-2 shrink-0 rounded-full ${look}`} /><span className="truncate">{label}</span></dt>
            <dd className="min-w-[2ch] text-right text-heading font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** Pixels per person, for the names and the bars beside them alike. */
const ROW = 44;

/** Who has how much to do. The red part is late. */
export function Workload({ people }: { people: { user: User; open: number; late: number }[] }) {
  const router = useRouter();
  const calendar = (user: User) => `/calendar?who=${user.id}`;
  const bar = { stackId: "open", stroke: "#fff", strokeWidth: 2, radius: 5, isAnimationActive: false, className: "cursor-pointer", onClick: (_: unknown, index: number) => router.push(calendar(people[index].user)) };
  return (
    <>
      <div className="grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)] gap-3">
        <ul>
          {people.map(({ user, open, late }) => (
            <li key={user.id}>
              <Link href={calendar(user)} style={{ height: ROW }} className="flex items-center gap-2.5 rounded-lg text-small hover:underline">
                <Avatar user={user} size={28} />
                <span className="min-w-0 flex-1 truncate font-medium">{user.name}</span>
                <span className="min-w-[2ch] text-right">{open}<span className="sr-only"> open{late > 0 && `, ${late} late`}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        <ResponsiveContainer width="100%" height={ROW * people.length}>
          <BarChart accessibilityLayer={false} layout="vertical" data={people} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barSize={16}>
            <XAxis type="number" hide domain={[0, "dataMax"]} /><YAxis type="category" hide />
            <Tooltip {...TIP} />
            <Bar {...bar} name="On time" dataKey={({ open, late }) => open - late} fill="var(--color-violet-deep)" />
            <Bar {...bar} name="Late" dataKey="late" fill="var(--color-red)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p aria-hidden className="mt-2 flex gap-4 text-tiny text-mute"><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-violet-deep" />On time</span><span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-red" />Late</span></p>
    </>
  );
}
