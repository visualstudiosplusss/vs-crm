"use client";

import Link from "next/link";
import { canLinkShoot, can, statusOf } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { hasProposal } from "@/lib/projects";
import { DriveLink } from "../project/drive-link";
import { ProjectCard } from "../project/project-card";
import { ArchivedNotice } from "../shoots/archived-notice";
import { CrewSection } from "../shoots/crew-section";
import { FolderCard } from "../shoots/folder-card";
import { KitSection } from "../shoots/kit-section";
import { LocationSection } from "../shoots/location-section";
import { Proposal } from "../shoots/proposal";
import { TimeLog } from "../shoots/time-log";
import { WithShoot } from "../shoots/with-shoot";
import { Icon } from "../ui/icon";
import { Menu } from "../ui/menu";
import { Section } from "../ui/section";
import { chip, modules } from "../ui/styles";
import { TopBar } from "../ui/top-bar";

export function ShootScreen({ id }: { id: string }) {
  const { me, everyone: users, projects, oldProjects, now, today } = useApp();
  return (
    <WithShoot id={id}>
      {(shoot) => {
        const project = [...projects, ...oldProjects].find((p) => p.id === shoot.project)!;
        return (
        <>
          <TopBar back={`/projects/${shoot.project}`} backLabel={project.name}>
            {can(me, "shoots", shoot.space) && !shoot.archived && <Link href={`/shoots/${shoot.id}/reschedule`} className={`${chip} min-h-11 gap-1.5`}><Icon name="reschedule" size={16} /> Change dates</Link>}
            {can(me, "shoots", shoot.space) && !shoot.archived && (
              <Menu items={[
                { label: "Edit shoot", icon: "edit", href: `/shoots/${shoot.id}/edit` },
                // A running shoot would keep counting hours out of sight, so its day ends first.
                ...(statusOf(shoot, today) === "live" ? [] : [{ label: "Archive shoot", icon: "archive" as const, onClick: () => { tap({ do: "archive", id: shoot.id }); scrollTo(0, 0); } }]),
              ]} />
            )}
          </TopBar>
          {shoot.archived && <ArchivedNotice shoot={shoot} />}
          <div className={modules}>
            <div className="xl:col-span-2 *:lg:h-full"><FolderCard shoot={shoot} users={users} now={now} heading="h1" /></div>
            <TimeLog shoot={shoot} />
            {/* The crew prepares from it, so it is here too. */}
            {hasProposal(project) && <Proposal project={project} />}
            {(shoot.link || canLinkShoot(me, shoot)) && (
              <Section title="Photos and footage">
                <div className="mt-4"><DriveLink link={shoot.link} of={shoot.name} change={canLinkShoot(me, shoot) ? (link) => ({ do: "linkShoot", id: shoot.id, link }) : undefined} /></div>
              </Section>
            )}
            <CrewSection shoot={shoot} users={users} edit={can(me, "shoots", shoot.space) && !shoot.archived ? `/shoots/${shoot.id}/edit#crew` : undefined} />
            <div className="flex flex-col gap-4 *:last:grow">
              <KitSection shoot={shoot} me={me} />
              <LocationSection location={shoot.location} />
            </div>
            <ul className="lg:col-span-2 xl:col-span-3" aria-label="Project"><ProjectCard project={project} users={users} href={`/projects/${project.id}`} /></ul>
          </div>
        </>
        );
      }}
    </WithShoot>
  );
}
