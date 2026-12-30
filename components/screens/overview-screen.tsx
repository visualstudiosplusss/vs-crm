"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { canManage, formatDay, minutesBetween, statusOf } from "@/lib/schedule";
import type { Activity } from "@/lib/server/activity";
import { useApp } from "@/lib/store";
import { isDone, isLate, shortDay, stageLook } from "@/lib/tasks";
import type { Day, Shoot, User } from "@/lib/types";
import { Ring } from "../overview/ring";
import { SpanChart, type Bar } from "../overview/span-chart";
import { Avatar } from "../ui/avatar";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { field, list } from "../ui/styles";

const EDGE: Record<string, string> = { "bg-mute-soft": "border-mute", "bg-orange-soft": "border-orange", "bg-lilac-soft": "border-lilac", "bg-blue-soft": "border-blue", "bg-green-soft": "border-green" };

const share = (shoots: Shoot[]) => {
  const all = shoots.reduce((sum, shoot) => sum + shoot.tasks.length, 0);
  const done = shoots.reduce((sum, shoot) => sum + shoot.tasks.filter((task) => isDone(shoot, task)).length, 0);
  return { all, done, percent: all ? Math.round((done / all) * 100) : 0 };
};
/** Shot, and every task finished. */
const finished = (shoot: Shoot, today: Day) => statusOf(shoot, today) === "done" && shoot.tasks.every((task) => isDone(shoot, task));
const lastDay = (shoot: Shoot): Day => [shoot.endDate, ...shoot.tasks.flatMap((task) => task.due ?? [])].sort().at(-1)!;
const workers = (shoot: Shoot, users: User[]) => users.filter((user) => shoot.tasks.some((task) => task.assignee === user.id));

