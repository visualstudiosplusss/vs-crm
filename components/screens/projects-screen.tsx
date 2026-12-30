"use client";

import { useState } from "react";
import { STEP_NAMES, STEPS } from "@/lib/projects";
import { can } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Project, Space } from "@/lib/types";
import { ProjectCard } from "../project/project-card";
import { SpaceDialog } from "../project/space-dialog";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { BlockLink } from "../ui/block-link";
import { pinned, search } from "../ui/styles";

/** Every project, grouped by space. */
export function ProjectsScreen() {
  const { me, everyone: users, spaces, projects, oldProjects } = useApp();
  const [query, setQuery] = useState("");
  const [step, setStep] = useState("");
  const [editing, setEditing] = useState<{ space?: Space }>();
  const manages = can(me, "projects");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = (list: Project[]) => list.filter((project) => words.every((word) => `${project.name} ${project.client}`.toLowerCase().includes(word)));
  const first = (project: Project) => Number(!!me.pins?.includes(project.id));
  const [open, old] = [matching(projects), matching(oldProjects)];
  const found = step === "archived" ? old : open.filter((project) => !step || project.step === step);
  const steps = [
    { value: "", label: "All", count: open.length },
    ...[...STEPS, "published" as const].map((name) => ({ value: name as string, label: STEP_NAMES[name], count: open.filter((project) => project.step === name).length })),
    ...(manages ? [{ value: "archived", label: "Archived", count: old.length }] : []),
  ];
  const filtered = !!step || words.length > 0;

  return (
    <>
      <PageHeader title="Projects" />
      <div className={pinned}>
      <label className="relative block w-full max-w-xl">
        <span className="sr-only">Search projects</span>
        <span className="absolute inset-y-0 left-4 z-1 grid place-items-center text-mute"><Icon name="search" size={20} /></span>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects or clients" className={search} />
      </label>
      <div role="group" aria-label="Show projects in step" className="relative -mx-2 -mb-6 flex gap-2 overflow-x-auto px-2 pt-1 pb-6 [scrollbar-width:none] md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:px-0">
        {steps.map(({ value, label, count }) => (
          <button key={value} type="button" aria-pressed={step === value} onClick={() => setStep(value)} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-medium transition-[scale] duration-500 ease-spring active:scale-95 not-aria-pressed:glass aria-pressed:bg-ink aria-pressed:text-white">
            {label} <span className="opacity-65">({count})</span>
          </button>
        ))}
      </div>
      </div>
      <div className="grid gap-8">
        {spaces.map((space) => {
          const inside = found.filter((project) => project.space === space.id).sort((a, b) => first(b) - first(a));
          if (!inside.length && (filtered || !manages)) return null;
          return (
            <section key={space.id} aria-label={space.name}>
              <div className="mb-2 flex min-h-11 items-center gap-2 px-2 lg:px-0">
                <h2 className="min-w-0 text-heading break-words">{space.name}</h2>
                <span className="mr-auto text-heading text-mute">({inside.length})</span>
                {manages && <IconButton look="bare" icon="more" label={`Edit space ${space.name}`} onClick={() => setEditing({ space })} />}
              </div>
              {inside.length
                ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{inside.map((project) => <ProjectCard key={project.id} project={project} users={users} href={`/projects/${project.id}`} />)}</ul>
                : <p className="rounded-block pane p-4 text-mute">No projects here yet.</p>}
            </section>
          );
        })}
        {!found.length && (filtered || !manages) && <Section title="Nothing found"><Empty>{filtered ? "Try a shorter search or another step." : "There are no projects yet."}</Empty></Section>}
        <div className="grid gap-4 sm:grid-cols-2">
          {manages && <button onClick={() => setEditing({})} className="flex min-h-16 items-center justify-between gap-4 rounded-block pane p-4 text-heading sm:p-6">New space <Icon name="plus" /></button>}
          <BlockLink href="/shoots">All shoots</BlockLink>
        </div>
      </div>
      {editing && <SpaceDialog space={editing.space} onClose={() => setEditing(undefined)} />}
    </>
  );
}
