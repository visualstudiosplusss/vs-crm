import { can, isOpen } from "./schedule.ts";
import { isDone } from "./tasks.ts";
import type { Day, KnownStep, Project, Shoot, Space, SpaceSetup, Step, User } from "./types.ts";

/** The steps the app helps with, in the usual order. */
export const STEPS = ["proposal", "approval", "shooting", "editing"] as const satisfies KnownStep[];

export const STEP_NAMES: Record<KnownStep | "published", string> = {
  proposal: "Proposal", approval: "Client approval", shooting: "Shooting", editing: "Editing", published: "Published",
};

/** How a project goes unless its space says otherwise. Saved as the template Video production too. */
export const USUAL: SpaceSetup = { steps: [...STEPS], names: {}, columns: ["To do", "Rough cut", "Client review", "Final cut", "Final approval", "Published"], deliver: ["Commercial", "Video", "Reel", "Photos"] };

export const setupOf = (space?: Space): SpaceSetup => space?.setup ?? USUAL;
export const hasShoots = (space?: Space) => setupOf(space).steps.includes("shooting");
export const stepName = (project: Pick<Project, "names">, step: Step): string => project.names?.[step] ?? STEP_NAMES[step as KnownStep] ?? "another step";
/** Where a step counts in lists of many projects. Those people added are work under way. */
export const groupOf = (step: Step) => (step in STEP_NAMES ? (step as KnownStep | "published") : "editing");

/** The steps these projects have, with one name each, for lists of them together. Where the names differ, they get one that fits all. */
export function sharedSteps(projects: Project[]): { step: KnownStep | "published"; name: string }[] {
  return [...STEPS, "published" as const].flatMap((step) => {
    const names = new Set(projects.flatMap((project) => [...project.steps, "published" as const].filter((s) => groupOf(s) === step).map((s) => stepName(project, s))));
    if (!names.size && step !== "published") return [];
    return { step, name: names.size === 1 ? [...names][0] : names.size && step === "editing" ? "In progress" : names.size && step === "published" ? "Finished" : STEP_NAMES[step] };
  });
}

/** How far along a step is. The end comes after all of them. */
export const placeOf = (project: Project, step: Step) => (step === "published" ? project.steps.length : project.steps.indexOf(step));
export const nextStep = (project: Project): Step => project.steps[placeOf(project, project.step) + 1] ?? "published";
export const stepBefore = (project: Project): Step | undefined => project.steps[placeOf(project, project.step) - 1];

/** The board's columns, left to right: the steps with something to show there, and the stages. One without a place yet comes after the one it usually follows. */
export function columnsOf(project: Project): string[] {
  const usual = [...project.steps.filter((step) => step === "proposal" || step === "approval" || step === "shooting"), ...project.stages.map((stage) => stage.id)];
  const columns = (project.columns ?? []).filter((column) => usual.includes(column));
  usual.forEach((column, i) => { if (!columns.includes(column)) columns.splice(i ? columns.indexOf(usual[i - 1]) + 1 : 0, 0, column); });
  return columns;
}

export const hasProposal = (project: Project) => !!project.proposal || project.files.length > 0;
/** Shoots are planned once everything before shooting is finished. Later ones are fine too, for a second round. */
export const canShoot = (project: Project) =>
  !project.archived && project.step !== "published" && project.steps.includes("shooting") && placeOf(project, project.step) >= placeOf(project, "shooting");

/** A note for whoever starts the work early, or nothing once the steps before it are finished. It stops nobody. */
export function editWaits(project: Project): string {
  const before = project.steps[project.steps.indexOf("editing") - 1];
  return before && placeOf(project, project.step) < placeOf(project, "editing") ? `${stepName(project, before)} is not finished yet.` : "";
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
    case "proposal": return project.creative || !can(me, "projects", project.space) ? undefined : { what: "Choose who writes the proposal", href: `${page}/edit` };
    case "approval": return !can(me, "projects", project.space) ? undefined : { what: "Write down the client's answer", href: page };
    case "shooting":
      if (ready) return !can(me, "projects", project.space) ? undefined : { what: `${stepName(project, "shooting")} is done, start the next step`, href: page };
      return !can(me, "shoots", project.space) || shoots.some((shoot) => shoot.project === project.id && !shoot.archived) ? undefined : { what: "Book shooting dates", href: `/shoots/new?project=${project.id}` };
    case "published": return;
    default:
      if (project.step !== "editing") return !can(me, "projects", project.space) ? undefined : { what: `Finish ${stepName(project, project.step)}`, href: page };
      if (!project.tasks.length) return !can(me, "tasks", project.space) ? undefined : { what: "Add what you deliver", href: `${page}/board?view=list` };
      return ready && can(me, "projects", project.space) ? { what: nextStep(project) === "published" && !project.names?.published ? "Publish the project" : `All tasks are done, move it to ${stepName(project, nextStep(project))}`, href: page } : undefined;
  }
}
