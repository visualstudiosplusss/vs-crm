import { approvesLeave, isShort, leaveDates, leaveName } from "../leave.ts";
import { stepNeeds } from "../projects.ts";
import { can, formatDay } from "../schedule.ts";
import { isDone, shortDay } from "../tasks.ts";
import type { Data, Project, Rule, Shoot, Task } from "../types.ts";
import type { Change } from "./input.ts";

/** One notification, for everyone in `to`. */
export type Notice = { to: string[]; title: string; body: string; url: string };

const date = (shoot: Shoot) => `${formatDay(shoot.date, { weekday: "short", day: "numeric", month: "short" })}, ${shoot.call}, ${shoot.location}`;

/** Who should hear about a change, and what. Never the person who made it. */
export function noticesFor(change: Change, before: Data, after: Data, actorId: string, today: string): Notice[] {
  const notices: Notice[] = [];
  const say = (to: (string | undefined)[], title: string, body: string, url: string) => {
    const people = [...new Set(to)].filter((id): id is string => !!id && id !== actorId);
    if (people.length) notices.push({ to: people, title, body: body.slice(0, 300), url });
  };
  const who = (rule: Rule, space?: string) => after.users.filter((user) => can(user, rule, space)).map((user) => user.id);
  const [bookers, managers] = [who("shoots"), who("tasks")];
  const actor = after.users.find((user) => user.id === actorId)!;

  for (const project of after.projects) {
    const old = before.projects.find((p) => p.id === project.id);
    if (old === project || project.archived || old?.archived) continue;
    projectNotices(project, old);
  }
  function projectNotices(project: Project, old?: Project) {
    const page = `/projects/${project.id}`, [planners, bookers, managers] = [who("projects", project.space), who("shoots", project.space), who("tasks", project.space)];
    const card = (task: Task) => `${page}/board?task=${task.id}`;

    const given = project.tasks.filter((task) => task.assignee && task.assignee !== old?.tasks.find((t) => t.id === task.id)?.assignee);
    for (const person of new Set(given.map((task) => task.assignee))) {
      const theirs = given.filter((task) => task.assignee === person);
      if (theirs.length === 1) say([person], `${theirs[0].title} is yours`, project.name, card(theirs[0]));
      else say([person], `${theirs.length} tasks are yours`, `${project.name}: ${theirs.map((task) => task.title).join(", ")}`, `${page}/board`);
    }
    if (project.step === "proposal" && project.creative !== old?.creative) say([project.creative], "Write the proposal", `${project.name} for ${project.client}`, page);
    if (change.do === "finishStep" && project.step === "approval") say(planners, "Proposal is ready for the client", project.name, page);
    if (change.do === "reviewProposal") {
      say([project.creative], change.approved ? "Client approved the proposal" : "Client wants changes", `${project.name}${change.text ? `: ${change.text}` : ""}`, page);
      if (project.step === "shooting") say(bookers, "Book the shooting dates", `The client approved ${project.name}.`, `${page}/board`);
    }

    const task = "task" in change && typeof change.task === "string" ? project.tasks.find((t) => t.id === change.task) : undefined;
    if (!task) return;
    const was = old?.tasks.find((t) => t.id === task.id);
    if (change.do === "commentTask") say([task.assignee, ...managers, ...task.comments.map((comment) => comment.by)], `${actor.name} on ${task.title}`, change.text, card(task));
    if (change.do === "reviewTask") say([task.assignee], change.approved ? `Client approved ${task.title}` : `Client wants changes on ${task.title}`, change.text || project.name, card(task));
    if (change.do === "addTodo") say([task.assignee], `New to-do on ${task.title}`, change.text, card(task));
    if (change.do === "editTask" && change.fields.link && !can(actor, "tasks", project.space)) say(managers, `${task.title} is in Drive`, `${actor.name} added the link.`, card(task));
    // Someone who just got the task reads its date there.
    if (change.do === "editTask" && task.due && was?.due !== task.due && was?.assignee === task.assignee) say([task.assignee], `${task.title} is due ${shortDay(task.due)}`, project.name, card(task));
    if (change.do === "moveTask" && was?.stage !== task.stage) {
      if (isDone(project, task)) say(managers, `${task.title} is finished`, project.name, card(task));
      else if (project.stages.find((stage) => stage.id === task.stage)?.review) say(managers, `${task.title} is ready for the client`, project.name, card(task));
    }
  }

  const [leave] = change.do === "addLeave" || change.do === "answerLeave" ? after.leaves.filter((l) => !before.leaves.includes(l)) : change.do === "removeLeave" ? before.leaves.filter((l) => l.id === change.id) : [];
  if (leave && leave.to >= today && !(change.do === "removeLeave" && leave.status === "declined")) {
    const name = after.users.find((user) => user.id === leave.who)?.name, booked = after.shoots.map((shoot) => shoot.name).join(", ");
    const kind = isShort(leave) ? "short leave" : "leave", approvers = after.users.filter(approvesLeave).map((user) => user.id);
    if (change.do === "removeLeave") say([leave.who, ...(leave.status === "approved" ? [...managers, ...bookers] : approvers)], `${name}'s leave is removed`, leaveDates(leave), "/leave");
    else if (leave.status === "pending") say([leave.who, ...approvers], `${name} asks for ${kind}`, `${leaveDates(leave)}${booked ? `. Booked on ${booked} then` : ""}`, "/leave");
    else {
      say([leave.who], `Your ${kind} is ${leave.status}`, leaveDates(leave), "/leave");
      if (leave.status === "approved") say([...managers, ...bookers].filter((id) => id !== leave.who), `${name}: ${leaveName(leave).toLowerCase()}`, `${leaveDates(leave)}${booked ? `. Booked on ${booked} then` : ""}`, "/leave");
    }
  }

  for (const errand of after.errands) {
    const old = before.errands.find((e) => e.id === errand.id);
    if (errand.who !== old?.who && !errand.done) say([errand.who], `To-do for you: ${errand.text}`, `${errand.due ? `Due ${shortDay(errand.due)}, from` : "From"} ${actor.name}`, "/todos");
    if (errand.done && old && !old.done) say([errand.by], `Done: ${errand.text}`, `Ticked off by ${actor.name}`, "/todos");
  }

  for (const shoot of after.shoots) {
    const old = before.shoots.find((s) => s.id === shoot.id);
    if (old === shoot) continue;
    const url = `/shoots/${shoot.id}`, project = after.projects.find((p) => p.id === shoot.project), managers = who("tasks", shoot.space);
    const crew = Object.values(shoot.crew), known = Object.values(old?.crew ?? {});
    if (shoot.archived) { if (!old?.archived) say(known, `${shoot.name} is called off`, date(shoot), url); continue; }
    say(crew.filter((id) => !known.includes(id)), `You are on ${shoot.name}`, date(shoot), url);
    say(known.filter((id) => !crew.includes(id)), `You are off ${shoot.name}`, date(shoot), url);
    if (old && (old.date !== shoot.date || old.endDate !== shoot.endDate || old.call !== shoot.call || old.location !== shoot.location)) say(crew.filter((id) => known.includes(id)), `${shoot.name} has changed`, date(shoot), url);
    if (change.do === "linkShoot" && shoot.link) say([...managers, ...(project?.tasks.map((task) => task.assignee) ?? [])], `${shoot.name} is in Drive`, "The photos and footage are ready.", url);
    if (change.do === "endDay" && project?.step === "shooting" && !stepNeeds(project, after.shoots, today)) say(managers, "Shooting is finished", `Choose the editor for ${project.name}.`, `/projects/${project.id}/board`);
  }
  return notices;
}
