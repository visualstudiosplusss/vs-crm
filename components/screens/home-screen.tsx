"use client";

import Link from "next/link";
import { addDays, busyPeople, byDate, can, canPickKit, formatDay, isCrew, isOn, isOpen, runsOn, statusOf } from "@/lib/schedule";
import { isOff, leaveOf } from "@/lib/leave";
import { yourTurn } from "@/lib/projects";
import type { Activity } from "@/lib/server/activity";
import { useApp } from "@/lib/store";
import { isLate, openTasks } from "@/lib/tasks";
import { NotificationsBanner } from "../account/notifications";
import { ActivityFeed } from "../home/activity-feed";
import { HomePanel } from "../home/home-panel";
import { OwnNumbers, PeopleNumbers, ProjectNumbers } from "../overview/numbers";
import { TasksByDate } from "../project/task-rows";
import { Empty } from "../ui/empty";
import { Mark } from "../ui/mark";
import { Section } from "../ui/section";
import { chip, frame } from "../ui/styles";

export function HomeScreen({ activity }: { activity: Promise<Activity[]> }) {
  const { me, users, projects, shoots, booked, leaves, films, today } = useApp();
  const manages = can(me, "see");
  const isMine = (shoot: (typeof shoots)[number]) => manages || isOn(shoot, me.id);

  const isLive = (shoot: (typeof shoots)[number]) => statusOf(shoot, today) === "live";

  const open = shoots
    .filter((s) => isOpen(s, today))
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || byDate(a, b));
  const mine = open.filter(isMine);
  const others = open.filter((s) => !isMine(s));
  const myTasks = openTasks(projects, (task) => task.assignee === me.id);
  const tasks = manages ? openTasks(projects, (task) => !!task.due || task.assignee === me.id) : myTasks;

  const week = addDays(today, 6);
  const plans = manages ? openTasks(projects, () => true) : myTasks;
  const late = plans.filter(({ project, task }) => isLate(project, task, today)).length;
  const dueSoon = plans.filter(({ task }) => task.due && task.due >= today && task.due <= week).length;
  const onToday = mine.filter((shoot) => runsOn(shoot, today)).length;
  const busy = busyPeople(booked, today);
  const crew = users.filter((user) => busy.has(user.id) || isCrew(user));
  const free = crew.filter((user) => !busy.has(user.id) && !isOff(leaveOf(leaves, user.id, today))).length;
  const toTasks = manages ? "/team" : "#tasks";

  const waiting = projects.flatMap((project) => { const turn = yourTurn(project, me, shoots, today); return turn ? [{ project, ...turn }] : []; });
  const gaps = open.filter((shoot) => !shoot.kit.length && (manages || canPickKit(me, shoot)));
  const shooting = mine.length > 0 || (films && (me.role !== "editor" || isCrew(me)));
  const panel = shooting || waiting.length > 0 || gaps.length > 0 || others.length > 0;

  return (
    <div className={frame}>
      <header className="px-2 pt-4 pb-4 lg:shrink-0 lg:px-0 lg:pt-4">
        <h1 className="text-title">{formatDay(today, { weekday: "long", day: "numeric", month: "long" })}</h1>
        <p className="mt-2 max-w-4xl text-lead leading-8! text-coal">
          {me.name.split(" ")[0]}, {films ? <>{manages ? (onToday === 1 ? "there is " : "there are ") : "you have "}<Mark tint="blue" href={`/calendar?date=${today}`}>{onToday || "no"} {onToday === 1 ? "shoot" : "shoots"}</Mark> today,{" "}</> : manages ? (dueSoon === 1 ? "there is " : "there are ") : "you have "}
          <Mark tint="amber" href={toTasks}>{dueSoon || "no"} {dueSoon === 1 ? "task" : "tasks"}</Mark> due this week and{" "}
          {late ? <><Mark tint="red" href={toTasks}>{late} late</Mark>.</> : <><Mark tint="green">nothing late</Mark>.</>}
          {manages && films && <>{" "}<Mark tint="green" href="/calendar?view=people">{free} of {crew.length} crew</Mark> {free === 1 ? "is" : "are"} free.</>}
        </p>
      </header>
      <NotificationsBanner />
      {/* On desktop the numbers on top and three cards below. Phones start with what is on now, and have the numbers after the tasks. */}
      <div className="flex flex-col gap-4 *:min-w-0 lg:min-h-0 lg:flex-1">
        <div className={`grid grid-cols-1 gap-4 *:min-w-0 max-lg:order-3 lg:shrink-0 ${manages ? "lg:grid-cols-[2fr_1fr] lg:*:h-full" : "lg:auto-cols-fr lg:grid-flow-col"}`}>
          {manages ? <><ProjectNumbers aside={<Link href="/overview" className={chip}>See the timeline</Link>} /><PeopleNumbers most={3} /></> : <OwnNumbers />}
        </div>
        <div className="contents gap-4 *:min-w-0 lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-3 lg:grid-rows-[minmax(0,1fr)]">
          <Section fit title={manages ? "Team tasks" : "Your tasks"} count={tasks.length} className={`scroll-mt-4 max-lg:order-2 ${panel ? "" : "lg:col-span-2"}`} aside={manages && <Link href="/team" className={chip}>See all</Link>}>
            <div id="tasks">{tasks.length ? <TasksByDate tasks={manages ? tasks.slice(0, 12) : tasks} /> : <Empty>{manages ? "No open tasks with a date." : "Nothing to do right now. New tasks from a project manager show up here."}</Empty>}</div>
          </Section>
          {panel && <HomePanel className="max-lg:order-1" waiting={waiting} gaps={gaps} mine={shooting ? mine : undefined} others={others} crew={manages && films} plans={can(me, "projects")} users={users} me={me} today={today} />}
          <ActivityFeed activity={activity} className="max-lg:order-4" />
        </div>
      </div>
    </div>
  );
}
