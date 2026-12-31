import { isAway, isShort, leaveLook } from "@/lib/leave";
import type { Day, Leave, User } from "@/lib/types";

/** Who is away on a day, in one line. */
export function DayLeave({ day, leaves, users }: { day: Day; leaves: Leave[]; users: User[] }) {
  const away = leaves.flatMap((leave) => { const user = users.find((u) => u.id === leave.who); return user && isAway(leave, day) ? [{ leave, user }] : []; });
  if (!away.length) return null;
  return (
    <ul aria-label="On leave" className="mb-4 flex flex-wrap gap-2 text-small">
      {away.map(({ leave, user }) => <li key={leave.id} className={`rounded-lg px-3 py-1.5 ${leaveLook(leave)}`}><span className="font-medium">{user.name}</span> {isShort(leave) ? `short leave, ${leave.start} to ${leave.end}` : "on leave"}{leave.status === "pending" && ", pending"}</li>)}
    </ul>
  );
}
