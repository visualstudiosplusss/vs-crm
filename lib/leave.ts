import { can, formatDates } from "./schedule.ts";
import type { Day, Leave, User } from "./types.ts";

/** Those who plan people's time add leave for anyone. Everybody else only their own. */
export const plansLeave = (user: User) => can(user, "shoots") || can(user, "tasks");
/** Who sees everyone's leave. */
export const seesLeave = (user: User) => can(user, "see") || plansLeave(user);

export const isShort = (leave: Leave) => !!leave.start;
export const isAway = (leave: Leave, from: Day, to = from) => leave.from <= to && leave.to >= from;

/** Someone's leave on these days. A whole day off counts before a short leave. */
export const leaveOf = (leaves: Leave[], userId: string, from: Day, to = from): Leave | undefined =>
  leaves.filter((leave) => leave.who === userId && isAway(leave, from, to)).sort((a, b) => Number(isShort(a)) - Number(isShort(b)))[0];

export const leaveName = (leave: Leave) => (isShort(leave) ? "Short leave" : "On leave");
/** "5 Jan to 7 Jan", or "5 Jan, 10:00 to 12:00" for a short leave. */
export const leaveDates = (leave: Leave) =>
  formatDates({ date: leave.from, endDate: leave.to }, { day: "numeric", month: "short" }) + (isShort(leave) ? `, ${leave.start} to ${leave.end}` : "");
