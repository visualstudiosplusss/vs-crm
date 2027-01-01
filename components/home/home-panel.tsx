"use client";

import Link from "next/link";
import { useState } from "react";
import type { Day, Shoot, User } from "@/lib/types";
import { ShootRows } from "../shoots/shoot-rows";
import { ShootCarousel } from "../shoots/shoot-carousel";
import { Empty } from "../ui/empty";
import { Section, SteadyCount } from "../ui/section";
import { chip } from "../ui/styles";
import { CrewToday } from "./crew-today";
import { MissingList } from "./missing-list";
import { WeekStrip } from "./week-strip";
import { WaitingProjects, type Waiting } from "./waiting-projects";

/** Smaller lists that share one card, one at a time. Only those with something in them have a tab. */
export function HomePanel({ waiting, mine, gaps, others, crew, plans, users, me, today, className }: {
  waiting: Waiting[]; /** Their open shoots, or all of them for those who manage. Left out for who does not shoot. */ mine?: Shoot[]; gaps: Shoot[]; /** Shoots without this person. */ others: Shoot[]; crew: boolean; plans: boolean; users: User[]; me: User; today: Day; className?: string;
}) {
  const tabs = [
    mine && { value: "shoots", label: "Shoots", count: mine.length, title: crew ? "Shoots" : "Your shoots", look: "aria-pressed:bg-pink" },
    waiting.length > 0 && { value: "do", label: "To do", count: waiting.length, title: "To do next", look: "aria-pressed:bg-violet" },
    gaps.length > 0 && { value: "kit", label: "Kit", count: gaps.length, title: "Kit to pick", look: "aria-pressed:bg-amber" },
    crew && { value: "crew", label: "Crew", title: "Crew today", look: "aria-pressed:bg-green" },
    others.length > 0 && { value: "others", label: "Other shoots", title: "Other shoots", look: "aria-pressed:bg-blue" },
  ].filter(Boolean) as { value: string; label: string; count?: number; title: string; look: string }[];
  const [picked, setPicked] = useState("");
  const tab = tabs.find(({ value }) => value === picked) ?? tabs[0];
  if (!tab) return null;
  return (
    <Section fit title={tab.title} className={className} aside={tab.value === "others" && <Link href="/shoots" className={chip}>All shoots</Link>}>
      {tabs.length > 1 && (
        <div role="group" aria-label="Show" className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {tabs.map(({ value, label, count, look }) => <button key={value} type="button" aria-pressed={value === tab.value} onClick={() => setPicked(value)} className={`min-h-10 shrink-0 rounded-lg px-3 text-small font-bold text-mute transition-colors hover:text-ink aria-pressed:text-ink ${look}`}>{label}{count !== undefined && <> <SteadyCount>{count}</SteadyCount></>}</button>)}
        </div>
      )}
      {tab.value === "shoots" ? (
        <>
          <WeekStrip today={today} shoots={mine!} />
          {mine!.length ? <ShootCarousel label={tab.title} shoots={mine!.slice(0, 6)} /> : <div className="mt-4"><Empty href={plans ? "/projects/new" : "/calendar"} action={plans ? "New project" : "See the calendar"}>{crew ? "Nothing is planned." : "You are not assigned to a shoot yet."}</Empty></div>}
        </>
      ) : tab.value === "do" ? <WaitingProjects waiting={waiting} />
        : tab.value === "kit" ? <MissingList gaps={gaps} users={users} me={me} today={today} />
        : tab.value === "crew" ? <CrewToday users={users} today={today} />
        : <ShootRows shoots={others.slice(0, 8)} />}
    </Section>
  );
}
