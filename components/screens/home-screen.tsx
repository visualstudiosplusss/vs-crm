"use client";

import { byDate, canManage, dayLabel, elapsed, formatDay, isOn, isOpen, statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { FreeToday } from "../home/free-today";
import { MissingList } from "../home/missing-list";
import { WeekStrip } from "../home/week-strip";
import { FolderCard } from "../shoots/folder-card";
import { ShootRows } from "../shoots/shoot-rows";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";

export function HomeScreen() {
  const { me, users, shoots, now, today } = useApp();
  const manages = canManage(me);
  const isMine = (shoot: (typeof shoots)[number]) => manages || isOn(shoot, me.id);

  const isLive = (shoot: (typeof shoots)[number]) => statusOf(shoot, today) === "live";

  const open = shoots
    .filter((s) => isOpen(s, today))
    .sort((a, b) => Number(isLive(b)) - Number(isLive(a)) || byDate(a, b));
  const [lead, ...rest] = open.filter(isMine);
  const others = open.filter((s) => !isMine(s));
  const allShoots = <IconButton icon="right" label="All shoots" href="/shoots" />;

  return (
    <>
      <PageHeader before={`Hello, ${me.name.split(" ")[0]}`} title={formatDay(today, { weekday: "long" })} sub={formatDay(today, { day: "numeric", month: "long" })} />
      <WeekStrip today={today} shoots={shoots.filter(isMine)} />
      <div className="mt-1.5 grid grid-flow-row-dense gap-1.5 lg:grid-cols-2 xl:grid-cols-[2fr_1fr]">
        {/* On desktop both columns share one grid, so their rows line up. */}
        <div className="max-lg:space-y-1.5 lg:contents *:lg:col-start-1">
          {lead ? (
            <FolderCard shoot={lead} users={users} now={now} href={`/shoots/${lead.id}`} tone={isLive(lead) ? "lime" : "ink"}>
              {isLive(lead) && (
                <p className="mt-8 text-display">
                  {elapsed(lead.logs.slice(-1), now)}
                  <span className="mt-2 block text-body tracking-normal">{dayLabel(lead, lead.logs.at(-1)!.start.slice(0, 10))}</span>
                </p>
              )}
            </FolderCard>
          ) : (
            <Section title="Your next shoot">
              <Empty href={manages ? "/shoots/new" : "/calendar"} action={manages ? "Plan a shoot" : "See the calendar"}>
                {manages ? "Nothing is planned." : "You are not assigned to anything yet."}
              </Empty>
            </Section>
          )}
          {rest.length > 0 && <Section title={manages ? "Next up" : "Also yours"} aside={allShoots}><ShootRows shoots={rest.slice(0, 5)} /></Section>}
        </div>
        <div className="max-lg:space-y-1.5 lg:contents *:lg:col-start-2">
          {manages && <FreeToday users={users} shoots={shoots} today={today} />}
          <MissingList shoots={open} me={me} />
          {others.length > 0 && <Section title="Other shoots" aside={allShoots}><ShootRows shoots={others.slice(0, 5)} /></Section>}
        </div>
      </div>
    </>
  );
}
