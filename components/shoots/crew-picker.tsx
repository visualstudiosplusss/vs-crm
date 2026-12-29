import { CREW_ROLES, TITLES } from "@/lib/schedule";
import type { CrewRole, Shoot, User } from "@/lib/types";
import { IconButton } from "../ui/icon-button";
import { Person } from "../ui/person";

/** One person per role. People on another shoot that day are shown but locked. */
export function CrewPicker({ users, busy, crew, onPick }: {
  users: User[];
  busy: Map<string, Shoot>;
  crew: Shoot["crew"];
  onPick: (role: CrewRole, userId?: string) => void;
}) {
  return (
    <div className="space-y-6">
      {CREW_ROLES.map((role) => (
        <fieldset key={role} className="relative min-w-0">
          <legend className="mb-1 text-small font-medium">{TITLES[role]}{role === "helper" && " (optional)"}</legend>
          {users.filter((user) => user.role === role).map((user) => {
            const other = busy.get(user.id);
            const picked = crew[role] === user.id;
            return (
              <label key={user.id} className="-mx-2 block rounded-xl px-2 has-checked:bg-ink has-checked:text-white has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                <input type="radio" name={role} disabled={!!other} checked={picked} onChange={() => onPick(role, user.id)} className="sr-only" />
                <Person user={user} detail={other && `On ${other.name}, ${other.location}`}>
                  <span className="shrink-0 text-small">{other ? "Busy" : picked ? "Assigned" : "Free"}</span>
                </Person>
              </label>
            );
          })}
          {role === "helper" && crew.helper && <span className="absolute -top-3 right-0"><IconButton icon="close" label="Remove helper" onClick={() => onPick("helper")} /></span>}
        </fieldset>
      ))}
    </div>
  );
}
