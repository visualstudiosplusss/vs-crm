"use client";

import { canManage } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { CrewSection } from "../shoots/crew-section";
import { FolderCard } from "../shoots/folder-card";
import { KitSection } from "../shoots/kit-section";
import { LocationSection } from "../shoots/location-section";
import { Proposal } from "../shoots/proposal";
import { TimeLog } from "../shoots/time-log";
import { WithShoot } from "../shoots/with-shoot";
import { IconButton } from "../ui/icon-button";
import { TopBar } from "../ui/top-bar";

export function ShootScreen({ id }: { id: string }) {
  const { me, users, now } = useApp();
  return (
    <WithShoot id={id}>
      {(shoot) => (
        <>
          <TopBar back="/shoots" backLabel="shoots">
            {canManage(me) && (
              <div className="flex gap-2">
                <IconButton look="glass" icon="reschedule" label="Reschedule" href={`/shoots/${shoot.id}/reschedule`} />
                <IconButton look="glass" icon="edit" label="Edit shoot" href={`/shoots/${shoot.id}/edit`} />
              </div>
            )}
          </TopBar>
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
