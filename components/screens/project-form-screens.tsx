"use client";

import { ProjectForm } from "../project/project-form";
import { WithProject } from "../project/with-project";
import { PageHeader } from "../ui/page-header";
import { TopBar } from "../ui/top-bar";
import { ManagersOnly } from "./shoot-form-screens";

export const NewProjectScreen = ({ space }: { space: string }) => <ManagersOnly rule="projects"><PageHeader title="New project" sub="Pick how it goes, or make your own" /><ProjectForm space={space} /></ManagersOnly>;

export const EditProjectScreen = ({ id }: { id: string }) => (
  <ManagersOnly rule="projects">
    <WithProject id={id} editing>
      {(project) => (
        <>
          <TopBar back={`/projects/${id}`} backLabel={project.name} />
          <PageHeader title="Edit project" sub={project.name} />
          <ProjectForm project={project} />
        </>
      )}
    </WithProject>
  </ManagersOnly>
);
