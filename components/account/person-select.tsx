"use client";

import { leaveName, leaveDates, leaveOf } from "@/lib/leave";
import { canAddNames, titleOf } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { User, WorkRole } from "@/lib/types";
import { field } from "../ui/styles";

/** The last choice in every list of people, for those who may add one. */
export const NEW_NAME = "new";

/** Asks for the name of someone without an account and adds them. Gives their id, or nothing when it did not happen. */
export async function askName(role: WorkRole): Promise<string | undefined> {
  const name = prompt("Name of the person. They can get work now, and an admin can make their account later.")?.trim();
  if (!name) return;
  const result = await save({ do: "addName", name, role });
  if (result.error === undefined) return result.id;
  alert(result.error);
}

/** A list of people to pick one from. `children` are the choices before them. */
/** What an option says after a name: their role, and when they are away today. */
export function useAbout() {
  const { leaves, today } = useApp();
  return (user: User) => {
    const leave = leaveOf(leaves, user.id, today);
    return `${user.noAccount ? "no account" : titleOf(user).toLowerCase()}${leave ? ` (${leaveName(leave).toLowerCase()}, ${leaveDates(leave)})` : ""}`;
  };
}

export function PersonSelect({ people, role, value, onPick, className = field, children, ...select }: {
  people: User[]; /** What someone new does, when their name is added here. */ role: WorkRole;
  value: string; onPick: (id: string) => void; children: React.ReactNode;
  className?: string; name?: string; required?: boolean; "aria-label"?: string;
}) {
  const { me } = useApp();
  const about = useAbout();
  const pick = async (id: string | undefined) => { if (id !== undefined) onPick(id); };
  return (
    <select {...select} value={value} onChange={async (e) => pick(e.target.value === NEW_NAME ? await askName(role) : e.target.value)} className={className}>
      {children}
      {people.map((user) => <option key={user.id} value={user.id}>{user.name}, {about(user)}</option>)}
      {canAddNames(me) && <option value={NEW_NAME}>+ Add a new name</option>}
    </select>
  );
}
