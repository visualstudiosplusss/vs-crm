import type { CrewRole, Data, Day, DayLog, Role, Shoot, ShootStatus, Stamp, User } from "./types";

export const CREW_ROLES: CrewRole[] = ["creative", "camera", "helper"];

export const TITLES: Record<Role, string> = {
  admin: "Admin",
  manager: "Project manager",
  creative: "Creative",
  camera: "Camera",
  helper: "Helper",
};

// --- Dates ---

const utc = (day: Day) => new Date(`${day}T00:00Z`);

export function addDays(day: Day, n: number): Day {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function formatDay(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(utc(day));
}

export function isDay(value: string | null | undefined): value is Day {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(+utc(value));
}

/** The weeks (Monday first) that cover the month `day` falls in. */
export function monthGrid(day: Day): Day[] {
  const first = `${day.slice(0, 7)}-01`;
  const lead = (utc(first).getUTCDay() + 6) % 7;
  const d = utc(first);
  const length = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  const cells = Math.ceil((lead + length) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => addDays(first, i - lead));
}

export function shiftMonth(day: Day, n: number): Day {
  const d = utc(`${day.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

export function minutesBetween(from: Stamp, to: Stamp): number {
  return Math.max(0, (Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60000);
}

export function formatDuration(minutes: number): string {
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

// --- Shoots ---

export function statusOf(shoot: Shoot, today: Day): ShootStatus {
  const last = shoot.logs.at(-1);
  if (last && !last.end) return "live";
  if (last && last.start.slice(0, 10) >= shoot.endDate) return "done";
  if (shoot.endDate < today) return "unlogged";
  return last ? "between" : "upcoming";
}

export const isOpen = (shoot: Shoot, today: Day) =>
  ["live", "between", "upcoming"].includes(statusOf(shoot, today));

export const runsOn = (shoot: Shoot, day: Day) => shoot.date <= day && day <= shoot.endDate;

export const dayCount = (shoot: Shoot) => minutesBetween(`${shoot.date}T00:00`, `${shoot.endDate}T00:00`) / 1440 + 1;

export const daysOf = (shoot: Shoot): Day[] =>
  Array.from({ length: dayCount(shoot) }, (_, i) => addDays(shoot.date, i));

/** "Day 2 of 4", or nothing for a one-day shoot. */
export function dayLabel(shoot: Shoot, day: Day): string {
  const index = daysOf(shoot).indexOf(day);
  return index >= 0 && shoot.date !== shoot.endDate ? `Day ${index + 1} of ${dayCount(shoot)}` : "";
}

export const logOn = (shoot: Shoot, day: Day) => shoot.logs.find((log) => log.start.startsWith(day));

export function formatDates(shoot: Shoot, options: Intl.DateTimeFormatOptions): string {
  const first = formatDay(shoot.date, options);
  return shoot.date === shoot.endDate ? first : `${first} to ${formatDay(shoot.endDate, options)}`;
}

export const hasProposal = (shoot: Shoot) => !!shoot.proposal || shoot.files.length > 0;

export const byDate = (a: Shoot, b: Shoot) =>
  `${a.date}${a.call}`.localeCompare(`${b.date}${b.call}`);

export const isOn = (shoot: Shoot, userId: string) =>
  CREW_ROLES.some((role) => shoot.crew[role] === userId);

/** Who is taken at any point from `from` to `to`: user id to the shoot they are on. */
export function busyPeople(shoots: Shoot[], from: Day, to = from, exceptId?: string): Map<string, Shoot> {
  const busy = new Map<string, Shoot>();
  for (const shoot of shoots) {
    if (shoot.date > to || shoot.endDate < from || shoot.id === exceptId) continue;
    for (const role of CREW_ROLES) {
      const id = shoot.crew[role];
      if (id) busy.set(id, shoot);
    }
  }
  return busy;
}

/** Which kit is out at any point from `from` to `to`: item id to the shoot that has it. */
export function takenKit(shoots: Shoot[], from: Day, to = from, exceptId?: string): Map<string, Shoot> {
  const taken = new Map<string, Shoot>();
  for (const shoot of shoots) {
    if (shoot.date > to || shoot.endDate < from || shoot.id === exceptId) continue;
    for (const id of shoot.kit) taken.set(id, shoot);
  }
  return taken;
}

export function searchShoots({ shoots, users }: Data, query: string): Shoot[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return shoots.filter((shoot) => {
    const crew = users.filter((u) => isOn(shoot, u.id)).map((u) => u.name);
    const text = [shoot.code, shoot.name, shoot.client, shoot.location, ...crew].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export function nextCode(shoots: Shoot[]): string {
  const numbers = shoots.map((s) => Number(/^VS-(\d+)$/.exec(s.code)?.[1] ?? 0));
  return `VS-${String(Math.max(0, ...numbers) + 1).padStart(4, "0")}`;
}

// --- Permissions ---

export const canManage = (user: User) => user.role === "admin" || user.role === "manager";
export const canWriteProposal = (user: User, shoot: Shoot) =>
  canManage(user) || shoot.crew.creative === user.id;
export const canPickKit = (user: User, shoot: Shoot) =>
  user.role === "admin" || shoot.crew.camera === user.id;
export const canLogTime = (user: User, shoot: Shoot) =>
  user.role === "admin" || isOn(shoot, user.id);

export const crewOf = (shoot: Shoot, users: User[]) =>
  CREW_ROLES.flatMap((role) => users.find((user) => user.id === shoot.crew[role]) ?? []);

export const elapsed = (logs: DayLog[], now: Stamp) =>
  formatDuration(logs.reduce((sum, log) => sum + minutesBetween(log.start, log.end ?? now), 0));
