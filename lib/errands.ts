import { can } from "./schedule.ts";
import type { Errand, User } from "./types.ts";

/** Everyone's to-dos. Others only get their own, and those they gave to someone. */
export const seesErrands = (user: User) => can(user, "see") || can(user, "tasks");
export const canTickErrand = (user: User, errand: Errand) => can(user, "tasks") || errand.who === user.id;
/** What someone was given stays as it was given. */
export const canEditErrand = (user: User, errand: Errand) => can(user, "tasks") || (errand.who === user.id && errand.by === user.id);
