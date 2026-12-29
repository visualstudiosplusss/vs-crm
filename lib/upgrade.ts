import type { Data, Shoot, Stamp } from "./types";

type OldShoot = Omit<Shoot, "endDate" | "files" | "logs"> & Partial<Shoot> & { startedAt?: Stamp; endedAt?: Stamp };

/** Reads data saved before shoots could last several days or carry PDFs. */
export function upgrade(saved: { users: Data["users"]; shoots: OldShoot[] }): Data {
  const shoots = saved.shoots.map(({ startedAt, endedAt, ...shoot }): Shoot => ({
    ...shoot,
    endDate: shoot.endDate ?? shoot.date,
    files: shoot.files ?? [],
    logs: shoot.logs ?? (startedAt ? [{ start: startedAt, end: endedAt }] : []),
  }));
  return { users: saved.users, shoots };
}
