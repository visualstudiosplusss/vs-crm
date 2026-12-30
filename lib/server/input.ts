import { z } from "zod";
import { KIT_CATEGORIES } from "../kit.ts";
import { isDay } from "../schedule.ts";

const id = z.uuid();
const text = (max: number) => z.string().trim().min(1).max(max);
// "2027-02-31" is a valid Date in JavaScript (3 March), so the day has to read back the same.
const day = z.string().refine((value) => isDay(value) && new Date(`${value}T00:00Z`).toISOString().startsWith(value));
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const role = z.enum(["admin", "manager", "creative", "camera", "helper"]);
const password = z.string().min(10).max(200);
const proposal = z.string().trim().max(20_000);

const shoot = z.strictObject({
  code: text(30).toUpperCase(),
  name: text(120),
  client: text(120),
  location: text(200),
  date: day,
  endDate: day,
  call: time,
  wrap: time,
  proposal,
  crew: z.strictObject({ creative: id, camera: id, helper: id }).partial(),
  files: z.array(id).max(20),
});

/** Everything the app can change. Anything else sent to the server is refused. */
export const changeInput = z.discriminatedUnion("do", [
  z.strictObject({ do: z.literal("createShoot"), shoot }),
  z.strictObject({ do: z.literal("editShoot"), id, shoot: shoot.partial() }),
  z.strictObject({ do: z.literal("reschedule"), id, date: day, call: time, wrap: time }),
  z.strictObject({ do: z.enum(["archive", "restore", "deleteShoot", "startDay", "endDay", "undoDay"]), id }),
  z.strictObject({ do: z.literal("setProposal"), id, text: proposal }),
  z.strictObject({ do: z.enum(["addFile", "removeFile"]), id, file: id }),
  z.strictObject({ do: z.literal("setKit"), id, item: id, on: z.boolean() }),
  z.strictObject({ do: z.literal("addUser"), name: text(80), email: z.string().trim().toLowerCase().max(200).pipe(z.email()), role, password }),
  z.strictObject({ do: z.literal("setRole"), id, role }),
  z.strictObject({ do: z.literal("setPassword"), id, password }),
  z.strictObject({ do: z.literal("addKit"), name: text(60), category: z.enum(KIT_CATEGORIES) }),
  z.strictObject({ do: z.literal("removeKit"), id }),
]);

export type Change = z.infer<typeof changeInput>;
export type ShootInput = z.infer<typeof shoot>;
