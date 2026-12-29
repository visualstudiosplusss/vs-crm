"use client";

import Link from "next/link";
import { canManage } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { CrewSection } from "../shoots/crew-section";
import { FolderCard } from "../shoots/folder-card";
import { KitSection } from "../shoots/kit-section";
import { LocationSection } from "../shoots/location-section";
import { Proposal } from "../shoots/proposal";
import { TimeLog } from "../shoots/time-log";
import { WithShoot } from "../shoots/with-shoot";
import { BackLink } from "../ui/back-link";
import { textLink } from "../ui/styles";

export function ShootScreen({ id }: { id: string }) {
  const { me, users, now } = useApp();
  return (
    <WithShoot id={id}>
      {(shoot) => (
        <>
          <div className="flex items-center justify-between px-3 py-2">
            <BackLink href="/shoots">Shoots</BackLink>
            {canManage(me) && <Link href={`/shoots/${shoot.id}/edit`} className={textLink}>Edit shoot</Link>}
          </div>
          <div className="grid items-start gap-1.5 lg:grid-cols-[3fr_2fr]">
            <div className="space-y-1.5">
              <FolderCard shoot={shoot} users={users} now={now} heading="h1" />
              <TimeLog shoot={shoot} />
              <Proposal shoot={shoot} />
            </div>
            <div className="space-y-1.5">
              <CrewSection shoot={shoot} users={users} />
              <KitSection shoot={shoot} me={me} />
              <LocationSection location={shoot.location} />
            </div>
          </div>
        </>
      )}
    </WithShoot>
  );
}
