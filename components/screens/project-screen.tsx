"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { canShoot, hasProposal, stepName, stepNeeds, yourTurn } from "@/lib/projects";
import { byDate, can } from "@/lib/schedule";
import { save, setNotice, tap, useApp } from "@/lib/store";
import type { Project, Stage } from "@/lib/types";
import { Board } from "../project/board";
import { StepPill } from "../project/project-card";
import { NoTasks, ProjectSection } from "../project/project-section";
import { ProjectSteps } from "../project/project-steps";
import { StageDialog } from "../project/stage-dialog";
import { TaskDialog } from "../project/task-dialog";
import { TaskForm } from "../project/task-form";
import { TaskList } from "../project/task-list";
import { TemplateDialog } from "../project/template-dialog";
import { Timeline } from "../project/timeline";
import { WithProject } from "../project/with-project";
import { Proposal } from "../shoots/proposal";
import { ShootRows } from "../shoots/shoot-rows";
import { Dialog } from "../ui/dialog";
import { Empty } from "../ui/empty";
import { Headline } from "../ui/headline";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Menu } from "../ui/menu";
import { Section } from "../ui/section";
import { button, chip } from "../ui/styles";
import { Tabs } from "../ui/tabs";
import { TopBar } from "../ui/top-bar";

const VIEWS = [
  { value: "overview", label: "Overview", icon: "folder" }, { value: "list", label: "List", icon: "todo" },
  { value: "board", label: "Board", icon: "board" }, { value: "timeline", label: "Timeline", icon: "calendar" },
] as const;

