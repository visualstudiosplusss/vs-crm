"use client";

import Link from "next/link";
import { Suspense, use } from "react";
import { addDays } from "@/lib/schedule";
import type { Activity } from "@/lib/server/activity";
import { useApp } from "@/lib/store";
import { shortDay } from "@/lib/tasks";
import { Avatar } from "../ui/avatar";
import { Mark } from "../ui/mark";
import { Section } from "../ui/section";

/** What happened lately, told in sentences from new to old. The server only sends what this person may see, after the rest of the page. */
export function ActivityFeed({ activity, className }: { activity: Promise<Activity[]>; className?: string }) {
  return (
    <Section title="Activity" fit className={className}>
      <Suspense fallback={<p className="text-mute">Loading…</p>}><Feed activity={activity} /></Suspense>
    </Section>
  );
}

function Feed({ activity }: { activity: Promise<Activity[]> }) {
  const { me, everyone: users, today } = useApp();
  const changes = use(activity);
  const dayOf = (at: string) => { const day = at.slice(0, 10); return day === today ? "Today" : day === addDays(today, -1) ? "Yesterday" : shortDay(day); };
  if (!changes.length) return <p className="text-mute">Nothing has happened yet. Changes to your projects show up here.</p>;
  return (
    <ol className="grid grid-cols-1">
      {changes.map(({ id, by, at, verb, name, to, tone, said, href }) => {
        const user = users.find((u) => u.id === by);
        const what = <span className="font-semibold text-ink">{name}</span>;
        return (
          // A line joins the faces from new to old.
          <li key={id} className="relative flex gap-3 pb-5 not-last:before:absolute not-last:before:top-10 not-last:before:bottom-0.5 not-last:before:left-4 not-last:before:w-0.5 not-last:before:rounded-full not-last:before:bg-line last:pb-0">
            {user && <Avatar user={user} size={34} />}
            <div className="min-w-0 flex-1 text-small text-mute">
              <p className="flex flex-wrap items-baseline gap-x-2"><span className="font-extrabold text-ink">{by === me.id ? "You" : user?.name.split(" ")[0]}</span><span className="text-tiny">{dayOf(at)}, {at.slice(11)}</span></p>
              <p className="mt-0.5 leading-6 break-words">
                {tone === "red" && !to ? <Mark tint="red">{verb}</Mark> : verb} {href ? <Link href={href} className="after:absolute after:inset-0 hover:underline">{what}</Link> : what}
                {to && <> {verb === "moved" && "to "}<Mark tint={tone ?? "blue"}>{to}</Mark></>}
              </p>
              {said && <p className="mt-1.5 line-clamp-2 rounded-2xl rounded-tl-md bg-ground px-3 py-2 text-ink">{said}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
