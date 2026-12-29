import Link from "next/link";
import { busyPeople, CREW_ROLES, TITLES } from "@/lib/schedule";
import type { Data, Day } from "@/lib/types";
import { Person } from "../ui/person";
import { textLink } from "../ui/styles";

export function FreeToday({ users, shoots, today }: Data & { today: Day }) {
  const busy = busyPeople(shoots, today);
  const crew = users.filter((user) => CREW_ROLES.some((role) => role === user.role));
  const free = crew.filter((user) => !busy.has(user.id));
  return (
    <section className="rounded-block bg-lilac p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-heading">Free today</h2>
        <Link href="/calendar?view=people" className={textLink}>Other days</Link>
      </div>
      <p className="mt-3 mb-3 text-display">{free.length}<span className="opacity-45">/{crew.length}</span></p>
      <ul>
        {free.map((user) => (
          <li key={user.id} className="-my-1"><Person user={user}><span className="text-small">{TITLES[user.role]}</span></Person></li>
        ))}
      </ul>
    </section>
  );
}
