export type Role = "admin" | "manager" | "creative" | "camera" | "helper" | "editor";
export type CrewRole = "creative" | "camera" | "helper";
/** The roles someone can have besides their main one. */
export type WorkRole = CrewRole | "editor";

/** Something people may do beyond their own work. RULES in lib/schedule.ts says what each one means. */
export type Rule = "see" | "projects" | "proposals" | "tasks" | "shoots" | "pick" | "time" | "kit";

/** A kind of work an admin added, like Sound. It has its own place on a shoot. */
export type Work = { id: string; name: string; /** No longer offered, but finished shoots still name it. */ removed?: boolean };

/** A role an admin made, like Photographer. It is offered the jobs of its standard role, or of its `work`, and has its own rules. */
export type Title = { id: string; name: string; role: Role; work?: Work; rules: Rule[] };

export type User = {
  id: string;
  /** The spaces they belong to. Admins are at home in all of them. */
  spaces?: string[];
  name: string;
  email: string;
  role: Role;
  title?: Title;
  /** What else they do, like an editor who also films. */
  also?: WorkRole[];
  /** The same for kinds of work an admin added. */
  alsoWorks?: Work[];
  /** Only a name so far: they can be given work, but not sign in. */
  noAccount?: boolean;
  /** The account is deleted. Only their name is left, for finished work. */
  removed?: boolean;
  /** Projects they keep at the top. */
  pins?: string[];
};

export type KitCategory = "Camera" | "Lens" | "Light" | "Sound" | "Support" | "Drone";

export type KitItem = {
  id: string;
  name: string;
  category: KitCategory;
  /** No longer in the inventory, kept so finished shoots can still name it. */
  removed?: boolean;
};

/** Calendar day, "YYYY-MM-DD". */
export type Day = string;
/** Local wall-clock time, "YYYY-MM-DDTHH:MM". */
export type Stamp = string;

/** One day of shooting. No `end` means it is running. */
export type DayLog = { start: Stamp; end?: Stamp };

/** A PDF's details. The file itself is in object storage, see lib/server/storage.ts. */
export type ProposalFile = { id: string; name: string; size: number };

/** A column on a project's board. Tasks in the one marked done are finished. */
export type Stage = { id: string; name: string; done?: boolean; /** The client answers here. */ review?: boolean; /** Only those who manage move tasks in or out. */ locked?: boolean };

export type TaskComment = { id: string; by: string; at: Stamp; text: string; /** Set when this is what the client said. */ approved?: boolean };

/** One line of the to-do list on a card. */
export type Todo = { id: string; text: string; done: boolean };

export type Priority = "urgent" | "high" | "low";

/** One piece of work on a project, on its board. */
export type Task = {
  id: string;
  title: string;
  /** The stage it is in. */
  stage: string;
  assignee?: string;
  start?: Day;
  /** The deadline. */
  due?: Day;
  /** Where the current cut can be watched. */
  link?: string;
  details?: string;
  /** Not set means normal. */
  priority?: Priority;
  /** Oldest first. */
  todos: Todo[];
  comments: TaskComment[];
};

/** The part of a project that is being worked on. Each project has its own, and ends as published. */
export type KnownStep = "proposal" | "approval" | "shooting" | "editing";
/** The app helps with the known ones. People add any others, which are finished by hand. */
export type Step = KnownStep | "published" | `own-${string}`;

/** Holds projects that belong together, like a client's or a department's. */
/** How a project goes: a web site has other steps and columns than a video. Spaces keep one that new projects start with. */
export type SpaceSetup = {
  steps: Exclude<Step, "published">[];
  /** What the steps are called, where that is not the usual name. Those people added always have one. */
  names: Record<string, string>;
  /** The columns of the board. The first is where tasks start, the last means finished. */
  columns: string[];
  /** What can be delivered, one of each. */
  deliver: string[];
};
/** A setup people saved with a name, to start other projects from. */
export type Template = { id: string; name: string; setup: SpaceSetup };
export type Space = { id: string; name: string; /** Left out for video and photo. */ setup?: SpaceSetup };

/** What the client said about the proposal, written down by a project manager. */
export type Review = { id: string; by: string; at: Stamp; approved: boolean; text: string };

export type Project = {
  id: string;
  name: string;
  client: string;
  /** The space it is in. */
  space: string;
  /** Its steps in working order. Published is always the end, so it is not listed. */
  steps: SpaceSetup["steps"];
  step: Step;
  /** What this project calls its steps, where that differs from the usual names. */
  names?: SpaceSetup["names"];
  /** What the client asked for. */
  scope: string;
  /** Who writes the proposal. */
  creative?: string;
  proposal: string;
  files: ProposalFile[];
  /** Oldest first. */
  reviews: Review[];
  /** The stages of the work, left to right on the board. */
  stages: Stage[];
  /** Every column of the board in the order people put them, as steps and stage ids. Left out for the usual order. */
  columns?: string[];
  /** Everything to deliver and any other work. In board order, all columns together. */
  tasks: Task[];
  /** Hidden everywhere but the archive, with its shoots. */
  archived?: boolean;
};

export type Shoot = {
  id: string;
  /** The project it is for. */
  project: string;
  code: string;
  name: string;
  /** The space of its project. */
  space: string;
  /** The project's client. */
  client: string;
  location: string;
  /** First and last day, the same for a one-day shoot. */
  date: Day;
  endDate: Day;
  /** The first day before the last reschedule. */
  movedFrom?: Day;
  /** Planned times for each day, "HH:MM". */
  call: string;
  wrap: string;
  /** Who does what: a standard job, or the id of an added kind of work, to the person. */
  crew: Record<string, string | undefined>;
  kit: string[];
  /** Recorded times, one entry per day worked, oldest first. */
  logs: DayLog[];
  /** Where the photos and footage are, like a Google Drive folder. */
  link?: string;
  /** Hidden everywhere but the archive, and holds no crew or kit. */
  archived?: boolean;
};

export type ShootStatus = "live" | "upcoming" | "between" | "done" | "unlogged" | "archived";

/** A to-do that belongs to no project. */
export type Errand = { id: string; text: string; /** Who does it, if anyone yet. */ who?: string; /** Who wrote it down. */ by: string; due?: Day; /** The day it was ticked off. */ done?: Day };

/** Days someone is away, first and last. With times, "HH:MM", it is a short leave on one day. It counts once a project manager or admin approves it. */
export type Leave = { id: string; who: string; from: Day; to: Day; start?: string; end?: string; status: "pending" | "approved" | "declined" };

export type Data = { users: User[]; spaces: Space[]; templates: Template[]; projects: Project[]; shoots: Shoot[]; kit: KitItem[]; titles: Title[]; works: Work[]; errands: Errand[]; leaves: Leave[];
  /** Shoots in spaces someone does not see, without what they are about. They only say who and what is taken. */
  hidden?: Shoot[] };
