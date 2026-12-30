export type Role = "admin" | "manager" | "creative" | "camera" | "helper";
export type CrewRole = "creative" | "camera" | "helper";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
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
  /** Hidden everywhere but the archive, and holds no crew or kit. */
  archived?: boolean;
};

export type ShootStatus = "live" | "upcoming" | "between" | "done" | "unlogged" | "archived";

export type Data = { users: User[]; shoots: Shoot[]; kit: KitItem[] };
