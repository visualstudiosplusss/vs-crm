"use client";

import Link from "next/link";
import { canShoot, canWriteProposal, hasProposal, nextStep, STEP_NAMES, STEPS } from "@/lib/projects";
import { byDate, can, canLinkShoot, statusOf } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import { shortDay } from "@/lib/tasks";
import type { Project, Shoot, Step } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { StatusPill } from "../ui/status-pill";
import { button, meta } from "../ui/styles";
import { BoardColumn } from "./board-column";
import { DriveLink } from "./drive-link";
import { FinishStep } from "./finish-step";
import { FillIcon } from "./task-labels";

const CARD = "rounded-2xl bg-white p-4";
const at = (step: Step) => [...STEPS, "published"].indexOf(step);

/** What happens before the edit, side by side with it: the proposal, the client's answer and the shoots. The cards here are not dragged, because each step has its own rule. */
export function StepColumn({ project, step }: { project: Project; step: Step }) {
  const { me, shoots, archive } = useApp();
  const own = (project.archived ? archive : shoots).filter((shoot) => shoot.project === project.id).sort(byDate);
  // The proposal travels on to the client, and stays there once it is answered.
  const holds = project.step === "proposal" || !project.steps.includes("approval") ? "proposal" : "approval";
  const done = at(project.step) > at(step);
  const now = project.step === step;
  // The proposal and its answers are kept, so ticking the step again brings them back.
  const remove = () => {
    if (confirm(`Remove ${STEP_NAMES[step]} from this project?${now ? ` The project moves on to ${STEP_NAMES[nextStep(project)]}.` : ""} You can tick it again under Edit project.`)) tap({ do: "editProject", id: project.id, project: { steps: STEPS.filter((s) => s !== step && project.steps.includes(s)) } });
  };
  return (
    <BoardColumn id={step} name={STEP_NAMES[step]} movable={can(me, "tasks", project.space) && !project.archived} current={now} look={done ? "bg-green-soft" : now ? "bg-blue-soft" : "bg-ground"} top={<>
        <h2 className="flex items-center gap-2 font-medium"><FillIcon share={done ? 1 : now ? 0.5 : 0} />{STEP_NAMES[step]}{done && <span className="sr-only">, finished</span>}</h2>
        {step === "shooting" && <span className="text-small text-mute">({own.length})</span>}
        {/* A project keeps at least one step. */}
        {can(me, "projects", project.space) && !project.archived && project.steps.length > 1 && <span className="ml-auto"><IconButton look="bare" icon="trash" label={`Remove ${STEP_NAMES[step]}`} onClick={remove} /></span>}
      </>}>
      <div className="mt-2 grid min-h-24 content-start gap-2">
        {step === holds && <ProposalCard project={project} />}
        {step === "shooting" && <Shoots project={project} shoots={own} />}
        {now && <FinishStep project={project} short />}
      </div>
    </BoardColumn>
  );
}

function ProposalCard({ project }: { project: Project }) {
  const { me, everyone: users } = useApp();
  const creative = users.find((user) => user.id === project.creative);
  const last = project.reviews.at(-1);
  const written = hasProposal(project);
  const state = project.step === "approval" ? "With the client"
    : last?.approved && project.step !== "proposal" ? "Approved by the client"
    : last && !last.approved ? "Client wants changes"
    : written ? "Written" : "Not written yet";
  const action = project.step === "approval" && can(me, "projects", project.space) && !project.archived ? "Write the client's answer"
    : project.step === "proposal" && canWriteProposal(me, project) ? (written ? "Open the proposal" : "Write the proposal") : undefined;
  return (
    <div className={CARD}>
      <Link href={`/projects/${project.id}`} className="text-lead font-medium underline-offset-4 hover:underline">Proposal</Link>
      <p className="mt-1 text-small text-mute">{state}</p>
      {last && !last.approved && project.step === "proposal" && <p className="mt-2 line-clamp-3 text-small break-words">{last.text}</p>}
      {project.proposal && <p className="mt-2 line-clamp-3 text-small break-words">{project.proposal}</p>}
      {project.files.length > 0 && <p className="mt-2 flex items-center gap-1 text-small text-mute"><Icon name="clip" size={16} /> {project.files.length === 1 ? "1 PDF" : `${project.files.length} PDFs`}</p>}
      <p className="mt-4 flex items-center gap-2 text-small">{creative ? <><Avatar user={creative} size={24} /> {creative.name}</> : <span className="text-mute">No creative chosen</span>}</p>
      {action && <Link href={`/projects/${project.id}`} className={`${button("line")} mt-4 w-full px-3!`}>{action}</Link>}
    </div>
  );
}

function Shoots({ project, shoots }: { project: Project; shoots: Shoot[] }) {
  const { me, everyone: users, today } = useApp();
  const books = can(me, "shoots", project.space) && canShoot(project);
  return (
    <>
      {shoots.map((shoot) => {
        const camera = users.find((user) => user.id === shoot.crew.camera);
        return (
          <div key={shoot.id} className={CARD}>
            <div className="flex items-start justify-between gap-2">
              <Link href={`/shoots/${shoot.id}`} className="min-w-0 text-lead font-medium break-words underline-offset-4 hover:underline">{shoot.name}</Link>
              <StatusPill status={statusOf(shoot, today)} />
            </div>
            <p className="mt-2 text-small">{shortDay(shoot.date)}{shoot.endDate !== shoot.date && ` to ${shortDay(shoot.endDate)}`}, {shoot.call}</p>
            <p className="text-small break-words text-mute">{shoot.location}</p>
            {camera && <p className="mt-4 flex items-center gap-2 text-small"><Avatar user={camera} size={24} /> {camera.name}</p>}
            <div className="-mx-2 mt-2 flex flex-wrap"><DriveLink link={shoot.link} of={shoot.name} change={canLinkShoot(me, shoot) ? (link) => ({ do: "linkShoot", id: shoot.id, link }) : undefined} short />
              {can(me, "shoots", shoot.space) && !shoot.archived && <>
                <Link href={`/shoots/${shoot.id}/reschedule`} aria-label={`Change the dates of ${shoot.name}`} className={`${meta} text-mute`}><Icon name="reschedule" size={16} /> Dates</Link>
                <Link href={`/shoots/${shoot.id}/edit#crew`} aria-label={`Change the crew of ${shoot.name}`} className={`${meta} text-mute`}><Icon name="people" size={16} /> Crew</Link>
              </>}
            </div>
          </div>
        );
      })}
      {books && <Link href={`/shoots/new?project=${project.id}`} className={`${button(shoots.length ? "line" : undefined)} w-full`}><Icon name="calendar" size={18} /> {shoots.length ? "Book more dates" : "Book shooting dates"}</Link>}
      {!shoots.length && !books && <p className="p-2 text-small text-mute">{canShoot(project) ? "No dates booked yet." : "Dates are booked after the client approves."}</p>}
    </>
  );
}
