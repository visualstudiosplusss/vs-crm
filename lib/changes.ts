import {
  busyPeople, canEditInventory, canLogTime, canManage, canPickKit, canWriteProposal, CREW_ROLES, dayCount, daysLeft,
  earliestMove, formatDay, logOn, nextDay, reschedule, statusOf, takenKit, TITLES, unarchive, withoutKit,
} from "./schedule.ts";
import type { Change } from "./server/input.ts";
import type { Data, Day, ProposalFile, Shoot, Stamp, User } from "./types.ts";

/** A change that is not allowed. The message is for the person who tried it. */
export class Refused extends Error {}

function must(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Refused(message);
}

type Context = {
  now: Stamp;
  /** For anything the change creates. */
  id: string;
  /** Checked PDFs this person uploaded that are not on a shoot yet. */
  uploads?: ProposalFile[];
};

const NOT_YOURS = "Your title does not allow this.";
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

  /** Refuses a crew clash and drops kit that is out with another shoot. */
  const book = (shoot: Shoot): Shoot => {
    const busy = busyPeople(active, shoot.date, shoot.endDate, shoot.id);
    for (const role of CREW_ROLES) {
      const other = busy.get(shoot.crew[role] ?? "");
      must(!other, `${data.users.find((u) => u.id === shoot.crew[role])?.name} is already on ${other?.name} on these days.`);
    }
    const taken = takenKit(active, shoot.date, shoot.endDate, shoot.id);
    return { ...shoot, kit: shoot.kit.filter((item) => !taken.has(item)) };
  };
  const checkTimes = (shoot: Pick<Shoot, "call" | "wrap">) => must(shoot.wrap > shoot.call, "The end time must be after the start time.");
  const checkPlan = (shoot: Shoot): Shoot => {
    must(!data.shoots.some((s) => s.code === shoot.code && s.id !== shoot.id), `${shoot.code} is already used. Choose another code.`);
    must(shoot.endDate >= shoot.date, "The last day must be on or after the first day.");
    must(dayCount(shoot) <= 31, "A shoot can last up to 31 days.");
    const worked = shoot.logs.at(-1)?.start.slice(0, 10);
    must(!worked || shoot.endDate >= worked, "The last day cannot be before a day that already has times.");
    // shortcut: planned times stay within one day, add an end date if overnight shoots need planning.
    checkTimes(shoot);
    must(shoot.crew.creative, "Choose a creative who is free on every day.");
    must(shoot.crew.camera, "Choose a camera person who is free on every day.");
    for (const role of CREW_ROLES) {
      if (!shoot.crew[role]) continue;
      const user = data.users.find((u) => u.id === shoot.crew[role]);
      must(user, "Someone in this crew no longer has an account.");
      must(user.role === role, `${user.name} is not a ${TITLES[role].toLowerCase()}.`);
    }
    return book(shoot);
  };
  const upload = (fileId: string) => {
    const file = uploads.find((f) => f.id === fileId);
    must(file, "The PDF did not finish uploading. Add it again.");
    return file;
  };

  switch (change.do) {
    case "createShoot": {
      must(canManage(me), NOT_YOURS);
      return put(checkPlan({ ...change.shoot, id, files: change.shoot.files.map(upload), kit: [], logs: [] }));
    }
    case "editShoot": {
      const shoot = open(change.id, canManage);
      const { files, ...fields } = change.shoot;
      const next: Shoot = { ...shoot, ...fields };
      if (files) next.files = files.map((fileId) => shoot.files.find((f) => f.id === fileId) ?? upload(fileId));
      if (next.date !== shoot.date) {
        const { extra, date: from } = daysLeft(shoot, today);
        const earliest = earliestMove(shoot, today);
        must(!shoot.logs.length || next.date >= earliest, `Pick ${longDay(earliest)} or a later day.`);
        if (!extra && next.date !== from) next.movedFrom = from;
      }
      return put(checkPlan(next));
    }
    case "reschedule": {
      const shoot = open(change.id, canManage);
      const earliest = earliestMove(shoot, today);
      must(change.date >= earliest, `Pick ${longDay(earliest)} or a later day.`);
      checkTimes(change);
      return put(book({ ...reschedule(shoot, change.date, today), call: change.call, wrap: change.wrap }));
    }
    case "archive": {
      const shoot = open(change.id, canManage);
      must(statusOf(shoot, today) !== "live", `${shoot.name} is running. End the day before you archive it.`);
      return put({ ...shoot, archived: true });
    }
    case "restore": {
      must(canManage(me), NOT_YOURS);
      const shoot = find(change.id);
      must(shoot.archived, `${shoot.name} is not archived.`);
      return put(unarchive(shoot, active, today));
    }
    case "deleteShoot": {
      must(canManage(me), NOT_YOURS);
      const shoot = find(change.id);
      must(shoot.archived, `Archive ${shoot.name} before you delete it.`);
      return { ...data, shoots: data.shoots.filter((s) => s !== shoot) };
    }

    case "setProposal":
      return put({ ...open(change.id, canWriteProposal), proposal: change.text });
    case "addFile": {
      const shoot = open(change.id, canWriteProposal);
      return put({ ...shoot, files: [...shoot.files, upload(change.file)] });
    }
    case "removeFile": {
      const shoot = open(change.id, canWriteProposal);
      return put({ ...shoot, files: shoot.files.filter((f) => f.id !== change.file) });
    }

    case "setKit": {
      const shoot = open(change.id, canPickKit);
      const without = shoot.kit.filter((item) => item !== change.item);
      if (!change.on) return put({ ...shoot, kit: without });
      const item = data.kit.find((k) => k.id === change.item && !k.removed);
      must(item, "This item is no longer in the inventory.");
      const other = takenKit(active, shoot.date, shoot.endDate, shoot.id).get(item.id);
      must(!other, `${item.name} is out with ${other?.name}.`);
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

    case "addUser": {
      must(me.role === "admin", NOT_YOURS);
      must(!data.users.some((u) => u.email === change.email), `${change.email} already has an account.`);
      return { ...data, users: [...data.users, { id, name: change.name, email: change.email, role: change.role }] };
    }
    case "setRole": {
      must(me.role === "admin", NOT_YOURS);
      must(change.id !== me.id, "Another admin has to change your title.");
      must(data.users.some((u) => u.id === change.id), "This account no longer exists.");
      return { ...data, users: data.users.map((u) => (u.id === change.id ? { ...u, role: change.role } : u)) };
    }

    case "setPassword": {
      must(me.role === "admin", NOT_YOURS);
      must(data.users.some((u) => u.id === change.id), "This account no longer exists.");
      // The password itself is never part of what the app reads, so there is nothing to show.
      return data;
    }

    case "addKit": {
      must(canEditInventory(me), NOT_YOURS);
      // An item removed earlier comes back as itself, so older shoots still point to it.
      const known = data.kit.find((item) => item.name.toLowerCase() === change.name.toLowerCase());
      must(!known || known.removed, `${known?.name} is already in the inventory. Give this one another name or number.`);
      const item = { id: known?.id ?? id, name: change.name, category: change.category };
      return { ...data, kit: known ? data.kit.map((k) => (k === known ? item : k)) : [...data.kit, item] };
    }
    case "removeKit": {
      must(canEditInventory(me), NOT_YOURS);
      must(data.kit.some((item) => item.id === change.id && !item.removed), "This item is no longer in the inventory.");
      return withoutKit(data, change.id, today);
    }
  }
}
