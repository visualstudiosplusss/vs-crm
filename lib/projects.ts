import { can, isOpen } from "./schedule.ts";
import { isDone } from "./tasks.ts";
import type { Day, Project, Shoot, Step, User } from "./types.ts";

/** Every step before the end, in working order. */
export const STEPS = ["proposal", "approval", "shooting", "editing"] as const satisfies Step[];
/** The parts of the edit that can be ticked. They become columns on the board. */
export const EDITS = ["Rough cut", "Client review", "Final cut", "Final approval"] as const;

export const STEP_NAMES: Record<Step, string> = {
  proposal: "Proposal", approval: "Client approval", shooting: "Shooting", editing: "Editing", published: "Published",
};

const order = (step: Step) => [...STEPS, "published"].indexOf(step);
export const inOrder = (steps: Step[]): Step[] => STEPS.filter((step) => steps.includes(step));
export const nextStep = (project: Project): Step => project.steps.find((step) => order(step) > order(project.step)) ?? "published";
export const stepBefore = (project: Project): Step | undefined => project.steps.findLast((step) => order(step) < order(project.step));

/** The board's columns, left to right: the steps before the edit and the stages. One without a place yet comes after the one it usually follows. */
export function columnsOf(project: Project): string[] {
  const usual = [...project.steps.filter((step) => step !== "editing"), ...project.stages.map((stage) => stage.id)];
  const columns = (project.columns ?? []).filter((column) => usual.includes(column));
  usual.forEach((column, i) => { if (!columns.includes(column)) columns.splice(i ? columns.indexOf(usual[i - 1]) + 1 : 0, 0, column); });
  return columns;
}

export const hasProposal = (project: Project) => !!project.proposal || project.files.length > 0;
/** Shoots are planned once everything before shooting is finished. Later ones are fine too, for a second round. */
export const canShoot = (project: Project) =>
  !project.archived && project.step !== "published" && project.steps.includes("shooting") && order(project.step) >= order("shooting");

/** A note for whoever starts the edit early, or nothing once the steps before it are finished. It stops nobody. */
export function editWaits(project: Project): string {
  const before = project.steps[project.steps.indexOf("editing") - 1];
  return before && order(project.step) < order("editing") ? `${STEP_NAMES[before]} is not finished yet.` : "";
}

export const canWriteProposal = (user: User, project: Project) =>
  !project.archived && (can(user, "proposals", project.space) || project.creative === user.id);
/** Whoever does a step hands it on. The client's answer and the shooting are for those who manage. */
export const canFinishStep = (user: User, project: Project) =>
  project.step === "proposal" ? canWriteProposal(user, project) : !project.archived && can(user, "projects", project.space);

/** What still has to happen before this step is finished, or nothing. */
export function stepNeeds(project: Project, shoots: Shoot[], today: Day): string {
  const own = shoots.filter((shoot) => shoot.project === project.id && !shoot.archived);
  switch (project.step) {
    case "proposal": return hasProposal(project) ? "" : "Write the proposal or add a PDF first.";
    case "shooting":
      if (!own.length) return "Book the shooting dates first.";
      return own.some((shoot) => isOpen(shoot, today)) ? "There are shoot days left." : "";
    case "editing":
      if (!project.tasks.length) return "Add what you deliver to the board first.";
      return project.tasks.every((task) => isDone(project, task)) ? "" : `Move every task to ${project.stages.at(-1)?.name} first.`;
    default: return "";
  }
}

export const progress = (project: Project) => {
  const done = project.tasks.filter((task) => isDone(project, task)).length;
  const all = project.tasks.length;
  return { all, done, percent: all ? Math.round((done / all) * 100) : project.step === "published" ? 100 : 0 };
};

/** What only this person can do to take the project further, and where. */
export function yourTurn(project: Project, me: User, shoots: Shoot[], today: Day): { what: string; href: string } | undefined {
  if (project.archived) return;
  const page = `/projects/${project.id}`;
  if (project.step === "proposal" && project.creative === me.id) return { what: hasProposal(project) ? "Send the proposal on" : "Write the proposal", href: page };
  const ready = !stepNeeds(project, shoots, today);
  switch (project.step) {
    case "proposal": return project.creative || !can(me, "projects", project.space) ? undefined : { what: "Choose a creative", href: `${page}/edit` };
    case "approval": return !can(me, "projects", project.space) ? undefined : { what: "Write down the client's answer", href: page };
    case "shooting":
      if (ready) return !can(me, "projects", project.space) ? undefined : { what: "Shooting is done, start the next step", href: page };
      return !can(me, "shoots", project.space) || shoots.some((shoot) => shoot.project === project.id && !shoot.archived) ? undefined : { what: "Book shooting dates", href: `/shoots/new?project=${project.id}` };
    case "editing":
      if (!project.tasks.length) return !can(me, "tasks", project.space) ? undefined : { what: "Add what you deliver", href: `${page}/board?view=list` };
      return ready && can(me, "projects", project.space) ? { what: "Publish the project", href: page } : undefined;
  }
}
