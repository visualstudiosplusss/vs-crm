import {
  addDays, alsoDoes, busyPeople, mainWork, canAddNames, canEditInventory, canLinkShoot, canLogTime, can, canPickKit, isOn, CREW_ROLES, WORK_ROLES, dayCount, daysLeft,
  earliestMove, formatDay, logOn, nextDay, replan, statusOf, takenKit, TITLES, unarchive, withoutKit, withoutUser,
} from "./schedule.ts";
import { canEditErrand, canTickErrand } from "./errands.ts";
import { approvesLeave, isAway, leaveDates, plansLeave } from "./leave.ts";
import { canFinishStep, columnsOf, canShoot, canWriteProposal, nextStep, placeOf, stepBefore, stepNeeds } from "./projects.ts";
import type { Change, TaskInput } from "./server/input.ts";
import { canComment, canMoveTask, canMoveTo, newStages, placeBefore, stageBeside } from "./tasks.ts";
import type { Data, Day, Errand, Project, ProposalFile, Role, Rule, Shoot, Stage, Stamp, Task, Title, User, Work, WorkRole } from "./types.ts";

/** A change that is not allowed. The message is for the person who tried it. */
export class Refused extends Error {}

function must(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Refused(message);
}

/** A deleted account keeps its name in the app, but cannot be given anything. */
const hasAccount = (data: Data, id?: string) => data.users.some((user) => user.id === id && !user.removed);

/** Every person needs an address of their own in the database. This one stands in until an admin makes the account, and no mail or sign-in can use it. */
export const NO_ACCOUNT = "@no-account.invalid";

type Context = {
  now: Stamp;
  /** For anything the change creates. */
  id: string;
  /** Checked PDFs this person uploaded that are not on a project yet. */
  uploads?: ProposalFile[];
};

const NOT_YOURS = "Your role does not allow this.";
const may = (rule: Rule) => (user: User, { space }: { space: string }) => can(user, rule, space);
const longDay = (day: Day) => formatDay(day, { weekday: "long", day: "numeric", month: "long" });

