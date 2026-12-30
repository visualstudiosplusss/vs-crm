"use client";

import { useApp } from "@/lib/store";
import type { Project } from "@/lib/types";
import { Empty } from "../ui/empty";
import { Section } from "../ui/section";

/** Finds a project by id, or says it is missing. `editing` keeps archived ones out. */
export function WithProject({ id, editing, children }: { id: string; editing?: boolean; children: (project: Project) => React.ReactNode }) {
  const { projects, oldProjects } = useApp();
  const project = [...projects, ...oldProjects].find((p) => p.id === id);
  if (project?.archived && editing) return <Section title="Archived"><Empty href={`/projects/${id}`} action="Open the project">Restore {project.name} before you change it.</Empty></Section>;
  if (project) return children(project);
  return <Section title="Project not found"><Empty href="/projects" action="All projects">This project does not exist, or was deleted.</Empty></Section>;
}
