"use client";

import { byDate, canManage, formatDay, isOn, isOpen, statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { FreeToday } from "../home/free-today";
import { MissingList } from "../home/missing-list";
import { WeekStrip } from "../home/week-strip";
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

  return (
    <>
      <PageHeader before={`Hello, ${me.name.split(" ")[0]}`} title={formatDay(today, { weekday: "long" })} sub={formatDay(today, { day: "numeric", month: "long" })} />
      <WeekStrip today={today} shoots={shoots.filter(isMine)} />
      {mine.length > 0 && <ShootCarousel label="Your shoots" shoots={mine.slice(0, 6)} />}
      <div className="mt-4 grid gap-4 max-lg:items-start lg:grid-cols-2">
        {!mine.length && (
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
