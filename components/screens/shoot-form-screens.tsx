"use client";

import { useSearchParams } from "next/navigation";
import { canManage, isDay, nextCode } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { ShootForm } from "../shoots/shoot-form";
import { WithShoot } from "../shoots/with-shoot";
import { BackLink } from "../ui/back-link";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";

function ManagersOnly({ children }: { children: React.ReactNode }) {
  const { me } = useApp();
  if (canManage(me)) return children;
  return <Section title="Plan a shoot"><Empty href="/" action="Home">Only project managers and admins can plan shoots.</Empty></Section>;
}

export function NewShootScreen() {
  const { shoots, today, ready } = useApp();
  const asked = useSearchParams().get("date");
  const date = isDay(asked) ? asked : today;
  const code = nextCode(shoots);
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
  return (
    <ManagersOnly>
      <WithShoot id={id}>
        {(shoot) => (
          <>
            <div className="px-3 py-2"><BackLink href={`/shoots/${id}`}>{shoot.name}</BackLink></div>
            <PageHeader title="Edit shoot" sub={shoot.code} />
            <ShootForm shoot={shoot} />
          </>
        )}
      </WithShoot>
    </ManagersOnly>
  );
}
