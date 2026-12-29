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
};

/** Calendar day, "YYYY-MM-DD". */
export type Day = string;
/** Local wall-clock time, "YYYY-MM-DDTHH:MM". */
export type Stamp = string;

export type Shoot = {
  id: string;
  code: string;
  name: string;
  client: string;
  location: string;
  date: Day;
  /** Planned times, "HH:MM". */
  call: string;
  wrap: string;
  crew: Partial<Record<CrewRole, string>>;
  proposal: string;
  kit: string[];
  startedAt?: Stamp;
  endedAt?: Stamp;
};

export type ShootStatus = "live" | "upcoming" | "done" | "unlogged";

export type Data = { users: User[]; shoots: Shoot[] };