/** Progress, plans and recent changes, for all projects together or for one. */
export function OverviewScreen({ project, activity }: { project?: string; activity: Activity[] }) {
  const { me, users, shoots, today } = useApp();
  const router = useRouter();
  if (!canManage(me)) return <Section title="Overview"><Empty href="/" action="Home">Only project managers and admins see the overview.</Empty></Section>;

  const one = shoots.find((shoot) => shoot.id === project);
  const scope = one ? [one] : shoots;
  const open = shoots.filter((shoot) => !finished(shoot, today));
  const { all, done, percent } = share(scope);

  const bars: Bar[] = one
    ? [
      { id: one.id, name: "Shoot", note: "Shoot", href: `/shoots/${one.id}`, from: one.date, to: one.endDate, look: "bg-ink text-white", edge: "border-ink", people: [] },
      ...one.tasks.flatMap((task) => {
        const from = task.start ?? task.due, to = task.due ?? task.start;
        if (!from || !to) return [];
        const look = stageLook(one.stages, task.stage).column;
        return [{ id: task.id, name: task.title, note: one.stages.find((stage) => stage.id === task.stage)?.name ?? "", href: `/shoots/${one.id}/board?task=${task.id}`, from, to, look, edge: EDGE[look], people: users.filter((user) => user.id === task.assignee) }];
      }),
    ]
    : open.map((shoot, i) => {
      const look = ["bg-lilac-soft", "bg-orange-soft", "bg-blue-soft", "bg-green-soft"][i % 4];
      return { id: shoot.id, name: shoot.name, note: shoot.tasks.length ? `${share([shoot]).percent}% done` : "No tasks yet", href: `/overview?project=${shoot.id}`, from: shoot.date, to: lastDay(shoot), look, edge: EDGE[look], people: workers(shoot, users) };
    });

  const late = scope.reduce((sum, shoot) => sum + shoot.tasks.filter((task) => isLate(shoot, task, today)).length, 0);
  const upcoming = shoots.filter((shoot) => statusOf(shoot, today) === "upcoming").length;
  const totals: [string, number, string?][] = one
    ? [["Tasks", all], ["To finish", all - done, "bg-lilac"], ["Late", late], ["Completed", done]]
    : [["Projects", shoots.length], ["Upcoming", upcoming, "bg-lilac"], ["In progress", open.length - upcoming], ["Completed", shoots.length - open.length]];

  return (
    <>
      <PageHeader title={one ? one.name : "Overview"} sub={one ? one.client : "All projects"}>
        <label className="mt-6 block lg:mt-0">
          <span className="mb-2 block text-small font-medium">Project</span>
          <select value={one?.id ?? ""} onChange={(e) => router.replace(e.target.value ? `/overview?project=${e.target.value}` : "/overview")} className={field}>
            <option value="">All projects</option>
            {shoots.map((shoot) => <option key={shoot.id} value={shoot.id}>{shoot.code} {shoot.name}</option>)}
          </select>
        </label>
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="grid min-w-0 gap-4">
          <SpanChart key={project} bars={bars} today={today} />
          {!one && (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {open.map((shoot) => <ProjectCard key={shoot.id} shoot={shoot} users={users} today={today} />)}
            </ul>
          )}
        </div>
        <div className="grid gap-4">
          <Section title="Progress" aside={one && <IconButton icon="board" label="Open the board" href={`/shoots/${one.id}/board`} />}>
            <Ring share={percent} />
            <p className="mt-4 text-center text-small">{all ? `${done} of ${all} tasks done` : "No tasks yet"}</p>
          </Section>
          <dl className="grid grid-cols-2 gap-4">
            {totals.map(([label, count, tone = "bg-white"]) => (
              <div key={label} className={`flex flex-col-reverse rounded-block p-4 ${tone}`}><dt className="text-small">{label}</dt><dd className="text-title">{count}</dd></div>
            ))}
          </dl>
          <Section title="Recent activity">
            {activity.length ? (
              <ul className={list}>
                {activity.map(({ id, by, at, text }) => {
                  const user = users.find((u) => u.id === by);
                  return (
                    <li key={id} className="flex gap-4 py-4">
                      {user && <Avatar user={user} />}
                      <p className="min-w-0 break-words"><span className="font-medium">{user?.name}</span> {text}<span className="block text-small text-mute">{at.startsWith(today) ? "Today" : formatDay(at.slice(0, 10), { day: "numeric", month: "short" })}, {at.slice(11)}</span></p>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="text-mute">Nothing has changed yet.</p>}
          </Section>
        </div>
      </div>
    </>
  );
}

function ProjectCard({ shoot, users, today }: { shoot: Shoot; users: User[]; today: Day }) {
  const { percent } = share([shoot]);
  const comments = shoot.tasks.reduce((sum, task) => sum + task.comments.length, 0);
  const last = lastDay(shoot);
  const left = minutesBetween(`${today}T00:00`, `${last}T00:00`) / 1440;
  const time = last < today ? "Past its end" : left >= 14 ? `${Math.floor(left / 7)} weeks left` : left === 0 ? "Ends today" : `${left} ${left === 1 ? "day" : "days"} left`;
  return (
    <li>
      <Link href={`/overview?project=${shoot.id}`} className="block h-full rounded-block bg-white p-4">
        <span className="block font-medium break-words">{shoot.name}</span>
        <span className="block truncate text-small text-mute">{shoot.client}</span>
        <span className="mt-4 flex h-8 -space-x-2">{workers(shoot, users).slice(0, 4).map((user) => <Avatar key={user.id} user={user} size={30} />)}</span>
        <span className="mt-4 flex justify-between text-small"><span>Progress</span><span>{percent}%</span></span>
        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ground"><span className="block h-full rounded-full bg-green" style={{ width: `${percent}%` }} /></span>
        <span className="mt-4 flex items-center justify-between gap-2 text-small">
          <span className="text-mute">{shoot.tasks.length} tasks, {comments} comments</span>
          <span title={`Ends ${shortDay(last)}`} className={`shrink-0 rounded-full px-2 py-1 text-tiny font-medium ${last < today ? "bg-alert text-white" : "bg-lilac-soft"}`}>{time}</span>
        </span>
      </Link>
    </li>
  );
}
