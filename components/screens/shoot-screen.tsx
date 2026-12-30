"use client";

import { canManage, statusOf } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { ProjectSection } from "../project/project-section";
import { ArchivedNotice } from "../shoots/archived-notice";
import { CrewSection } from "../shoots/crew-section";
import { FolderCard } from "../shoots/folder-card";
import { KitSection } from "../shoots/kit-section";
import { LocationSection } from "../shoots/location-section";
import { Proposal } from "../shoots/proposal";
import { TimeLog } from "../shoots/time-log";
import { WithShoot } from "../shoots/with-shoot";
import { IconButton } from "../ui/icon-button";
import { modules } from "../ui/styles";
import { TopBar } from "../ui/top-bar";

export function ShootScreen({ id }: { id: string }) {
  const { me, users, now, today } = useApp();
  return (
    <WithShoot id={id}>
      {(shoot) => (
        <>
          <TopBar back="/shoots" backLabel="shoots">
            {canManage(me) && !shoot.archived && (
              <div className="flex gap-2">
                {/* A running shoot would keep counting hours out of sight, so its day ends first. */}
                {statusOf(shoot, today) !== "live" && <IconButton look="glass" icon="archive" label="Archive shoot" onClick={() => { tap({ do: "archive", id: shoot.id }); scrollTo(0, 0); }} />}
                <IconButton look="glass" icon="reschedule" label="Reschedule" href={`/shoots/${shoot.id}/reschedule`} />
                <IconButton look="glass" icon="edit" label="Edit shoot" href={`/shoots/${shoot.id}/edit`} />
              </div>
            )}
          </TopBar>
          {shoot.archived && <ArchivedNotice shoot={shoot} />}
          <div className={modules}>
            <div className="xl:col-span-2 *:lg:h-full"><FolderCard shoot={shoot} users={users} now={now} heading="h1" /></div>
            <TimeLog shoot={shoot} />
            <Proposal shoot={shoot} />
            <CrewSection shoot={shoot} users={users} />
            <div className="flex flex-col gap-4 *:last:grow">
              <KitSection shoot={shoot} me={me} />
              <LocationSection location={shoot.location} />
            </div>
            <ProjectSection shoot={shoot} />
          </div>
        </>
      )}
    </WithShoot>
  );
}
