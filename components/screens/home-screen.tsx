"use client";

import { byDate, canManage, formatDay, isOn, isOpen, statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { openTasks } from "@/lib/tasks";
import { FreeToday } from "../home/free-today";
import { MissingList } from "../home/missing-list";
import { WeekStrip } from "../home/week-strip";
import { TaskRows } from "../project/task-rows";
import { ShootCarousel } from "../shoots/shoot-carousel";
import { ShootRows } from "../shoots/shoot-rows";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";

export function HomeScreen() {
  const { me, users, shoots, today } = useApp();
  const manages = canManage(me);
  const isMine = (shoot: (typeof shoots)[number]) => manages || isOn(shoot, me.id);

  const isLive = (shoot: (typeof shoots)[number]) => statusOf(shoot, today) === "live";

  const open = shoots
    .filter((s) => isOpen(s, today))
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || byDate(a, b));
  const mine = open.filter(isMine);
  const others = open.filter((s) => !isMine(s));
  const myTasks = openTasks(shoots, (task) => task.assignee === me.id);
  const deadlines = manages ? openTasks(shoots, (task) => !!task.due && task.assignee !== me.id) : [];

  return (
    <>
      <PageHeader before={`Hello, ${me.name.split(" ")[0]}`} title={formatDay(today, { weekday: "long" })} sub={formatDay(today, { day: "numeric", month: "long" })} />
      <WeekStrip today={today} shoots={shoots.filter(isMine)} />
      {mine.length > 0 && <ShootCarousel label="Your shoots" shoots={mine.slice(0, 6)} />}
      <div className="mt-4 grid gap-4 max-lg:items-start lg:grid-cols-2">
        {(myTasks.length > 0 || me.role === "editor") && (
          <Section title="Your tasks">{myTasks.length ? <TaskRows tasks={myTasks} /> : <Empty>Nothing to do right now. New tasks from a project manager show up here.</Empty>}</Section>
        )}
        {deadlines.length > 0 && <Section title="Deadlines" aside={<IconButton icon="board" label="Everyone's tasks" href="/team" />}><TaskRows tasks={deadlines.slice(0, 6)} /></Section>}
        {!mine.length && me.role !== "editor" && (
          <Section title="Your next shoot">
            <Empty href={manages ? "/shoots/new" : "/calendar"} action={manages ? "Plan a shoot" : "See the calendar"}>
              {manages ? "Nothing is planned." : "You are not assigned to anything yet."}
            </Empty>
          </Section>
        )}
        {manages && <FreeToday users={users} shoots={shoots} today={today} />}
        <MissingList shoots={open} me={me} />
        {others.length > 0 && <Section title="Other shoots" aside={<IconButton icon="right" label="All shoots" href="/shoots" />}><ShootRows shoots={others.slice(0, 5)} /></Section>}
      </div>
    </>
  );
}
