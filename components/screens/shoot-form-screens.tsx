"use client";

import { useSearchParams } from "next/navigation";
import { can, daysLeft, earliestMove, isDay, nextCode, replan } from "@/lib/schedule";
import { canShoot } from "@/lib/projects";
import { useApp } from "@/lib/store";
import type { Rule, Shoot } from "@/lib/types";
import { ShootForm } from "../shoots/shoot-form";
import { WithShoot } from "../shoots/with-shoot";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { TopBar } from "../ui/top-bar";

export function ManagersOnly({ rule, children }: { rule: Rule; children: React.ReactNode }) {
  const { me } = useApp();
  if (can(me, rule)) return children;
  return <Section title="Not for your role"><Empty href="/" action="Home">Your role does not let you plan {rule === "shoots" ? "shoots" : "projects"}.</Empty></Section>;
}

export function NewShootScreen() {
  const { me, projects, booked, archive, today } = useApp();
  const params = useSearchParams();
  const asked = params.get("date");
  const ready = projects.filter((p) => canShoot(p) && can(me, "shoots", p.space));
  const project = ready.find((p) => p.id === params.get("project")) ?? ready[0];
  const date = isDay(asked) ? asked : today;
  const code = nextCode([...booked, ...archive]);
  return (
    <ManagersOnly rule="shoots">
      <PageHeader title="New shoot" sub={code} />
      {!project ? <Section title="No project is ready"><Empty href="/projects/new" action="New project">A shoot belongs to a project. Start one with Shooting ticked, or finish the steps before it.</Empty></Section> : <ShootForm shoot={{
        id: "", project: project.id, code, name: project.name, space: project.space, client: project.client, location: "", date, endDate: date,
        call: "09:00", wrap: "17:00", crew: {}, kit: [], logs: [],
      }} />}
    </ManagersOnly>
  );
}

export function EditShootScreen({ id }: { id: string }) {
  const { today } = useApp();
  const params = useSearchParams();
  const date = params.get("date"), until = params.get("until");
  // Dates and times handed over by the reschedule page.
  const planned = (shoot: Shoot): Shoot =>
    isDay(date) && (date >= earliestMove(shoot, today) || date === daysLeft(shoot, today).date)
      ? { ...replan(shoot, date, isDay(until) ? until : undefined, today), call: params.get("call") ?? shoot.call, wrap: params.get("wrap") ?? shoot.wrap }
      : shoot;
  return (
    <ManagersOnly rule="shoots">
      <WithShoot id={id} editing>
        {(shoot) => (
          <>
            <TopBar back={`/shoots/${id}`} backLabel={shoot.name} />
            <PageHeader title="Edit shoot" sub={shoot.name} />
            <ShootForm shoot={shoot} start={planned(shoot)} />
          </>
        )}
      </WithShoot>
    </ManagersOnly>
  );
}
