export type Role = "admin" | "manager" | "creative" | "camera" | "helper" | "editor";
export type CrewRole = "creative" | "camera" | "helper";

/** A name an admin made up, like Photographer. What the person may do comes from its role. */
export type Title = { id: string; name: string; role: Role };

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  title?: Title;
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
export type Stage = { id: string; name: string; done?: boolean };

export type TaskComment = { id: string; by: string; at: Stamp; text: string };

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
  comments: TaskComment[];
};

export type Shoot = {
  id: string;
  code: string;
  name: string;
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
  crew: Partial<Record<CrewRole, string>>;
  proposal: string;
  files: ProposalFile[];
  kit: string[];
  /** Recorded times, one entry per day worked, oldest first. */
  logs: DayLog[];
  /** The board's columns, left to right. Empty until the project first needs a board. */
  stages: Stage[];
  /** In board order, all columns together. */
  tasks: Task[];
  /** Hidden everywhere but the archive, and holds no crew or kit. */
  archived?: boolean;
};

export type ShootStatus = "live" | "upcoming" | "between" | "done" | "unlogged" | "archived";

export type Data = { users: User[]; shoots: Shoot[]; kit: KitItem[]; titles: Title[] };
