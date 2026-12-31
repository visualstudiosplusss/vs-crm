import { can, formatDates } from "./schedule.ts";
import type { Day, Leave, User } from "./types.ts";

/** Those who plan people's time add leave for anyone. Everybody else only their own. */
export const plansLeave = (user: User) => can(user, "shoots") || can(user, "tasks");
/** Only these two approve leave, whatever the rules of someone's role. */
export const approvesLeave = (user: User) => user.role === "admin" || user.role === "manager";
/** Who sees everyone's leave. */
export const seesLeave = (user: User) => can(user, "see") || plansLeave(user);

export const isShort = (leave: Leave) => !!leave.start;
export const isAway = (leave: Leave, from: Day, to = from) => leave.from <= to && leave.to >= from;

/** Away the whole day. Until it is approved, someone counts as free. */
export const isOff = (leave?: Leave) => leave?.status === "approved" && !isShort(leave);

/** Someone's leave on these days, unless it was declined. Approved counts before pending, and a whole day off before a short leave. */
export const leaveOf = (leaves: Leave[], userId: string, from: Day, to = from): Leave | undefined =>
  leaves.filter((leave) => leave.who === userId && leave.status !== "declined" && isAway(leave, from, to))
    .sort((a, b) => Number(a.status === "pending") - Number(b.status === "pending") || Number(isShort(a)) - Number(isShort(b)))[0];

export const leaveName = (leave: Leave) => (leave.status === "approved" ? (isShort(leave) ? "Short leave" : "On leave") : `${isShort(leave) ? "Short leave" : "Leave"} ${leave.status}`);
export const leaveLook = (leave: Leave) => (leave.status === "approved" ? "bg-violet" : "bg-violet-soft");
/** "5 Jan to 7 Jan", or "5 Jan, 10:00 to 12:00" for a short leave. */
export const leaveDates = (leave: Leave) =>
  formatDates({ date: leave.from, endDate: leave.to }, { day: "numeric", month: "short" }) + (isShort(leave) ? `, ${leave.start} to ${leave.end}` : "");