/** Everything about one project on one page. Its two addresses only decide which tab is open. */
export function ProjectScreen({ id }: { id: string }) {
  const { me } = useApp();
  const page = `/projects/${id}`;
  const params = useSearchParams();
  const onBoard = usePathname().endsWith("/board");
  const view = onBoard ? VIEWS.find((v) => v.value === params.get("view"))?.value ?? "board" : "overview";
  const [adding, setAdding] = useState(false);
  const [stage, setStage] = useState<{ edit?: Stage }>();
  const [saves, setSaves] = useState(false);

  // The tab and the open task live in the URL, so a link to them can be shared.
  const go = (next: string, taskId?: string) =>
    window.history.replaceState(null, "", next === "overview" ? page : `${page}/board?view=${next}${taskId ? `&task=${taskId}` : ""}`);

  return (
    <WithProject id={id}>
      {(project) => {
        const open = project.tasks.find((task) => task.id === params.get("task"));
        const plans = !project.archived && can(me, "tasks", project.space), edits = !project.archived && can(me, "projects", project.space);
        const pinned = !!me.pins?.includes(id);
        const archive = async () => { if (confirm(`Archive ${project.name}?${project.steps.includes("shooting") ? " Its shoots are archived too, which frees their crew and kit." : ""}`)) setNotice((await save({ do: "archiveProject", id })).error ?? ""); };
        return (
          <>
            <TopBar back="/projects" backLabel="projects">
              {plans && project.stages.length > 0 && <button onClick={() => setAdding(true)} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full glass-clear press px-4 text-small font-medium sm:hidden"><Icon name="plus" size={16} /> Add task</button>}
              {!project.archived && <span className={plans || edits ? "max-sm:hidden" : ""}><IconButton look="glass" icon="tack" active={pinned} label={pinned ? "Unpin project" : "Pin project"} onClick={() => tap({ do: "pinProject", id, on: !pinned })} /></span>}
              {(plans || edits) && <Menu items={[
                { label: pinned ? "Unpin project" : "Pin project", icon: "tack", onClick: () => tap({ do: "pinProject", id, on: !pinned }) },
                ...(edits ? [{ label: "Edit project", icon: "edit" as const, href: `${page}/edit` }] : []),
                ...(plans && project.stages.length ? [{ label: "Add a stage", icon: "plus" as const, onClick: () => { if (view !== "board") go("board"); setStage({}); } }] : []),
                ...(edits ? [{ label: "Save as template", icon: "plus" as const, onClick: () => setSaves(true) }] : []),
                ...(can(me, "see") ? [{ label: "See the numbers", icon: "chart" as const, href: `/overview?project=${id}` }] : []),
                ...(edits ? [{ label: "Archive project", icon: "archive" as const, onClick: archive }] : []),
              ]} />}
            </TopBar>
            <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-2 pt-1 md:px-0">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <Headline size="text-title">{project.name}</Headline>
                <StepPill project={project} /><span className="text-mute">{project.client}</span>
              </div>
              {plans && project.stages.length > 0 && <button onClick={() => setAdding(true)} className={`${button()} max-sm:hidden`}><Icon name="plus" size={18} /> Add task</button>}
            </header>
            <div className="mb-4 px-2 md:px-0"><Tabs label="Show" options={VIEWS} value={view} onChange={(next) => go(next)} /></div>
            {project.archived && <Archived project={project} />}
            {view === "overview" ? <Overview project={project} /> : (
              <>
                <NextUp project={project} />
                {!project.stages.length ? <Section title="No tasks yet"><NoTasks project={project} /></Section>
                  : view === "list" ? <TaskList project={project} onOpen={(task) => go(view, task)} />
                  : view === "board" ? <Board project={project} onOpen={(task) => go(view, task)} onStage={(edit) => setStage({ edit })} />
                  : <Timeline project={project} onOpen={(task) => go(view, task)} />}
              </>
            )}
            {open && <TaskDialog key={open.id} project={project} task={open} onClose={() => go(view)} />}
            {saves && <TemplateDialog setup={{ steps: project.steps, names: project.names ?? {}, columns: project.stages.map((s) => s.name), deliver: [] }} onClose={() => setSaves(false)} />}
            {adding && <Dialog title="New task" onClose={() => setAdding(false)}><TaskForm project={project} onDone={() => setAdding(false)} /></Dialog>}
            {stage && <StageDialog project={project} stage={project.stages.find((s) => s.id === stage.edit?.id)} onClose={() => setStage(undefined)} />}
          </>
        );
      }}
    </WithProject>
  );
}

/** One line above the tasks: what this person does next, or what the project waits for. */
function NextUp({ project }: { project: Project }) {
  const { me, shoots, today } = useApp();
  if (project.archived || project.step === "published") return null;
  const turn = yourTurn(project, me, shoots, today);
  const needs = stepNeeds(project, shoots, today);
  if (!turn && (project.step === "editing" || !needs)) return null;
  return (
    <p className={`mb-4 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-2 ${turn ? "bg-green-soft" : "pane"}`}>
      <span className="min-w-0 flex-1"><span className="font-medium">{turn ? "Next: " : `${stepName(project, project.step)}: `}</span>{turn ? turn.what.charAt(0).toLowerCase() + turn.what.slice(1) : needs}</span>
      {turn && !turn.href.includes("/board") && <Link href={turn.href} className={chip}>Do it now</Link>}
    </p>
  );
}

function Overview({ project }: { project: Project }) {
  const { me, shoots, archive } = useApp();
  const edits = can(me, "projects", project.space) && !project.archived, books = can(me, "shoots", project.space) && canShoot(project);
  const own = (project.archived ? archive : shoots).filter((shoot) => shoot.project === project.id).sort(byDate);
  const asksClient = project.steps.includes("proposal") || project.steps.includes("approval");
  return (
    <div className="grid grid-cols-1 gap-4">
      <ProjectSteps project={project} />
      {/* Two stacks, so a short section never leaves a hole beside a long one. */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <div className="grid min-w-0 gap-4">
          <ProjectSection project={project} />
          {(asksClient || hasProposal(project)) && <Proposal project={project} />}
        </div>
        <div className="grid min-w-0 gap-4">
      {(project.scope || edits) && <Section title="Brief">{project.scope ? <p className="break-words whitespace-pre-line">{project.scope}</p> : <Link href={`/projects/${project.id}/edit`} className="inline-flex min-h-10 items-center gap-2 rounded-full glass-clear press px-4 text-small font-medium"><Icon name="plus" size={16} /> Write what the client asked for</Link>}</Section>}
      {project.steps.includes("shooting") && (
        <Section title="Shoots" aside={books && <Link href={`/shoots/new?project=${project.id}`} className={chip}>Book dates</Link>}>
          {own.length ? <ShootRows shoots={own} /> : <Empty>{canShoot(project) ? "Nothing planned yet. A project can have as many shoots as it needs, on any days." : "Shoots are planned after the client approves."}</Empty>}
        </Section>
      )}
        </div>
      </div>
    </div>
  );
}

function Archived({ project }: { project: Project }) {
  const { me } = useApp();
  const router = useRouter();
  const run = async (what: "restoreProject" | "deleteProject") => {
    const { error } = await save({ do: what, id: project.id });
    setNotice(error ?? "");
    if (!error && what === "deleteProject") router.replace("/projects");
  };
  return (
    <Section title="Archived" className="mb-4">
      <p className="text-mute">Hidden from every list. Restoring brings all of its shoots back, without people or kit that are on another shoot by then.</p>
      {can(me, "projects", project.space) && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => run("restoreProject")} className={button()}><Icon name="undo" size={20} /> Restore</button>
          <button onClick={() => { if (confirm(`Delete ${project.name} for good? Its proposal, PDFs, shoots, recorded times and tasks go too. This cannot be undone.`)) run("deleteProject"); }} className={`${button("line")} text-red`}><Icon name="trash" size={20} /> Delete</button>
        </div>
      )}
    </Section>
  );
}
