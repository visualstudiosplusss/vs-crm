import type { CrewRole, Data, Day, DayLog, Role, Shoot, ShootStatus, Stamp, User } from "./types";

export const CREW_ROLES: CrewRole[] = ["creative", "camera", "helper"];

export const TITLES: Record<Role, string> = {
  admin: "Admin",
  manager: "Project manager",
  creative: "Creative",
  camera: "Camera",
  helper: "Helper",
  editor: "Editor",
};

export const titleOf = (user: User) => user.title?.name ?? TITLES[user.role];

export const MAX_PDF_MB = 25;

// --- Dates ---

/** The studio's time now. The same on every server and phone, wherever they are. */
export const localNow = (moment = new Date()): Stamp =>
  moment.toLocaleString("sv-SE", { timeZone: "Asia/Colombo" }).slice(0, 16).replace(" ", "T");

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
  if (shoot.archived) return "archived";
  const last = shoot.logs.at(-1);
  if (last && !last.end) return "live";
  if (last && last.start.slice(0, 10) >= shoot.endDate) return "done";
  if (shoot.endDate < today) return "unlogged";
  return last ? "between" : "upcoming";
}

export const isOpen = (shoot: Shoot, today: Day) =>
  ["live", "between", "upcoming"].includes(statusOf(shoot, today));

const lastWorked = (shoot: Shoot): Day | undefined => shoot.logs.at(-1)?.start.slice(0, 10);

/** Planned or already worked at any point from `from` to `to`. */
export const overlaps = (shoot: Shoot, from: Day, to: Day) =>
  (shoot.date <= to && from <= shoot.endDate) ||
  shoot.logs.some(({ start }) => from <= start.slice(0, 10) && start.slice(0, 10) <= to);

export const runsOn = (shoot: Shoot, day: Day) => overlaps(shoot, day, day);

/** How many days are planned from `date` to `endDate`. */
export const dayCount = (shoot: Shoot) => minutesBetween(`${shoot.date}T00:00`, `${shoot.endDate}T00:00`) / 1440 + 1;

/** `draft` starting on another day, with the same length. Remembers where `shoot` was planned before. */
export function moveTo(shoot: Shoot, date: Day, draft = shoot): Shoot {
  const endDate = addDays(date, Math.max(1, dayCount(draft)) - 1);
  return { ...draft, date, endDate, movedFrom: shoot.id && date !== shoot.date ? shoot.date : shoot.movedFrom };
}

/** The first day a shoot can move to: today, or the day after the last one worked. */
export function earliestMove(shoot: Shoot, today: Day): Day {
  const worked = lastWorked(shoot);
  return worked && worked >= today ? addDays(worked, 1) : today;
}

/** The part of a shoot that can still move. When every day is worked, that is one extra day. */
export function daysLeft(shoot: Shoot, today: Day): Shoot & { extra?: boolean } {
  const worked = lastWorked(shoot);
  if (!worked || worked < shoot.date) return shoot;
  if (worked < shoot.endDate) return { ...shoot, date: addDays(worked, 1) };
  const date = earliestMove(shoot, today);
  return { ...shoot, date, endDate: date, extra: true };
}

/** Moves what is left of a shoot to start on `date`. Days already worked keep their times. */
export function reschedule(shoot: Shoot, date: Day, today: Day): Shoot {
  const { extra, ...left } = daysLeft(shoot, today);
  const moved = moveTo(left, date);
  return extra ? { ...moved, movedFrom: shoot.movedFrom } : moved;
}

/** Days worked before the current plan (the rest was rescheduled), then the planned days. */
export const daysOf = (shoot: Shoot): Day[] => [
  ...shoot.logs.map((log) => log.start.slice(0, 10)).filter((day) => day < shoot.date),
  ...Array.from({ length: dayCount(shoot) }, (_, i) => addDays(shoot.date, i)),
];

/** "Day 2 of 4", or nothing for a one-day shoot. */
export function dayLabel(shoot: Shoot, day: Day): string {
  const days = daysOf(shoot);
  const index = days.indexOf(day);
  return index >= 0 && days.length > 1 ? `Day ${index + 1} of ${days.length}` : "";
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
    if (!overlaps(shoot, from, to) || shoot.id === exceptId) continue;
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
    if (!overlaps(shoot, from, to) || shoot.id === exceptId) continue;
    for (const id of shoot.kit) taken.set(id, shoot);
  }
  return taken;
}

/** The shoot out of the archive, without crew or kit that other shoots took from today on. */
export function unarchive(shoot: Shoot, shoots: Shoot[], today: Day): Shoot {
  const from = shoot.date > today ? shoot.date : today;
  const back = { ...shoot, archived: undefined };
  if (from > shoot.endDate) return back;
  const busy = busyPeople(shoots, from, shoot.endDate, shoot.id);
  const taken = takenKit(shoots, from, shoot.endDate, shoot.id);
  return {
    ...back,
    crew: Object.fromEntries(Object.entries(shoot.crew).filter(([, id]) => !busy.has(id))),
    kit: shoot.kit.filter((id) => !taken.has(id)),
  };
}

/** Takes an item out of the inventory and off every unfinished shoot, archived ones too. Finished shoots keep it. */
export function withoutKit(data: Data, id: string, today: Day): Data {
  return {
    ...data,
    kit: data.kit.map((item) => (item.id === id ? { ...item, removed: true } : item)),
    shoots: data.shoots.map((shoot) =>
      isOpen({ ...shoot, archived: undefined }, today) ? { ...shoot, kit: shoot.kit.filter((k) => k !== id) } : shoot),
  };
}

/** The next day to shoot: today, or the first day still ahead without times. */
export const nextDay = (shoot: Shoot, today: Day): Day | undefined =>
  daysOf(shoot).find((day) => day >= today && !logOn(shoot, day));

export function daysAway(day: Day, today: Day): string {
  const days = minutesBetween(`${today}T00:00`, `${day}T00:00`) / 1440;
  return days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
}

export function searchShoots({ shoots, users }: Pick<Data, "shoots" | "users">, query: string): Shoot[] {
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
  !shoot.archived && (canManage(user) || shoot.crew.creative === user.id);
export const canPickKit = (user: User, shoot: Shoot) =>
  !shoot.archived && (user.role === "admin" || shoot.crew.camera === user.id);
export const canEditInventory = (user: User) => user.role === "admin" || user.role === "camera";
export const canLogTime = (user: User, shoot: Shoot) =>
  !shoot.archived && (user.role === "admin" || isOn(shoot, user.id));

/** Editors first, because most tasks are theirs. */
export const byWork = (a: User, b: User) => Number(b.role === "editor") - Number(a.role === "editor") || a.name.localeCompare(b.name);

export const crewOf = (shoot: Shoot, users: User[]) =>
  CREW_ROLES.flatMap((role) => users.find((user) => user.id === shoot.crew[role]) ?? []);

export const elapsed = (logs: DayLog[], now: Stamp) =>
  formatDuration(logs.reduce((sum, log) => sum + minutesBetween(log.start, log.end ?? now), 0));
