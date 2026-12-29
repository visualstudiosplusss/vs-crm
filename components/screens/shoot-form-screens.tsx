"use client";

import { useSearchParams } from "next/navigation";
import { canManage, earliestMove, isDay, nextCode, reschedule } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { ShootForm } from "../shoots/shoot-form";
import { WithShoot } from "../shoots/with-shoot";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { TopBar } from "../ui/top-bar";

export function ManagersOnly({ children }: { children: React.ReactNode }) {
  const { me } = useApp();
  if (canManage(me)) return children;
  return <Section title="Plan a shoot"><Empty href="/" action="Home">Only project managers and admins can plan shoots.</Empty></Section>;
}

export function NewShootScreen() {
  const { shoots, archive, today, ready } = useApp();
  const asked = useSearchParams().get("date");
  const date = isDay(asked) ? asked : today;
  const code = nextCode([...shoots, ...archive]);
  return (
    <ManagersOnly>
      <PageHeader title="New shoot" sub={code} />
      {/* The next free code depends on shoots saved in this browser, so wait for them. */}
      {ready && (
        <ShootForm shoot={{
          id: "", code, name: "", client: "", location: "", date, endDate: date,
          call: "09:00", wrap: "17:00", crew: {}, proposal: "", files: [], kit: [], logs: [],
        }} />
      )}
    </ManagersOnly>
  );
}

export function EditShootScreen({ id }: { id: string }) {
  const { today } = useApp();
  const params = useSearchParams();
  const date = params.get("date");
  // Dates and times handed over by the reschedule page.
  const planned = (shoot: Shoot): Shoot =>
    isDay(date) && date >= earliestMove(shoot, today)
      ? { ...reschedule(shoot, date, today), call: params.get("call") ?? shoot.call, wrap: params.get("wrap") ?? shoot.wrap }
      : shoot;
  return (
    <ManagersOnly>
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