/** Every rule for changing data, in one place. The server decides with it, and the browser uses it to show a change at once. */
export function applyChange(data: Data, me: User, change: Change, { now, id, uploads = [] }: Context): Data {
  const today = now.slice(0, 10);
  const active = data.shoots.filter((shoot) => !shoot.archived);

  const find = (shootId: string) => {
    const shoot = data.shoots.find((s) => s.id === shootId);
    must(shoot, "This shoot no longer exists.");
    return shoot;
  };
  /** A shoot this person may change. */
  const open = (shootId: string, allowed: (user: User, shoot: Shoot) => boolean) => {
    const shoot = find(shootId);
    must(!shoot.archived, `Restore ${shoot.name} before you change it.`);
    must(allowed(me, shoot), NOT_YOURS);
    return shoot;
  };
  const put = (shoot: Shoot): Data => ({
    ...data,
    shoots: data.shoots.some((s) => s.id === shoot.id) ? data.shoots.map((s) => (s.id === shoot.id ? shoot : s)) : [...data.shoots, shoot],
  });

  const findProject = (projectId: string) => {
    const project = data.projects.find((p) => p.id === projectId);
    must(project, "This project no longer exists.");
    return project;
  };
  /** A project this person may change. */
  const openProject = (projectId: string, allowed: (user: User, project: Project) => boolean) => {
    const project = findProject(projectId);
    must(!project.archived, `Restore ${project.name} before you change it.`);
    must(allowed(me, project), NOT_YOURS);
    return project;
  };
  const putProject = (project: Project): Data => ({
    ...data,
    projects: data.projects.some((p) => p.id === project.id) ? data.projects.map((p) => (p.id === project.id ? project : p)) : [...data.projects, project],
  });
  const checkProject = (project: Project): Project => {
    must(data.spaces.some((s) => s.id === project.space), "This space no longer exists. Choose another.");
    must(!project.creative || hasAccount(data, project.creative), "This person no longer has an account.");
    must(project.steps.every((step) => !step.startsWith("own-") || project.names?.[step]), "Give every step a name.");
    return project;
  };
  const checkSpace = (name: string, except?: string) =>
    must(!data.spaces.some((s) => s.id !== except && s.name.toLowerCase() === name.toLowerCase()), `There is already a space called ${name}.`);

  /** What someone else's shoot may be called in front of this person. */
  const nameOf = (shoot?: Shoot) => (!shoot || me.role === "admin" || me.spaces?.includes(shoot.space) || isOn(shoot, me.id) ? shoot?.name : "a shoot in another space");

  /** Refuses a crew clash and drops kit that is out with another shoot. */
  const book = (shoot: Shoot): Shoot => {
    const busy = busyPeople(active, shoot.date, shoot.endDate, shoot.id);
    for (const id of Object.values(shoot.crew)) {
      const other = busy.get(id ?? "");
      must(!other, `${data.users.find((u) => u.id === id)?.name} is already on ${nameOf(other)} on these days.`);
    }
    const taken = takenKit(active, shoot.date, shoot.endDate, shoot.id);
    return { ...shoot, kit: shoot.kit.filter((item) => !taken.has(item)) };
  };
  const checkTimes = (shoot: Pick<Shoot, "call" | "wrap">) => must(shoot.wrap > shoot.call, "The end time must be after the start time.");
  const checkDays = (shoot: Shoot) => {
    must(shoot.endDate >= shoot.date, "The last day must be on or after the first day.");
    must(dayCount(shoot) <= 31, "A shoot can last up to 31 days.");
  };
  const checkPlan = (shoot: Shoot): Shoot => {
    must(!data.shoots.some((s) => s.code === shoot.code && s.id !== shoot.id), `${shoot.code} is already used. Choose another code.`);
    checkDays(shoot);
    const worked = shoot.logs.at(-1)?.start.slice(0, 10);
    must(!worked || shoot.endDate >= worked, "The last day cannot be before a day that already has times.");
    // shortcut: planned times stay within one day, add an end date if overnight shoots need planning.
    checkTimes(shoot);
    // Anyone can fill any role. What they may do on the shoot comes from that role, not from their title.
    must(shoot.crew.camera, "Choose a camera person who is free on every day.");
    for (const [job, person] of Object.entries(shoot.crew)) {
      must(CREW_ROLES.some((role) => role === job) || data.works.some((work) => work.id === job), "This kind of work no longer exists.");
      must(hasAccount(data, person), "Someone in this crew no longer has an account.");
    }
    return book(shoot);
  };
  const upload = (fileId: string) => {
    const file = uploads.find((f) => f.id === fileId);
    must(file, "The PDF did not finish uploading. Add it again.");
    return file;
  };

  const taskOf = (project: Project, taskId: string) => {
    const task = project.tasks.find((t) => t.id === taskId);
    must(task, "This task no longer exists.");
    return task;
  };
  const putTask = (project: Project, task: Task) => putProject({ ...project, tasks: project.tasks.map((t) => (t.id === task.id ? task : t)) });
  const fill = (task: Task, fields: TaskInput): Task => {
    // Null clears a field.
    const next = Object.fromEntries(Object.entries({ ...task, ...fields }).filter(([, value]) => value !== null && value !== undefined)) as Task;
    must(!next.start || !next.due || next.due >= next.start, "The due date must be on or after the start day.");
    must(!fields.assignee || hasAccount(data, fields.assignee), "This person no longer has an account.");
    return next;
  };
  const checkName = (project: Project, name: string, except?: Stage) =>
    must(!project.stages.some((s) => s !== except && s.name.toLowerCase() === name.toLowerCase()), `This project already has a stage called ${name}.`);
  const stageOf = (project: Project, stageId: string) => {
    const stage = project.stages.find((s) => s.id === stageId);
    must(stage, "This stage no longer exists.");
    return stage;
  };
  const findErrand = (errandId: string) => {
    const errand = data.errands.find((e) => e.id === errandId);
    must(errand, "This to-do no longer exists.");
    return errand;
  };
  /** What someone does besides their main work, each once. Standard ones and added ones are kept apart. */
  const others = (role: Role, title?: Title, also: string[] = []) => {
    const more = also.filter((job) => job !== mainWork({ role, title }));
    const standard = WORK_ROLES.filter((job) => more.includes(job)), added = works.filter((work) => more.includes(work.id));
    return { also: standard.length ? standard : undefined, alsoWorks: added.length ? added : undefined };
  };
  /** The title someone gets, if it is not one of the standard ones. */
  const titleFor = (role: Role, titleId?: string) => {
    if (!titleId) return undefined;
    const title = data.titles.find((t) => t.id === titleId);
    must(title && title.role === role, "This role no longer exists. Choose another.");
    return title;
  };
  const say = (task: Task, text: string): Task => ({ ...task, comments: [...task.comments, { id, by: me.id, at: now, text }] });

  const inSpaces = (spaces: string[] = []) => data.spaces.filter((s) => spaces.includes(s.id)).map((s) => s.id);
  const checkTitle = (name: string, except?: string) =>
    must(![...Object.values(TITLES), ...data.titles.filter((t) => t.id !== except).map((t) => t.name)].some((other) => other.toLowerCase() === name.toLowerCase()), `${name} already exists.`);

  const sameName = (user: User, name: string) => !user.removed && user.name.toLowerCase() === name.toLowerCase();
  const checkPerson = (name: string) => must(!data.users.some((u) => sameName(u, name)), `${name} is already on the list. Add a last name or initial to tell them apart.`);
  const checkEmail = (email: string) => must(!data.users.some((u) => u.email === email), `${email} already has an account.`);

  const works = data.works.filter((work) => !work.removed);
  const checkWork = (name: string, except?: string) =>
    must(![...Object.values(TITLES), ...works.filter((w) => w.id !== except).map((w) => w.name)].some((other) => other.toLowerCase() === name.toLowerCase()), `${name} already exists.`);
  const workOf = (workId: string) => {
    const work = works.find((w) => w.id === workId);
    must(work, "This kind of work no longer exists.");
    return work;
  };
  /** Everyone and every role that does this work, with the work as it is now, or without it. */
  const putWork = (work: Work): Pick<Data, "works" | "titles" | "users"> => {
    const titles = data.titles.map((title) => (title.work?.id === work.id ? { ...title, work } : title));
    return {
      works: data.works.map((w) => (w.id === work.id ? work : w)), titles,
      users: data.users.map((user) => {
        const mine = user.alsoWorks?.some((w) => w.id === work.id);
        if (!mine && user.title?.work?.id !== work.id) return user;
        const alsoWorks = user.alsoWorks?.flatMap((w) => (w.id !== work.id ? [w] : work.removed ? [] : [work]));
        return { ...user, title: titles.find((t) => t.id === user.title?.id), alsoWorks: alsoWorks?.length ? alsoWorks : undefined };
      }),
    };
  };

  switch (change.do) {
    case "addWork": {
      must(me.role === "admin", NOT_YOURS);
      checkWork(change.name);
      return { ...data, works: [...data.works, { id, name: change.name }] };
    }
    case "editWork": {
      must(me.role === "admin", NOT_YOURS);
      checkWork(change.name, change.id);
      return { ...data, ...putWork({ ...workOf(change.id), name: change.name }) };
    }
    case "removeWork": {
      must(me.role === "admin", NOT_YOURS);
      const work = workOf(change.id);
      const title = data.titles.find((t) => t.work?.id === work.id);
      must(!title, `The role ${title?.name} works as ${work.name}. Remove that role first.`);
      return { ...data, ...putWork({ ...work, removed: true }) };
    }
    case "addSpace": {
      must(can(me, "projects"), NOT_YOURS);
      checkSpace(change.name);
      // Whoever makes it belongs to it, so they can go on with it.
      return { ...data, spaces: [...data.spaces, { id, name: change.name }], users: data.users.map((user) => (user.id === me.id ? { ...user, spaces: [...(user.spaces ?? []), id] } : user)) };
    }
    case "joinSpace": {
      must(me.role === "admin", "Only admins decide who is in a space.");
      must(hasAccount(data, change.id), "This person no longer has an account.");
      must(!change.on || data.spaces.some((s) => s.id === change.space), "This space no longer exists.");
      return { ...data, users: data.users.map((user) => (user.id === change.id ? { ...user, spaces: [...(user.spaces ?? []).filter((s) => s !== change.space), ...(change.on ? [change.space] : [])] } : user)) };
    }
    case "renameSpace": {
      must(can(me, "projects", change.id), NOT_YOURS);
      must(data.spaces.some((s) => s.id === change.id), "This space no longer exists.");
      checkSpace(change.name, change.id);
      return { ...data, spaces: data.spaces.map((s) => (s.id === change.id ? { ...s, name: change.name } : s)) };
    }
    case "setupSpace": {
      must(can(me, "projects", change.id), NOT_YOURS);
      must(data.spaces.some((s) => s.id === change.id), "This space no longer exists.");
      // Only new projects start with it. Those there are keep their own.
      return { ...data, spaces: data.spaces.map((s) => (s.id === change.id ? { ...s, setup: change.setup } : s)) };
    }
    case "addTemplate":
    case "editTemplate": {
      const old = change.do === "editTemplate" ? change.id : undefined;
      must(can(me, "projects"), NOT_YOURS);
      must(!old || data.templates.some((t) => t.id === old), "This template no longer exists.");
      must(!data.templates.some((t) => t.id !== old && t.name.toLowerCase() === change.name.toLowerCase()), `There is already a template called ${change.name}.`);
      const template = { id: old ?? id, name: change.name, setup: change.setup };
      return { ...data, templates: old ? data.templates.map((t) => (t.id === old ? template : t)) : [...data.templates, template] };
    }
    case "removeTemplate": {
      must(can(me, "projects"), NOT_YOURS);
      must(data.templates.some((t) => t.id === change.id), "This template no longer exists.");
      return { ...data, templates: data.templates.filter((t) => t.id !== change.id) };
    }
    case "deleteSpace": {
      must(can(me, "projects", change.id), NOT_YOURS);
      const space = data.spaces.find((s) => s.id === change.id);
      must(space, "This space no longer exists.");
      must(!data.projects.some((p) => p.space === space.id), `Move the projects out of ${space.name} first, archived ones too.`);
      must(data.spaces.length > 1, "Keep at least one space.");
      return { ...data, spaces: data.spaces.filter((s) => s !== space) };
    }

    case "pinProject": {
      const project = findProject(change.id);
      const others = (me.pins ?? []).filter((pin) => pin !== project.id);
      must(!change.on || others.length < 50, "You can pin up to 50 projects.");
      return { ...data, users: data.users.map((user) => (user.id === me.id ? { ...user, pins: change.on ? [...others, project.id] : others } : user)) };
    }
    case "createProject": {
      must(can(me, "projects", change.project.space), NOT_YOURS);
      const { creative, ...fields } = change.project;
      const stages = newStages(change.columns);
      return putProject(checkProject({
        ...fields, id, step: fields.steps[0], ...(creative && { creative }), proposal: "", files: [], reviews: [], stages,
        tasks: change.deliver.map((title) => ({ id: crypto.randomUUID(), title, stage: stages[0].id, todos: [], comments: [] })),
      }));
    }
    case "editProject": {
      const project = openProject(change.id, may("projects"));
      const next = { ...project, ...change.project, creative: (change.project.creative === undefined ? project.creative : change.project.creative) ?? undefined };
      must(can(me, "projects", next.space), "You can only move it to a space you belong to.");
      must(next.steps.includes("shooting") || !data.shoots.some((s) => s.project === project.id), "This project has shoots, so the step for them stays.");
      // When the step it is at goes, the work goes on at the next one that stays.
      if (next.step !== "published" && !next.steps.includes(next.step)) next.step = project.steps.slice(placeOf(project, project.step)).find((step) => next.steps.includes(step)) ?? "published";
      return putProject(checkProject(next));
    }
    case "finishStep": {
      const project = openProject(change.id, canFinishStep);
      must(project.step === change.step, "Someone just moved this project on. See where it is now.");
      must(project.step !== "published", `${project.name} is already finished.`);
      must(project.step !== "approval", "Write down what the client said.");
      const needs = stepNeeds(project, data.shoots, today);
      must(!needs, needs);
      const step = nextStep(project), { editor } = change;
      if (!editor) return putProject({ ...project, step });
      must(can(me, "tasks", project.space) && step === "editing", NOT_YOURS);
      must(hasAccount(data, editor), "This person no longer has an account.");
      return putProject({ ...project, step, tasks: project.tasks.map((task) => (task.assignee ? task : { ...task, assignee: editor })) });
    }
    case "stepBack": {
      const project = openProject(change.id, may("projects"));
      must(project.step === change.step, "Someone just moved this project on. See where it is now.");
      const before = stepBefore(project);
      must(before, `${project.name} is at its first step.`);
      return putProject({ ...project, step: before });
    }
    case "reviewProposal": {
      const project = openProject(change.id, may("projects"));
      must(project.step === "approval", "This project is not waiting for the client.");
      must(change.approved || change.text, "Write down what the client wants changed.");
      const reviews = [...project.reviews, { id, by: me.id, at: now, approved: change.approved, text: change.text }];
      return putProject({ ...project, reviews, step: change.approved ? nextStep(project) : stepBefore(project) ?? "approval" });
    }
    case "archiveProject": {
      const project = openProject(change.id, may("projects"));
      const own = data.shoots.filter((s) => s.project === project.id);
      const live = own.find((s) => statusOf(s, today) === "live");
      must(!live, `${live?.name} is running. End the day before you archive this project.`);
      return { ...putProject({ ...project, archived: true }), shoots: data.shoots.map((s) => (own.includes(s) && !s.archived ? { ...s, archived: true } : s)) };
    }
    case "restoreProject": {
      const project = findProject(change.id);
      must(can(me, "projects", project.space), NOT_YOURS);
      must(project.archived, `${project.name} is not archived.`);
      // One at a time, so two of its own shoots cannot both take the same person back.
      const shoots = data.shoots.reduce((list, s) => (s.project === project.id
        ? list.map((other) => (other === s ? unarchive(s, list.filter((o) => !o.archived), today) : other)) : list), data.shoots);
      return { ...putProject({ ...project, archived: undefined }), shoots };
    }
    case "deleteProject": {
      const project = findProject(change.id);
      must(can(me, "projects", project.space), NOT_YOURS);
      must(project.archived, `Archive ${project.name} before you delete it.`);
      return { ...data, projects: data.projects.filter((p) => p !== project), shoots: data.shoots.filter((s) => s.project !== project.id) };
    }

    case "createShoot": {
      const project = openProject(change.shoot.project, may("shoots"));
      must(project.steps.includes("shooting"), `Add a step for shoots to ${project.name} first.`);
      must(canShoot(project), project.step === "published" ? `${project.name} is published. Take it back a step first.` : "Shoots are planned after the client approves the proposal.");
      return put(checkPlan({ ...change.shoot, id, client: project.client, space: project.space, kit: [], logs: [] }));
    }
    case "editShoot": {
      const shoot = open(change.id, may("shoots"));
      const next: Shoot = { ...shoot, ...change.shoot };
      if (next.date !== shoot.date) {
        const { extra, date: from } = daysLeft(shoot, today);
        const earliest = earliestMove(shoot, today);
        must(!shoot.logs.length || next.date >= earliest, `Pick ${longDay(earliest)} or a later day.`);
        if (!extra && next.date !== from) next.movedFrom = from;
      }
      return put(checkPlan(next));
    }
    case "reschedule": {
      const shoot = open(change.id, may("shoots"));
      const earliest = earliestMove(shoot, today);
      // One that began already, or whose day passed, can still get another last day.
      must(change.date >= earliest || change.date === daysLeft(shoot, today).date, `Pick ${longDay(earliest)} or a later day.`);
      checkTimes(change);
      const next = { ...replan(shoot, change.date, change.endDate, today), call: change.call, wrap: change.wrap };
      checkDays(next);
      must(next.endDate >= change.date, "The last day must be on or after the first day.");
      return put(book(next));
    }
    case "archive": {
      const shoot = open(change.id, may("shoots"));
      must(statusOf(shoot, today) !== "live", `${shoot.name} is running. End the day before you archive it.`);
      return put({ ...shoot, archived: true });
    }
    case "restore": {
      const shoot = find(change.id);
      must(can(me, "shoots", shoot.space), NOT_YOURS);
      must(shoot.archived, `${shoot.name} is not archived.`);
      must(!findProject(shoot.project).archived, "Restore its project first.");
      return put(unarchive(shoot, active, today));
    }
    case "deleteShoot": {
      const shoot = find(change.id);
      must(can(me, "shoots", shoot.space), NOT_YOURS);
      must(shoot.archived, `Archive ${shoot.name} before you delete it.`);
      return { ...data, shoots: data.shoots.filter((s) => s !== shoot) };
    }

    case "setProposal":
      return putProject({ ...openProject(change.id, canWriteProposal), proposal: change.text });
    case "addFile": {
      const project = openProject(change.id, canWriteProposal);
      return putProject({ ...project, files: [...project.files, upload(change.file)] });
    }
    case "removeFile": {
      const project = openProject(change.id, canWriteProposal);
      return putProject({ ...project, files: project.files.filter((f) => f.id !== change.file) });
    }

    case "setKit": {
      const shoot = open(change.id, canPickKit);
      const without = shoot.kit.filter((item) => item !== change.item);
      if (!change.on) return put({ ...shoot, kit: without });
      const item = data.kit.find((k) => k.id === change.item && !k.removed);
      must(item, "This item is no longer in the kit list.");
      const other = takenKit(active, shoot.date, shoot.endDate, shoot.id).get(item.id);
      must(!other, `${item.name} is out with ${nameOf(other)}.`);
      return put({ ...shoot, kit: [...without, item.id] });
    }

    case "startDay": {
      const shoot = open(change.id, canLogTime);
      const status = statusOf(shoot, today);
      must(status !== "live", `${shoot.name} is already running.`);
      must(status !== "done", `Every day of ${shoot.name} already has times.`);
      must(shoot.date <= today && !logOn(shoot, today), `You can start on ${longDay(nextDay(shoot, today) ?? shoot.date)}.`);
      return put({ ...shoot, logs: [...shoot.logs, { start: now }] });
    }
    case "endDay": {
      const shoot = open(change.id, canLogTime);
      const last = shoot.logs.at(-1);
      must(last && !last.end, `${shoot.name} is not running.`);
      return put({ ...shoot, logs: [...shoot.logs.slice(0, -1), { ...last, end: now > last.start ? now : last.start }] });
    }
    case "undoDay": {
      const shoot = open(change.id, canLogTime);
      const last = shoot.logs.at(-1);
      must(last, `${shoot.name} has no times to undo.`);
      return put({ ...shoot, logs: [...shoot.logs.slice(0, -1), ...(last.end ? [{ start: last.start }] : [])] });
    }

    case "linkShoot":
      return put({ ...open(change.id, canLinkShoot), link: change.link ?? undefined });

    case "addTask": {
      const project = openProject(change.id, may("tasks"));
      must(project.tasks.length < 200, "A project can have up to 200 tasks.");
      return putProject({ ...project, tasks: [...project.tasks, fill({ id, title: change.task.title, stage: change.stage ? stageOf(project, change.stage).id : project.stages[0].id, todos: [], comments: [] }, change.task)] });
    }
    case "editTask": {
      // Whoever does the work can say where to watch it. The rest is planning.
      const linkOnly = Object.keys(change.fields).every((key) => key === "link");
      const project = openProject(change.id, (user, p) => can(user, "tasks", p.space) || (linkOnly && p.tasks.some((t) => t.id === change.task && t.assignee === user.id)));
      return putTask(project, fill(taskOf(project, change.task), change.fields));
    }
    case "moveTask": {
      const project = openProject(change.id, () => true);
      const task = taskOf(project, change.task);
      must(canMoveTask(me, project, task), "Only the person assigned to this task or a project manager can move it.");
      const next = { ...task, stage: stageOf(project, change.stage).id };
      must(canMoveTo(me, project, task, next.stage), `Only a project manager can move tasks in or out of ${project.stages.find((s) => s.locked && (s.id === next.stage || s.id === task.stage))?.name}.`);
      return putProject({ ...project, tasks: placeBefore(project.tasks, next, change.before) });
    }
    case "commentTask": {
      const project = openProject(change.id, (user, p) => canComment(user, p, data.shoots));
      return putTask(project, say(taskOf(project, change.task), change.text));
    }
    case "reviewTask": {
      const project = openProject(change.id, may("tasks"));
      const task = taskOf(project, change.task);
      const at = project.stages.findIndex((stage) => stage.id === task.stage);
      must(task.stage === change.stage, "Someone just moved this task. See where it is now.");
      must(project.stages[at].review, "The client does not answer in this stage.");
      must(change.approved || change.text, "Write down what the client wants changed.");
      // Changes go back to the editor as to-dos, one for each line.
      const changes = change.approved ? [] : change.text.split("\n").map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim()).filter(Boolean);
      must(task.todos.length + changes.length <= 50, "A task can have up to 50 to-dos.");
      const said = say(task, change.text);
      const next: Task = {
        ...said, stage: project.stages[change.approved ? at + 1 : Math.max(at - 1, 0)].id,
        comments: said.comments.map((comment, i, all) => (i === all.length - 1 ? { ...comment, approved: change.approved } : comment)),
        todos: [...task.todos, ...changes.map((line) => ({ id: crypto.randomUUID(), text: line.slice(0, 200), done: false }))],
      };
      return putProject({ ...project, tasks: placeBefore(project.tasks, next, null) });
    }
    case "addTodo": {
      const project = openProject(change.id, may("tasks"));
      const task = taskOf(project, change.task);
      must(task.todos.length < 50, "A task can have up to 50 to-dos.");
      return putTask(project, { ...task, todos: [...task.todos, { id, text: change.text, done: false }] });
    }
    case "tickTodo": {
      const project = openProject(change.id, () => true);
      const task = taskOf(project, change.task);
      must(canMoveTask(me, project, task), "Only the person assigned to this task or a project manager can tick its to-dos.");
      must(task.todos.some((t) => t.id === change.todo), "This to-do no longer exists.");
      return putTask(project, { ...task, todos: task.todos.map((t) => (t.id === change.todo ? { ...t, done: change.done } : t)) });
    }
    case "removeTodo": {
      const project = openProject(change.id, may("tasks"));
      const task = taskOf(project, change.task);
      must(task.todos.some((t) => t.id === change.todo), "This to-do no longer exists.");
      return putTask(project, { ...task, todos: task.todos.filter((t) => t.id !== change.todo) });
    }
    case "deleteTask": {
      const project = openProject(change.id, may("tasks"));
      const task = taskOf(project, change.task);
      return putProject({ ...project, tasks: project.tasks.filter((t) => t !== task) });
    }

    case "addStage": {
      const project = openProject(change.id, may("tasks"));
      must(project.stages.length < 12, "A project can have up to 12 stages.");
      checkName(project, change.name);
      // Before the finished ones, because that is where work still happens.
      return putProject({ ...project, stages: placeBefore(project.stages, { id, name: change.name, ...(change.review && { review: true }), ...(change.locked && { locked: true }) }, project.stages.find((s) => s.done)?.id) });
    }
    case "editStage": {
      const project = openProject(change.id, may("tasks"));
      const stage = stageOf(project, change.stage);
      checkName(project, change.name, stage);
      return putProject({ ...project, stages: project.stages.map((s) => (s === stage ? { ...s, name: change.name, review: (change.review && !s.done) || undefined, locked: change.locked || undefined } : s)) });
    }
    case "moveColumn": {
      const project = openProject(change.id, may("tasks"));
      const all = columnsOf(project), done = project.stages.find((stage) => stage.done);
      must([change.column, change.before].every((column) => all.includes(column)), "This column no longer exists.");
      must(change.column !== done?.id, `${done?.name} is always the last column.`);
      const columns = placeBefore(all.map((column) => ({ id: column })), { id: change.column }, change.before).map((column) => column.id);
      // Cards go from stage to stage in the same order as on the board.
      return putProject({ ...project, columns, stages: project.stages.toSorted((x, y) => columns.indexOf(x.id) - columns.indexOf(y.id)) });
    }
    case "deleteStage": {
      const project = openProject(change.id, may("tasks"));
      const stage = stageOf(project, change.stage);
      must(!stage.done, `${stage.name} stays, because it is how the app knows a task is finished. You can rename it.`);
      const beside = stageBeside(project, stage);
      must(beside, "A project needs at least one stage before the last one.");
      return putProject({ ...project, tasks: project.tasks.map((t) => (t.stage === stage.id ? { ...t, stage: beside.id } : t)), stages: project.stages.filter((s) => s !== stage) });
    }

    case "addTitle": {
      must(me.role === "admin", NOT_YOURS);
      checkTitle(change.name);
      return { ...data, titles: [...data.titles, { id, name: change.name, rules: [...new Set(change.rules)], ...(change.work ? { role: "helper", work: workOf(change.work) } : { role: change.role }) }] };
    }
    case "editTitle": {
      must(me.role === "admin", NOT_YOURS);
      const old = data.titles.find((t) => t.id === change.id);
      must(old, "This role no longer exists.");
      checkTitle(change.name, old.id);
      const title = { ...old, name: change.name, rules: [...new Set(change.rules)] };
      return { ...data, titles: data.titles.map((t) => (t === old ? title : t)), users: data.users.map((user) => (user.title?.id === title.id ? { ...user, title } : user)) };
    }
    case "removeTitle": {
      must(me.role === "admin", NOT_YOURS);
      const title = data.titles.find((t) => t.id === change.id);
      must(title, "This role no longer exists.");
      const holder = data.users.find((u) => u.title?.id === title.id);
      must(!holder, `${holder?.name} is still a ${title.name}. Give them another role first.`);
      return { ...data, titles: data.titles.filter((t) => t !== title) };
    }

    case "addName": {
      must(canAddNames(me), NOT_YOURS);
      checkPerson(change.name);
      return { ...data, users: [...data.users, { id, name: change.name, email: `${id}${NO_ACCOUNT}`, ...(WORK_ROLES.some((role) => role === change.role) ? { role: change.role as WorkRole } : { role: "helper", alsoWorks: [workOf(change.role)] }), noAccount: true, ...(me.spaces && { spaces: me.spaces }) }] };
    }
    case "giveAccount": {
      must(me.role === "admin", NOT_YOURS);
      const user = data.users.find((u) => u.id === change.id && !u.removed);
      must(user, "This person is no longer on the list.");
      must(user.noAccount, `${user.name} already has an account.`);
      checkEmail(change.email);
      // The same person as before, so everything given to them stays theirs.
      const full: User = { id: user.id, name: user.name, spaces: inSpaces(change.spaces ?? user.spaces), email: change.email, role: change.role, title: titleFor(change.role, change.title), ...others(change.role, titleFor(change.role, change.title), change.also) };
      return { ...data, users: data.users.map((u) => (u === user ? full : u)) };
    }
    case "addUser": {
      must(me.role === "admin", NOT_YOURS);
      must(!data.users.some((u) => u.noAccount && sameName(u, change.name)), `${change.name} is already on the list without an account. Use Make account next to their name.`);
      checkEmail(change.email);
      return { ...data, users: [...data.users, { id, name: change.name, spaces: inSpaces(change.spaces), email: change.email, role: change.role, title: titleFor(change.role, change.title), ...others(change.role, titleFor(change.role, change.title), change.also) }] };
    }
    case "setRole": {
      must(me.role === "admin", NOT_YOURS);
      must(change.id !== me.id, "Another admin has to change your title.");
      must(hasAccount(data, change.id), "This account no longer exists.");
      const title = titleFor(change.role, change.title);
      return { ...data, users: data.users.map((u) => (u.id === change.id ? { ...u, role: change.role, title, ...others(change.role, title, alsoDoes(u)) } : u)) };
    }
    case "setEmail": {
      must(me.role === "admin", NOT_YOURS);
      const user = data.users.find((u) => u.id === change.id && !u.removed && !u.noAccount);
      must(user, "This account no longer exists.");
      if (user.email === change.email) return data;
      checkEmail(change.email);
      return { ...data, users: data.users.map((u) => (u === user ? { ...u, email: change.email } : u)) };
    }
    case "setAlso": {
      must(me.role === "admin", NOT_YOURS);
      must(hasAccount(data, change.id), "This account no longer exists.");
      return { ...data, users: data.users.map((u) => (u.id === change.id ? { ...u, ...others(u.role, u.title, change.also) } : u)) };
    }

    case "removeUser": {
      must(me.role === "admin", NOT_YOURS);
      must(change.id !== me.id, "Another admin has to delete your account.");
      must(hasAccount(data, change.id), "This account no longer exists.");
      return withoutUser(data, change.id, today);
    }

    case "setPassword": {
      must(me.role === "admin", NOT_YOURS);
      must(data.users.some((u) => u.id === change.id && !u.removed && !u.noAccount), "This account no longer exists.");
      // The password itself is never part of what the app reads, so there is nothing to show.
      return data;
    }

    case "addErrand":
    case "editErrand": {
      const old = change.do === "editErrand" ? findErrand(change.id) : undefined;
      must(!old || canEditErrand(me, old), NOT_YOURS);
      const { text, who, due } = change.errand;
      if (who !== (old ? old.who ?? null : undefined)) {
        must(who === me.id || can(me, "tasks"), "Only project managers give to-dos to other people.");
        must(!who || hasAccount(data, who), "This person no longer has an account.");
      }
      const errand: Errand = { id: old?.id ?? id, text, by: old?.by ?? me.id, ...(who && { who }), ...(due && { due }), ...(old?.done && { done: old.done }) };
      return { ...data, errands: old ? data.errands.map((e) => (e === old ? errand : e)) : [...data.errands, errand] };
    }
    case "tickErrand": {
      const errand = findErrand(change.id);
      must(canTickErrand(me, errand), NOT_YOURS);
      // Opened again after its person left, so someone else has to take it.
      const who = change.done || hasAccount(data, errand.who) ? errand.who : undefined;
      return { ...data, errands: data.errands.map((e) => (e === errand ? { ...e, who, done: change.done ? today : undefined } : e)) };
    }
    case "deleteErrand": {
      const errand = findErrand(change.id);
      must(canEditErrand(me, errand), NOT_YOURS);
      return { ...data, errands: data.errands.filter((e) => e !== errand) };
    }

    case "addLeave": {
      const { who, from, to, start, end } = change.leave;
      must(who === me.id || plansLeave(me), "Only project managers add leave for other people.");
      must(hasAccount(data, who), "This person no longer has an account.");
      must(to >= from, "The last day must be on or after the first day.");
      must(to <= addDays(from, 365), "Leave can last up to a year.");
      must(!start === !end, "Fill in both times.");
      must(!start || from === to, "A short leave is on one day.");
      must(!start || !end || end > start, "The end time must be after the start time.");
      const leave = { id, who, from, to, ...(start && end && { start, end }), status: approvesLeave(me) ? "approved" as const : "pending" as const };
      // Two short leaves on one day are fine, as long as they do not meet.
      const same = data.leaves.find((l) => l.who === who && l.status !== "declined" && isAway(l, from, to) && !(start && end && l.start && l.end && (l.end <= start || l.start >= end)));
      must(!same, `There is already leave then: ${same && leaveDates(same)}${same?.status === "pending" ? ", still pending" : ""}. Remove that one first.`);
      return { ...data, leaves: [...data.leaves, leave] };
    }
    case "answerLeave": {
      must(approvesLeave(me), "Only project managers and admins approve leave.");
      const leave = data.leaves.find((l) => l.id === change.id);
      must(leave, "This leave was already removed.");
      must(leave.status === "pending", `This leave was already ${leave.status}.`);
      return { ...data, leaves: data.leaves.map((l) => (l === leave ? { ...l, status: change.approved ? "approved" : "declined" } : l)) };
    }
    case "removeLeave": {
      const leave = data.leaves.find((l) => l.id === change.id);
      must(leave, "This leave was already removed.");
      must(leave.who === me.id || approvesLeave(me), NOT_YOURS);
      return { ...data, leaves: data.leaves.filter((l) => l !== leave) };
    }

    case "addKit": {
      must(canEditInventory(me), NOT_YOURS);
      // An item removed earlier comes back as itself, so older shoots still point to it.
      const known = data.kit.find((item) => item.name.toLowerCase() === change.name.toLowerCase());
      must(!known || known.removed, `${known?.name} is already in the kit list. Give this one another name or number.`);
      const item = { id: known?.id ?? id, name: change.name, category: change.category };
      return { ...data, kit: known ? data.kit.map((k) => (k === known ? item : k)) : [...data.kit, item] };
    }
    case "removeKit": {
      must(canEditInventory(me), NOT_YOURS);
      must(data.kit.some((item) => item.id === change.id && !item.removed), "This item is no longer in the kit list.");
      return withoutKit(data, change.id, today);
    }
  }
}
