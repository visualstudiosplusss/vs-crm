"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { isAway, isShort, leaveLook, leaveName, leaveOf } from "@/lib/leave";
import { addDays, formatDay, isOn, logOn, runsOn, titleOf } from "@/lib/schedule";
import type { Activity } from "@/lib/server/activity";
import { useApp } from "@/lib/store";
import { isDone, isLate, spanOf, type ProjectTask } from "@/lib/tasks";
import type { Day, Leave, Shoot, User } from "@/lib/types";
import { ActivityLine } from "../home/activity-line";
import { TaskRows } from "../project/task-rows";
import { DatePicker } from "../ui/date-field";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Mark } from "../ui/mark";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { field, list } from "../ui/styles";

/** What everyone did on one day, and what they were on. For admins. */
export function ReportScreen({ day, activity }: { day: Day; activity: Activity[] }) {
  const { me, users, everyone, projects, shoots, leaves, films, today } = useApp();
  const router = useRouter();
  if (me.role !== "admin") return <Section title="Daily report"><Empty href="/" action="Home">Only admins can see the daily report.</Empty></Section>;

  const isToday = day === today, open = (to: Day) => router.push(`/report?day=${to}`);
  // The app knows where a task is now, not where it was. Today also has what is late or already started, whatever its dates.
  const tasks: ProjectTask[] = projects.flatMap((project) => project.tasks.filter((task) => {
    const span = spanOf(task);
    return (span && span[0] <= day && span[1] >= day) || (isToday && !isDone(project, task) && (isLate(project, task, today) || task.stage !== project.stages[0]?.id));
  }).map((task) => ({ project, task })));
  const onDay = shoots.filter((shoot) => !shoot.archived && runsOn(shoot, day));

  // Someone whose account is gone still did what they did.
  const people = everyone.filter((user) => users.includes(user) || activity.some((a) => a.by === user.id)).map((user) => ({
    user, leave: leaveOf(leaves, user.id, day), did: activity.filter((a) => a.by === user.id),
    on: onDay.filter((shoot) => isOn(shoot, user.id)), tasks: tasks.filter(({ task }) => task.assignee === user.id),
  }));
  const busy = people.filter(({ did, on, tasks }) => did.length || on.length || tasks.length).sort((a, b) => b.did.length - a.did.length);
  const quiet = people.filter((person) => !busy.includes(person));
  const active = people.filter(({ did }) => did.length).length;
  const finished = new Set(activity.filter((a) => a.about === "task" && a.verb === "moved" && a.tone === "green").map((a) => a.name)).size;
  const away = leaves.filter((leave) => leave.status === "approved" && isAway(leave, day)).length;

  return (
    <>
      <PageHeader title="Daily report" sub={<><Mark steady tint="blue">{active || "no"} {active === 1 ? "person" : "people"}</Mark> made changes, <Mark steady tint="green">{finished || "no"} {finished === 1 ? "task" : "tasks"}</Mark> finished{films && <>, <Mark steady tint="pink">{onDay.length || "no"} {onDay.length === 1 ? "shoot" : "shoots"}</Mark></>} and <Mark steady tint="violet">{away || "nobody"}</Mark> on leave.</>}>
        <div className="flex items-center gap-2">
          <IconButton icon="left" label="Day before" href={`/report?day=${addDays(day, -1)}`} />
          <DatePicker aria-label={`Day, ${formatDay(day, { day: "numeric", month: "long" })}`} value={day} max={today} onPick={open} className={`${field} flex w-44! items-center justify-between gap-2`}>{formatDay(day, { day: "numeric", month: "short", year: "numeric" })} <Icon name="calendar" size={18} /></DatePicker>
          <span className={isToday ? "invisible" : ""}><IconButton icon="right" label="Day after" href={`/report?day=${addDays(day, 1)}`} /></span>
        </div>
      </PageHeader>
      <h2 className="mb-3 px-2 text-lead font-extrabold md:px-0">{isToday ? "Today, " : ""}{formatDay(day, { weekday: "long", day: "numeric", month: "long" })}</h2>
      <div className="grid grid-cols-1 items-start gap-4 *:min-w-0 lg:grid-cols-2">
        {busy.map((person) => <PersonDay key={person.user.id} {...person} day={day} isToday={isToday} />)}
        {quiet.length > 0 && (
          <Section title="Nothing recorded" count={quiet.length}>
            <ul className={list}>{quiet.map(({ user, leave }) => <li key={user.id}><Person user={user} detail={titleOf(user)}>{leave && <LeavePill leave={leave} />}</Person></li>)}</ul>
          </Section>
        )}
      </div>
    </>
  );
}

const LeavePill = ({ leave }: { leave: Leave }) => <span className={`shrink-0 rounded-full px-2 py-1 text-tiny font-medium ${leaveLook(leave)}`}>{leaveName(leave)}{isShort(leave) && ` ${leave.start} to ${leave.end}`}</span>;
const Part = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="mt-4"><h3 className="mb-2 font-extrabold">{title}</h3>{children}</div>;

function PersonDay({ user, leave, did, on, tasks, day, isToday }: { user: User; leave?: Leave; did: Activity[]; on: Shoot[]; tasks: ProjectTask[]; day: Day; isToday: boolean }) {
  const lines = (some: Activity[]) => (
    <ol className="grid grid-cols-1 gap-2">
      {some.map((a) => <li key={a.id} className="relative flex gap-3 text-small text-mute"><span className="mt-0.5 w-10 shrink-0 leading-6 tabular-nums">{a.at.slice(11)}</span><div className="min-w-0 flex-1"><ActivityLine {...a} /></div></li>)}
    </ol>
  );
  return (
    <section aria-label={user.name} className="rounded-block pane p-4 sm:p-5">
      <Person user={user} detail={titleOf(user)}>{leave && <LeavePill leave={leave} />}</Person>
      <Part title={`Did (${did.length})`}>
        {did.length ? lines(did.slice(0, 8)) : <p className="text-small text-mute">No changes in the app.</p>}
        {did.length > 8 && <details className="mt-2"><summary className="min-h-8 cursor-pointer text-small font-medium">{did.length - 8} more</summary>{lines(did.slice(8))}</details>}
      </Part>
      {on.length > 0 && (
        <Part title="On a shoot">
          <ul className="grid gap-2">
            {on.map((shoot) => {
              const log = logOn(shoot, day);
              return <li key={shoot.id}><Link href={`/shoots/${shoot.id}`} className="block rounded-xl bg-pink px-3 py-2"><span className="block font-semibold">{shoot.name}</span><span className="block text-small">{log ? `Started ${log.start.slice(11)}, ${log.end ? `ended ${log.end.slice(11)}` : "not ended"}` : `Planned ${shoot.call} to ${shoot.wrap}, not started`}</span></Link></li>;
            })}
          </ul>
        </Part>
      )}
      {tasks.length > 0 && <Part title={isToday ? `Tasks (${tasks.length})` : `Tasks for that day, as they are now (${tasks.length})`}><TaskRows tasks={tasks} /></Part>}
    </section>
  );
}
