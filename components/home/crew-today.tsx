import Link from "next/link";
import { isShort, leaveName, leaveOf } from "@/lib/leave";
import { useApp } from "@/lib/store";
import { busyPeople, CREW_ROLES, does, titleOf } from "@/lib/schedule";
import type { Data, Day, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Mark } from "../ui/mark";

/** The crew today: who can still be booked, then who is on which shoot. */
export function CrewToday({ users, shoots, today }: Pick<Data, "users" | "shoots"> & { today: Day }) {
  const { leaves } = useApp();
  const busy = busyPeople(shoots, today);
  const away = (user: User) => leaveOf(leaves, user.id, today);
  const off = (user: User) => { const leave = away(user); return !!leave && !isShort(leave); };
  const crew = users.filter((user) => busy.has(user.id) || CREW_ROLES.some((role) => does(user, role)));
  const free = crew.filter((user) => !busy.has(user.id) && !off(user));
  return (
    <>
      <p className="mb-3 flex items-center justify-between text-mute"><Link href="/calendar?view=people" className="order-1 text-small font-medium underline underline-offset-4">Other days</Link><span>{free.length ? <><Mark tint="green">{free.length} of {crew.length}</Mark> are free</> : "Nobody is free"}</span></p>
      <ul className="-mx-2">
        {[...free, ...crew.filter((user) => !free.includes(user))].map((user) => {
          const shoot = busy.get(user.id), leave = away(user);
          return (
            <li key={user.id}>
              <Link href={shoot ? `/shoots/${shoot.id}` : "/calendar?view=people"} className="flex min-h-11 items-center gap-3 rounded-xl px-2 transition-colors hover:bg-ground">
                <Avatar user={user} size={32} />
                <span title={titleOf(user)} className="min-w-0 flex-1 truncate font-medium">{user.name}</span>
                {leave && <span className="shrink-0 rounded-full bg-violet px-2 py-1 text-tiny font-medium">{leaveName(leave)}{isShort(leave) && ` ${leave.start} to ${leave.end}`}</span>}
                {shoot ? <span className="max-w-[50%] truncate text-small text-mute"><span className="sr-only">On </span>{shoot.name}</span> : !leave && <span className="rounded-full bg-green px-2 py-1 text-tiny font-medium">Free</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
