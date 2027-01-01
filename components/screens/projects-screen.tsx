"use client";

import Link from "next/link";
import { useState } from "react";
import { groupOf, sharedSteps } from "@/lib/projects";
import { can } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Project, Space } from "@/lib/types";
import { ProjectCard } from "../project/project-card";
import { leadsOf } from "../account/space-members";
import { SpaceDialog } from "../project/space-dialog";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section, SteadyCount } from "../ui/section";
import { BlockLink } from "../ui/block-link";
import { button, chip, pinned, search } from "../ui/styles";

/** Every project, grouped by space. */
export function ProjectsScreen() {
  const { me, users: people, everyone: users, spaces, projects, oldProjects, films } = useApp();
  const [query, setQuery] = useState("");
  const [step, setStep] = useState("");
  const [editing, setEditing] = useState<{ space?: Space }>();
  const manages = can(me, "projects");

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = (list: Project[]) => list.filter((project) => words.every((word) => `${project.name} ${project.client}`.toLowerCase().includes(word)));
  const first = (project: Project) => Number(!!me.pins?.includes(project.id));
  const [open, old] = [matching(projects), matching(oldProjects)];
  const found = step === "archived" ? old : open.filter((project) => !step || groupOf(project.step) === step);
  const steps = [
    { value: "", label: "All", count: open.length },
    ...sharedSteps(projects).map(({ step, name }) => ({ value: step as string, label: name, count: open.filter((project) => groupOf(project.step) === step).length })),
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
      <div role="group" aria-label="Show projects in step" className="glass relative flex max-w-full overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
        {steps.map(({ value, label, count }) => (
          <button key={value} type="button" aria-pressed={step === value} onClick={() => setStep(value)} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-small font-bold text-mute press hover:text-ink aria-pressed:glass-clear aria-pressed:text-ink">
            {label} <SteadyCount>{count}</SteadyCount>
          </button>
        ))}
      </div>
      </div>
      <div className="grid gap-8">
        {spaces.map((space) => {
          const inside = found.filter((project) => project.space === space.id).sort((a, b) => first(b) - first(a));
          const own = can(me, "projects", space.id), leads = leadsOf(people, space.id), members = people.filter((user) => user.role !== "admin" && user.spaces?.includes(space.id)).length;
          if (!inside.length && (filtered || !own)) return null;
          return (
            <section key={space.id} id={`space-${space.id}`} aria-label={space.name} className="scroll-mt-40">
              <div className="mb-2 flex min-h-11 items-center gap-2 px-2 lg:px-0">
                <h2 className="min-w-0 text-heading break-words"><Link href={`/spaces/${space.id}`} className="hover:underline">{space.name}</Link></h2>
                <span className="mr-auto text-heading text-mute">({inside.length})</span>
                {own && inside.length > 0 && <Link href={`/projects/new?space=${space.id}`} className={`${chip} gap-1.5`}><Icon name="plus" size={16} /> New project</Link>}
                {own && <IconButton look="bare" icon="more" label={`Edit space ${space.name}`} onClick={() => setEditing({ space })} />}
              </div>
              <p className="-mt-2 mb-3 px-2 text-small text-mute lg:px-0">{leads.length ? `Managed by ${new Intl.ListFormat("en-GB").format(leads.map((user) => user.name))}` : "No project manager yet"}, {members} {members === 1 ? "person" : "people"}</p>
              {inside.length
                ? <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{inside.map((project) => <ProjectCard key={project.id} project={project} users={users} href={`/projects/${project.id}`} />)}</ul>
                : <div className="flex flex-wrap items-center justify-between gap-4 rounded-block pane p-4 text-mute sm:px-6">No projects here yet.<Link href={`/projects/new?space=${space.id}`} className={button()}><Icon name="plus" size={20} /> New project</Link></div>}
            </section>
          );
        })}
        {!found.length && (filtered || !manages || !spaces.length) && <Section title="Nothing found"><Empty>{filtered ? "Try a shorter search or another step." : spaces.length ? "There are no projects yet." : "You are not in a space yet. An admin adds you to one."}</Empty></Section>}
        <div className="grid gap-4 sm:grid-cols-2">
          {manages && <button onClick={() => setEditing({})} className="flex min-h-16 items-center justify-between gap-4 rounded-block glass-clear press p-4 text-heading sm:p-6">New space <Icon name="plus" /></button>}
          {films && <BlockLink href="/shoots">All shoots</BlockLink>}
        </div>
      </div>
      {editing && <SpaceDialog space={editing.space} onClose={() => setEditing(undefined)} />}
    </>
  );
}
