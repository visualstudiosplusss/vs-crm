import Link from "next/link";
import { busyPeople, CREW_ROLES, TITLES } from "@/lib/schedule";
import type { Data, Day } from "@/lib/types";
import { Person } from "../ui/person";
import { list } from "../ui/styles";

/** Who is free on a day, and where everyone else is. Free people come first. */
export function DayPeople({ users, shoots, day }: Pick<Data, "users" | "shoots"> & { day: Day }) {
  const busy = busyPeople(shoots, day);
  return CREW_ROLES.map((role) => (
    <div key={role} className="mb-6">
      <h3 className="text-small text-mute">{TITLES[role]}</h3>
      <ul className={list}>
        {users
          .filter((user) => user.role === role)
          .sort((a, b) => Number(busy.has(a.id)) - Number(busy.has(b.id)))
          .map((user) => {
            const shoot = busy.get(user.id);
            return (
              <li key={user.id}>
                <Person user={user} detail={shoot && <Link href={`/shoots/${shoot.id}`} className="underline underline-offset-4">{shoot.name}, {shoot.location}</Link>}>
                  {!shoot && <span className="rounded-full bg-lime px-2 py-1 text-tiny font-medium">Free</span>}
                </Person>
              </li>
            );
          })}
      </ul>
    </div>
  ));
}
