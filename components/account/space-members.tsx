"use client";

import { can, titleOf } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import type { Space, User } from "@/lib/types";
import { Person } from "../ui/person";
import { Tick } from "../ui/tick";

/** Those who manage a space, without the admins, who manage everything. */
export const leadsOf = (users: User[], space: string) => users.filter((user) => user.role !== "admin" && can(user, "projects", space));

/** Who belongs to a space, project managers first. Saves as it is ticked. */
export function SpaceMembers({ space }: { space: Space }) {
  const { users } = useApp();
  const people = users.filter((user) => user.role !== "admin"), leads = people.filter((user) => can(user, "projects"));
  const group = (title: string, some: User[]) => some.length > 0 && (
    <fieldset>
      <legend className="font-extrabold">{title} ({some.filter((user) => user.spaces?.includes(space.id)).length})</legend>
      {some.map((user) => {
        const on = !!user.spaces?.includes(space.id);
        return <Tick key={user.id} checked={on} onChange={() => tap({ do: "joinSpace", id: user.id, space: space.id, on: !on })}><Person user={user} detail={titleOf(user)} /></Tick>;
      })}
    </fieldset>
  );
  return (
    <div className="space-y-4 border-t border-line pt-4">
      {group("Project managers", leads)}
      {group("People", people.filter((user) => !leads.includes(user)))}
      <p className="text-small text-mute">They only see projects in their spaces, and work given to them elsewhere. Admins see every space.</p>
    </div>
  );
}
