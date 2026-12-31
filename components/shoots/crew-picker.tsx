import { canAddNames, CREW_ROLES, does, TITLES, titleOf } from "@/lib/schedule";
import type { CrewRole, Shoot, User } from "@/lib/types";
import { useApp } from "@/lib/store";
import { askName, NEW_NAME } from "../account/person-select";
import { IconButton } from "../ui/icon-button";
import { Person } from "../ui/person";
import { field } from "../ui/styles";

/** One person per role: those with that title first, then anyone else. People on another shoot that day are shown but locked. */
export function CrewPicker({ users, busy, crew, onPick }: {
  users: User[];
  busy: Map<string, Shoot>;
  crew: Shoot["crew"];
  onPick: (role: CrewRole, userId?: string) => void;
}) {
  const { me } = useApp();
  const pick = async (role: CrewRole, value: string) => {
    const id = value === NEW_NAME ? await askName(role) : value;
    if (id) onPick(role, id);
  };
  return (
    <div className="space-y-6">
      {CREW_ROLES.map((role) => (
        <fieldset key={role} className="relative min-w-0">
          <legend className="mb-1 text-small font-medium">{TITLES[role]}{role !== "camera" && " (optional)"}</legend>
          {users.filter((user) => does(user, role) || crew[role] === user.id).map((user) => {
            const other = busy.get(user.id);
            const picked = crew[role] === user.id;
            return (
              <label key={user.id} className="-mx-2 block rounded-xl px-2 has-checked:bg-ink has-checked:text-white has-disabled:cursor-not-allowed has-disabled:opacity-60 has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
                <input type="radio" name={role} disabled={!!other} checked={picked} onChange={() => onPick(role, user.id)} className="sr-only" />
                <Person user={user} detail={other ? `On ${other.name}, ${other.location}` : !does(user, role) && titleOf(user)}>
                  <span className="shrink-0 text-small">{other ? "Busy" : picked ? "Assigned" : "Free"}</span>
                </Person>
              </label>
            );
          })}
          <select aria-label={`Someone else as ${TITLES[role].toLowerCase()}`} value="" onChange={(e) => pick(role, e.target.value)} className={`${field} mt-2`}>
            <option value="">Someone else</option>
            {users.filter((user) => !does(user, role) && crew[role] !== user.id).map((user) => <option key={user.id} value={user.id} disabled={busy.has(user.id)}>{user.name}, {titleOf(user).toLowerCase()}{busy.has(user.id) && " (busy)"}</option>)}
            {canAddNames(me) && <option value={NEW_NAME}>+ Add a new name</option>}
          </select>
          {role !== "camera" && crew[role] && <span className="absolute -top-3 right-0"><IconButton icon="close" label={`Remove ${role}`} onClick={() => onPick(role)} /></span>}
        </fieldset>
      ))}
    </div>
  );
}
